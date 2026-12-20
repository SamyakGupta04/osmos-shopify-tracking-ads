// Mock Osmos ad server.
//
// In production this is an HTTP call to the Osmos ad server. Here it is a
// function with the same contract: a request goes in, a JSON response comes out
// after a delay. The page does not know which ad it will get, or if it will get one.
//
// The response follows the pattern in the Osmos docs: each ad has a `uclid`,
// and the page sends that `uclid` back with the impression and click events.

import { KEYS, read, getMerchant } from './store.js';

export const AD_UNIT = 'TRACKING_STATUS_LINE';

const LATENCY_MS = { normal: 180, slow: 3000, empty: 180 };

// The moments a brand can buy, in priority order.
export const MOMENTS = [
  { id: 'delivered', label: 'Delivered' },
  { id: 'out_for_delivery', label: 'Out for delivery' },
  { id: 'delayed', label: 'Delayed' },
  { id: 'checked_again', label: 'Checked again' },
  { id: 'reached_hub', label: 'Reached a hub' },
  { id: 'waiting', label: 'Waiting' }
];

// The words a brand can put in a line. The ad server fills them in.
export const TOKENS = ['days_left', 'hub_city', 'visits_today', 'distance_km', 'origin', 'destination', 'product'];

// Decide which moment the shopper is in, from the shipment signals.
export function detectMoment(signals) {
  if (signals.status === 'delivered') return 'delivered';
  if (signals.status === 'out_for_delivery') return 'out_for_delivery';
  if (signals.delay_days > 0) return 'delayed';
  if (signals.visits_today >= 3) return 'checked_again';
  if (signals.status === 'in_transit' && signals.hub_city) return 'reached_hub';
  return 'waiting';
}

// "Your {product} is in {hub_city}" -> "Your kettle is in Hubli"
export function fillTokens(template, values) {
  return template.replace(/\{(\w+)\}/g, (match, name) => (
    values[name] === undefined || values[name] === null ? match : values[name]
  ));
}

// Campaigns come from the JSON file plus those made in the brand portal.
export async function loadCampaigns() {
  const file = await fetch('data/campaigns.json').then((response) => response.json());
  return [...file.campaigns, ...read(KEYS.campaigns, [])];
}

function isEligible(campaign, moment, context, merchant) {
  if (campaign.status !== 'live') return false;
  if (!campaign.lines[moment]) return false;

  const targetsAll = campaign.target_categories.includes('*');
  const targetsOrder = campaign.target_categories.some((category) => context.order_categories.includes(category));
  if (!targetsAll && !targetsOrder) return false;

  // Brand safety: the merchant's rules.
  if (merchant.blockedCategories.includes(campaign.category)) return false;
  if (merchant.hideCompetitors && context.merchant_sells.includes(campaign.category)) return false;

  return true;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// The one public call: ask for an ad.
export async function requestAd(request) {
  const mode = read(KEYS.serverMode, 'normal');
  await sleep(LATENCY_MS[mode]);

  const response = { request_id: crypto.randomUUID(), ads: { [request.ad_unit]: [] } };
  if (mode === 'empty') return response;

  const context = request.context;
  const merchant = getMerchant();
  const moment = detectMoment(context.signals);
  const campaigns = await loadCampaigns();

  // The auction: the highest bid among the eligible campaigns wins.
  const winner = campaigns
    .filter((campaign) => isEligible(campaign, moment, context, merchant))
    .sort((a, b) => b.bid_cpm - a.bid_cpm)[0];

  if (!winner) return response;

  const tokenValues = { ...context.signals, ...context.route, product: context.product_name };

  response.ads[request.ad_unit].push({
    uclid: crypto.randomUUID(),
    campaign_id: winner.id,
    moment,
    brand: winner.brand,
    elements: {
      line: fillTokens(winner.lines[moment], tokenValues),
      cta_text: (winner.cta && winner.cta[moment]) || null,
      // The flying mascot plays only when there is a new scan to show.
      entrance: winner.entrance === 'mascot' && context.signals.new_scan ? 'mascot' : null,
      landing_url: winner.landing_url
    }
  });

  return response;
}
