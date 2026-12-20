// Brand portal: write one line for each moment, see it on a tracking page, launch.
// A launched campaign goes to the shared store. The mock ad server reads it,
// so it competes in the auction on the tracking page immediately.

import { KEYS, read, write, BRAND_CATEGORIES, ORDER_CATEGORIES, escapeHTML } from './store.js';
import { TOKENS, detectMoment, fillTokens } from './ad-server.js';
import { countEvents } from './events.js';
import { trackerHTML, shipmentCardHTML, safeColor } from './tracker-view.js';
import { markSVG, wordmarkClass } from './brand-marks.js';

const LINE_LIMIT = 110;
const COLORS = ['#1f5c3a', '#a8481f', '#3b3f8f', '#0b6fa4', '#b3261e', '#1a1a1a'];

// The moments in the order a shipment goes through them.
const MOMENT_FIELDS = [
  { id: 'waiting', label: 'Waiting for dispatch', short: 'Waiting' },
  { id: 'reached_hub', label: 'Reached a hub', short: 'Hub' },
  { id: 'checked_again', label: 'Checked 3 times or more in a day', short: 'Checked again' },
  { id: 'delayed', label: 'Delayed', short: 'Delayed' },
  { id: 'out_for_delivery', label: 'Out for delivery', short: 'Out for delivery' },
  { id: 'delivered', label: 'Delivered', short: 'Delivered' }
];

// The form opens with an example, so that the demo is quick.
// The example brand has a logo. A brand with another name shows its first letter.
const EXAMPLE_BRAND = { name: 'Kadak Chai Co', icon: 'chai', type: 'caps' };

const draft = {
  name: EXAMPLE_BRAND.name,
  category: 'coffee-tea',
  color: COLORS[0],
  entrance: true,               // true: the flying mascot plays when the parcel moved
  product: 'Masala chai, 250 g',
  price: 299,
  targets: ['coffee-equipment', 'kitchen'],
  budget: 5000,
  bid: 300,
  lines: {
    waiting: '{days_left} days to go. Enough time to switch to chai.',
    reached_hub: 'Your {product} is in {hub_city}. Somebody there is drinking chai right now.',
    checked_again: 'Visit number {visits_today}. The parcel moves when you look away. Go make chai.',
    delayed: '',
    out_for_delivery: 'Out for delivery. Put the water on.',
    delivered: 'It is here. This calls for chai.'
  }
};

const $ = (id) => document.getElementById(id);
let data;                       // data/order.json
let previewMoment = 'reached_hub';

function draftBrand() {
  const name = draft.name || 'Your brand';
  const logo = name === EXAMPLE_BRAND.name ? { icon: EXAMPLE_BRAND.icon, type: EXAMPLE_BRAND.type } : {};
  return { name, color: safeColor(draft.color), ...logo };
}

function landingUrl() {
  const query = new URLSearchParams({
    brand: draft.name, product: draft.product, price: draft.price, color: draft.color.slice(1)
  });
  const brand = draftBrand();
  if (brand.icon) { query.set('mark', brand.icon); query.set('type', brand.type); }
  return 'landing.html?' + query;
}

// ---------- Preview ----------

// `play` is true when the brand asks to see the entrance. Typing does not replay it.
function renderPreview(play) {
  const scenario = data.scenarios.find((item) => detectMoment(item.signals) === previewMoment);
  const template = draft.lines[previewMoment];
  let ad = null;
  if (template) {
    const values = { ...scenario.signals, ...data.route, product: data.order.items[0].short_name };
    ad = {
      brand: draftBrand(),
      elements: { line: fillTokens(template, values), cta_text: null, entrance: draft.entrance ? 'mascot' : null, landing_url: landingUrl() }
    };
  }
  const previous = play ? scenario.previous_progress : undefined;
  $('preview').innerHTML = shipmentCardHTML(scenario, trackerHTML(data.route, scenario.progress, ad, previous));

  // The chips show which moment is in the preview, and let the brand change it.
  $('preview-moments').innerHTML = MOMENT_FIELDS.map((moment) => (
    '<button class="chip" type="button" data-preview="' + moment.id + '" aria-pressed="' + (moment.id === previewMoment) + '">' +
      escapeHTML(moment.short) + '</button>'
  )).join('');
}

// The totals next to the launch button.
function renderSummary() {
  const lineCount = MOMENT_FIELDS.filter((moment) => draft.lines[moment.id].trim()).length;
  $('summary').innerHTML =
    '<div class="summary-row"><span>Lines</span><strong>' + lineCount + ' of ' + MOMENT_FIELDS.length + '</strong></div>' +
    '<div class="summary-row"><span>Entrance</span><strong>' + (draft.entrance ? 'Flying mascot' : 'None') + '</strong></div>' +
    '<div class="summary-row"><span>Bid for 1,000 views</span><strong>₹' + draft.bid.toLocaleString('en-IN') + '</strong></div>' +
    '<div class="summary-row"><span>Daily budget</span><strong>₹' + draft.budget.toLocaleString('en-IN') + '</strong></div>';
}

// ---------- Form ----------

function renderForm() {
  $('brand-name').value = draft.name;
  $('product-name').value = draft.product;
  $('product-price').value = draft.price;
  $('budget').value = draft.budget;
  $('bid').value = draft.bid;
  $('entrance').checked = draft.entrance;

  $('brand-category').innerHTML = BRAND_CATEGORIES.map((category) => (
    '<option value="' + category.id + '"' + (category.id === draft.category ? ' selected' : '') + '>' + escapeHTML(category.label) + '</option>'
  )).join('');

  $('audience').innerHTML =
    ORDER_CATEGORIES.map((category) => (
      '<label class="check"><input type="checkbox" data-target="' + category.id + '"' +
        (draft.targets.includes(category.id) ? ' checked' : '') + '> ' + escapeHTML(category.label) + '</label>'
    )).join('') +
    '<label class="check"><input type="checkbox" data-target="*"' + (draft.targets.includes('*') ? ' checked' : '') + '> All orders</label>';

  $('moments').innerHTML = MOMENT_FIELDS.map((moment) => (
    '<div class="moment">' +
      '<label class="moment-name" for="line-' + moment.id + '">' + escapeHTML(moment.label) +
        '<span class="moment-count" id="count-' + moment.id + '"></span></label>' +
      '<textarea class="textarea" id="line-' + moment.id + '" data-moment="' + moment.id + '" maxlength="' + LINE_LIMIT + '">' +
        escapeHTML(draft.lines[moment.id]) + '</textarea>' +
    '</div>'
  )).join('');

  $('tokens').innerHTML = TOKENS.map((token) => (
    '<button class="token" type="button" data-token="' + token + '">{' + token + '}</button>'
  )).join('');

  renderSwatches();
  MOMENT_FIELDS.forEach((moment) => renderCount(moment.id));
}

function renderSwatches() {
  $('swatches').innerHTML = COLORS.map((color) => (
    '<button class="swatch" type="button" data-color="' + color + '" style="background:' + color + '" aria-label="Colour ' + color + '" aria-pressed="' + (color === draft.color) + '"></button>'
  )).join('');
}

function renderCount(momentId) {
  $('count-' + momentId).textContent = draft.lines[momentId].length + ' / ' + LINE_LIMIT;
}

$('form').addEventListener('input', (event) => {
  const target = event.target;
  if (target.id === 'brand-name') draft.name = target.value.trim();
  if (target.id === 'brand-category') draft.category = target.value;
  if (target.id === 'product-name') draft.product = target.value.trim();
  if (target.id === 'product-price') draft.price = Number(target.value) || 0;
  if (target.id === 'budget') draft.budget = Number(target.value) || 0;
  if (target.id === 'bid') draft.bid = Number(target.value) || 0;

  if (target.id === 'entrance') {
    // Show the entrance at once, on a moment where the parcel moves.
    draft.entrance = target.checked;
    previewMoment = 'reached_hub';
    renderPreview(true);
    renderSummary();
    return;
  }

  if (target.dataset.target) {
    const id = target.dataset.target;
    draft.targets = target.checked ? [...draft.targets, id] : draft.targets.filter((item) => item !== id);
  }

  if (target.dataset.moment && target.tagName === 'TEXTAREA') {
    draft.lines[target.dataset.moment] = target.value;
    previewMoment = target.dataset.moment;
    renderCount(target.dataset.moment);
  }
  renderPreview();
  renderSummary();
});

$('preview-moments').addEventListener('click', (event) => {
  if (!event.target.dataset.preview) return;
  previewMoment = event.target.dataset.preview;
  renderPreview(true);
});

// The preview follows the line that the brand is writing.
$('form').addEventListener('focusin', (event) => {
  if (event.target.tagName === 'TEXTAREA') {
    previewMoment = event.target.dataset.moment;
    renderPreview();
  }
});

$('form').addEventListener('click', (event) => {
  const target = event.target;

  if (target.dataset.color) {
    draft.color = target.dataset.color;
    renderSwatches();
    renderPreview();
  }

  // Put a live detail into the line that the brand is writing, at the cursor.
  if (target.dataset.token) {
    const box = $('line-' + previewMoment);
    const text = '{' + target.dataset.token + '}';
    if (box.value.length + text.length > LINE_LIMIT) return;
    box.setRangeText(text, box.selectionStart, box.selectionEnd, 'end');
    box.focus();
    box.dispatchEvent(new Event('input', { bubbles: true }));
  }
});

$('form').addEventListener('submit', (event) => {
  event.preventDefault();

  const lines = {};
  MOMENT_FIELDS.forEach((moment) => {
    const text = draft.lines[moment.id].trim();
    if (text) lines[moment.id] = text;
  });

  let problem = '';
  if (!draft.name) problem = 'Enter a brand name.';
  else if (!Object.keys(lines).length) problem = 'Write a minimum of one line.';
  else if (!draft.targets.length) problem = 'Select a minimum of one group of shoppers.';
  else if (draft.bid <= 0) problem = 'Enter a bid.';
  if (problem) { $('form-message').textContent = problem; return; }

  const campaigns = read(KEYS.campaigns, []);
  campaigns.push({
    id: 'cmp_' + Date.now(),
    status: 'live',
    brand: draftBrand(),
    category: draft.category,
    target_categories: draft.targets,
    bid_cpm: draft.bid,
    daily_budget: draft.budget,
    entrance: draft.entrance ? 'mascot' : null,
    landing_url: landingUrl(),
    lines,
    cta: {}
  });
  write(KEYS.campaigns, campaigns);

  $('form-message').textContent = 'Launched.';
  renderCampaigns();
  $('campaigns').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

// ---------- Campaign list ----------

function renderCampaigns() {
  const campaigns = read(KEYS.campaigns, []);
  const section = $('campaigns');
  section.hidden = campaigns.length === 0;
  if (!campaigns.length) return;

  const rows = campaigns.map((campaign) => {
    const counts = countEvents(campaign.id);
    const live = campaign.status === 'live';
    return (
      '<tr>' +
        '<td><span class="brand-cell" style="--brand:' + safeColor(campaign.brand.color) + '">' +
          '<span class="brand-dot">' + (markSVG(campaign.brand.icon, 14) || escapeHTML(campaign.brand.name.charAt(0).toUpperCase())) + '</span>' +
          '<span class="' + wordmarkClass(campaign.brand.type) + '">' + escapeHTML(campaign.brand.name) + '</span></span></td>' +
        '<td><span class="badge">' + (live ? 'Live' : 'Paused') + '</span></td>' +
        '<td class="num">' + Object.keys(campaign.lines).length + '</td>' +
        '<td class="num">₹' + campaign.bid_cpm + '</td>' +
        '<td class="num">' + counts.impressions + '</td>' +
        '<td class="num">' + counts.clicks + '</td>' +
        '<td class="num">' +
          '<button class="btn-plain" type="button" data-toggle="' + campaign.id + '">' + (live ? 'Pause' : 'Resume') + '</button>' +
          '<button class="btn-plain" type="button" data-delete="' + campaign.id + '">Delete</button>' +
        '</td>' +
      '</tr>'
    );
  }).join('');

  section.innerHTML =
    '<h2>Your campaigns</h2>' +
    '<table class="table"><thead><tr>' +
      '<th>Brand</th><th>Status</th><th class="num">Lines</th><th class="num">Bid</th><th class="num">Views</th><th class="num">Clicks</th><th></th>' +
    '</tr></thead><tbody>' + rows + '</tbody></table>' +
    '<div class="actions"><a class="btn" href="tracking.html">Open the tracking page</a></div>';
}

$('campaigns').addEventListener('click', (event) => {
  const { toggle, delete: remove } = event.target.dataset;
  if (!toggle && !remove) return;
  let campaigns = read(KEYS.campaigns, []);
  if (toggle) {
    campaigns = campaigns.map((campaign) => (
      campaign.id === toggle ? { ...campaign, status: campaign.status === 'live' ? 'paused' : 'live' } : campaign
    ));
  }
  if (remove) campaigns = campaigns.filter((campaign) => campaign.id !== remove);
  write(KEYS.campaigns, campaigns);
  renderCampaigns();
});

async function start() {
  data = await fetch('data/order.json').then((response) => response.json());
  renderForm();
  renderPreview();
  renderSummary();
  renderCampaigns();
}

start();
