// Merchant setup: install the app, place the block, set the brand rules, go live.
// The settings go to the shared store. The mock ad server reads them.
// The preview on the right asks the same ad server, so it shows the real result of each rule.

import { KEYS, read, write, getMerchant, BRAND_CATEGORIES, escapeHTML } from './store.js';
import { requestAd, AD_UNIT } from './ad-server.js';
import { buildAdRequest } from './ad-request.js';
import { trackerHTML, shipmentCardHTML } from './tracker-view.js';

const STEPS = ['Install', 'Place', 'Brand rules', 'Live'];

const view = document.getElementById('view');
const preview = document.getElementById('preview');
let data;                 // data/order.json
let sample;               // the shipment state in the preview
let step = 1;
let blockAdded = false;
let previewNumber = 0;
let rules = { blockedCategories: [], hideCompetitors: true };

function renderSteps() {
  document.getElementById('steps').innerHTML = STEPS.map((label, index) => {
    const number = index + 1;
    const state = number === step ? 'current' : number < step ? 'done' : '';
    return '<li class="' + state + '">' + number + '. ' + label + '</li>';
  }).join('');
}

// Each card has its title on the left and its main action on the right.
function head(title, action) {
  return '<div class="card-head"><h2>' + title + '</h2>' + (action || '') + '</div>';
}

function installView() {
  return (
    '<div class="card">' +
      head('Install the app', '<button class="btn btn-primary" data-action="install">Install</button>') +
      '<p class="lead">A route tracker for your Order status page. Brands pay to appear on it, and you earn a share.</p>' +
      '<div class="two-col">' +
        '<div><h3>This app can</h3><ul class="plain-list">' +
          '<li>Read the status and the route of your shipments</li>' +
          '<li>Read the product categories in an order</li>' +
          '<li>Add one block to your Order status page</li>' +
        '</ul></div>' +
        '<div><h3>This app cannot</h3><ul class="plain-list">' +
          '<li>Read customer names, emails, phone numbers, or addresses</li>' +
          '<li>Change your checkout or your theme</li>' +
        '</ul></div>' +
      '</div>' +
    '</div>'
  );
}

function placeView() {
  const action = blockAdded
    ? '<button class="btn btn-primary" data-action="to-rules">Continue</button>'
    : '<button class="btn btn-primary" data-action="add-block">Add block</button>';
  return (
    '<div class="card">' +
      head('Add the tracker to your page', action) +
      '<div class="split-row"><span>Page</span><span>Order status</span></div>' +
      '<div class="split-row"><span>Position</span><span>In the shipment card</span></div>' +
      '<div class="split-row"><span>Code or theme changes</span><span>None</span></div>' +
    '</div>'
  );
}

function rulesView() {
  const boxes = BRAND_CATEGORIES.map((category) => (
    '<label class="check"><input type="checkbox" data-category="' + category.id + '"' +
      (rules.blockedCategories.includes(category.id) ? '' : ' checked') + '> ' + escapeHTML(category.label) + '</label>'
  )).join('');
  return (
    '<div class="card">' +
      head('Brands that can appear', '<button class="btn btn-primary" data-action="go-live">Go live</button>') +
      '<div class="check-grid">' + boxes + '</div>' +
      '<hr class="rule" style="margin:14px 0 8px">' +
      '<label class="check"><input type="checkbox" id="hide-competitors"' + (rules.hideCompetitors ? ' checked' : '') + '> Hide brands that sell what you sell</label>' +
      '<p style="margin-top:8px">Alcohol, tobacco, gambling, and adult brands are always blocked.</p>' +
    '</div>'
  );
}

function liveView() {
  const merchant = getMerchant();
  const blocked = BRAND_CATEGORIES
    .filter((category) => merchant.blockedCategories.includes(category.id))
    .map((category) => category.label);
  return (
    '<div class="card">' +
      head('The tracker is live', '<span class="badge">Live</span>') +
      '<div class="split-row"><span>Ads on the tracker</span>' +
        '<label class="check" style="padding:0"><input type="checkbox" id="ads-on"' + (merchant.adsOn ? ' checked' : '') + '> On</label></div>' +
      '<div class="split-row"><span>Blocked brand categories</span><span>' + (blocked.length ? escapeHTML(blocked.join(', ')) : 'None') + '</span></div>' +
      '<div class="split-row"><span>Brands that sell what you sell</span><span>' + (merchant.hideCompetitors ? 'Hidden' : 'Shown') + '</span></div>' +
      '<div class="actions">' +
        '<a class="btn btn-primary" href="tracking.html">Open a sample order</a>' +
        '<button class="btn" data-action="edit-rules">Edit brand rules</button>' +
        '<button class="btn" data-action="uninstall">Uninstall</button>' +
      '</div>' +
    '</div>'
  );
}

// The shopper's page at this step: no block, an empty slot, a plain tracker, or a tracker with an ad.
async function renderPreview() {
  const myNumber = ++previewNumber;
  const blockIsOnPage = step > 2 || (step === 2 && blockAdded);

  let slot = '';
  if (step === 2 && !blockAdded) slot = '<div class="slot-empty">Tracker block</div>';
  if (blockIsOnPage) slot = trackerHTML(data.route, sample.progress, null);
  preview.innerHTML = shipmentCardHTML(sample, slot);

  const adsOff = step === 4 && !getMerchant().adsOn;
  if (!blockIsOnPage || adsOff) return;

  const response = await requestAd(buildAdRequest(data, sample));
  if (myNumber !== previewNumber) return;
  const ad = response.ads[AD_UNIT][0];
  if (ad) preview.querySelector('.app-slot').innerHTML = trackerHTML(data.route, sample.progress, ad);
}

function render() {
  renderSteps();
  view.innerHTML = [installView, placeView, rulesView, liveView][step - 1]();
  renderPreview();
}

// The ad server reads the rules from the store, so save them as they change.
function saveRules() {
  write(KEYS.merchant, { ...getMerchant(), ...rules });
}

view.addEventListener('click', (event) => {
  const action = event.target.dataset.action;
  if (!action) return;

  if (action === 'install') step = 2;
  if (action === 'add-block') blockAdded = true;
  if (action === 'to-rules') step = 3;
  if (action === 'edit-rules') step = 3;

  if (action === 'go-live') {
    write(KEYS.merchant, { ...rules, installed: true, adsOn: true, setupDone: true });
    step = 4;
  }

  if (action === 'uninstall') {
    rules = { blockedCategories: [], hideCompetitors: true };
    write(KEYS.merchant, { ...rules, installed: false, adsOn: false, setupDone: false });
    blockAdded = false;
    step = 1;
  }

  render();
});

view.addEventListener('change', (event) => {
  if (event.target.dataset.category) {
    const id = event.target.dataset.category;
    rules.blockedCategories = event.target.checked
      ? rules.blockedCategories.filter((item) => item !== id)
      : [...rules.blockedCategories, id];
    saveRules();
  }
  if (event.target.id === 'hide-competitors') {
    rules.hideCompetitors = event.target.checked;
    saveRules();
  }
  if (event.target.id === 'ads-on') write(KEYS.merchant, { ...getMerchant(), adsOn: event.target.checked });
  renderPreview();
});

async function start() {
  data = await fetch('data/order.json').then((response) => response.json());
  // The "Confirmed" state has the most bidders, so it shows the effect of each rule.
  sample = data.scenarios.find((scenario) => scenario.id === 'confirmed');

  const saved = read(KEYS.merchant, null);
  if (saved && saved.setupDone) {
    rules = { blockedCategories: saved.blockedCategories, hideCompetitors: saved.hideCompetitors };
    blockAdded = true;
    step = 4;
  }
  render();
}

start();
