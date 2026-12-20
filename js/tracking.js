// The order status page.
//
// Flow for each view of the page:
//   1. Draw the shipment card with a plain tracker. This needs no ad.
//   2. Ask the ad server for an ad.
//   3. If an ad comes back in time, put the brand on the tracker.
//      If the answer is empty or late, the plain tracker stays. That is the no-ad case.
//   4. Send an impression when the ad is on the screen, and a click when it is clicked.

import { KEYS, read, getMerchant, escapeHTML } from './store.js';
import { requestAd, AD_UNIT } from './ad-server.js';
import { buildAdRequest } from './ad-request.js';
import { track, trackImpressionWhenVisible } from './events.js';
import { icon, trackerHTML, shipmentCardHTML } from './tracker-view.js';

// The page waits this long for the ad server, then goes on with no ad.
const AD_TIMEOUT_MS = 1000;

let data;            // the contents of data/order.json
let scenario;        // the shipment state on the screen
let requestNumber = 0;

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function rupees(amount) {
  return amount === 0 ? 'Free' : '₹' + amount.toLocaleString('en-IN');
}

function renderOrder() {
  const { merchant, order } = data;
  document.getElementById('store-name').textContent = merchant.name;
  document.getElementById('avatar').textContent = order.customer_initials;
  document.getElementById('back-icon').innerHTML = icon('back', 18);
  document.getElementById('order-name').textContent = 'Order ' + order.name;
  document.getElementById('order-date').textContent = 'Confirmed ' + order.placed_on;

  const subtotal = order.items.reduce((sum, item) => sum + item.price, 0);
  const items = order.items.map((item) => (
    '<div class="item-row">' +
      '<div class="thumb">' + icon('kettle', 32) + '</div>' +
      '<div class="grow"><div class="item-title">' + escapeHTML(item.title) + '</div>' + escapeHTML(item.variant) + '</div>' +
      '<div class="item-price">' + rupees(item.price) + '</div>' +
    '</div>'
  )).join('');

  document.getElementById('summary').innerHTML =
    items +
    '<hr class="rule">' +
    '<div class="money-row"><span>Subtotal, ' + order.items.length + ' item</span><span>' + rupees(subtotal) + '</span></div>' +
    '<div class="money-row"><span>Shipping</span><span>' + rupees(order.shipping) + '</span></div>' +
    '<div class="money-row total"><span>Total</span><span>' + rupees(subtotal + order.shipping) + '</span></div>';
}

function reportResult(outcome, startedAt, ad) {
  window.dispatchEvent(new CustomEvent('osmos:ad-result', {
    detail: { outcome, ms: Math.round(performance.now() - startedAt), brand: ad ? ad.brand.name : null }
  }));
}

// The tracker with no ad. If the parcel moved since the last visit, the plain marker shows the move.
function renderNoAd() {
  if (typeof scenario.previous_progress !== 'number') return; // nothing moved, and the plain tracker is on screen already
  const slot = document.querySelector('#shipment .app-slot');
  slot.innerHTML = trackerHTML(data.route, scenario.progress, null, scenario.previous_progress);
}

function renderAd(ad) {
  const slot = document.querySelector('#shipment .app-slot');
  slot.innerHTML = trackerHTML(data.route, scenario.progress, ad, scenario.previous_progress);

  const line = slot.querySelector('.line');
  trackImpressionWhenVisible(line, ad, data.merchant.client_id);
  line.addEventListener('click', () => track('click', ad, data.merchant.client_id));
}

async function loadAd() {
  const myNumber = ++requestNumber;
  const startedAt = performance.now();

  const response = await Promise.race([
    requestAd(buildAdRequest(data, scenario)).catch(() => null),
    wait(AD_TIMEOUT_MS).then(() => 'timeout')
  ]);

  // The shopper moved on to a new view. Drop this answer.
  if (myNumber !== requestNumber) return;

  if (response === 'timeout') { renderNoAd(); return reportResult('timeout', startedAt); }

  const ad = response && response.ads[AD_UNIT][0];
  if (!ad) { renderNoAd(); return reportResult('empty', startedAt); }

  renderAd(ad);
  reportResult('filled', startedAt, ad);
}

function show(scenarioId) {
  scenario = data.scenarios.find((item) => item.id === scenarioId) || data.scenarios[1];
  const merchant = getMerchant();

  // If the merchant did not install the app, this is the default Shopify card.
  // The tracker starts where the shopper saw the parcel last. The ad answer, or its absence, then shows the move.
  const hasPrevious = typeof scenario.previous_progress === 'number';
  const startAt = hasPrevious ? scenario.previous_progress : scenario.progress;
  const tracker = merchant.installed ? trackerHTML(data.route, startAt, null) : '';
  document.getElementById('shipment').innerHTML = shipmentCardHTML(scenario, tracker);

  requestNumber++; // cancels an ad request that is still in the air
  if (!merchant.installed) return reportResult('not installed', performance.now());
  if (!merchant.adsOn) { renderNoAd(); return reportResult('ads off', performance.now()); }
  loadAd();
}

async function start() {
  data = await fetch('data/order.json').then((response) => response.json());
  renderOrder();
  show(read(KEYS.scenario, 'reached_hub'));

  // The demo panel asks for a different shipment state or a fresh ad request.
  window.addEventListener('osmos:show', (event) => show(event.detail || scenario.id));
  window.osmosOrderData = data;
  window.dispatchEvent(new CustomEvent('osmos:ready', { detail: data }));
}

start();
