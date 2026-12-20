// The demo panel. It is not part of the product.
// It changes the shipment state and the ad server's behaviour, and it shows the events.

import { KEYS, read, write, escapeHTML } from './store.js';
import { readEvents, clearEvents } from './events.js';

const SERVER_MODES = [
  { id: 'normal', label: 'Normal' },
  { id: 'slow', label: 'Slow' },
  { id: 'empty', label: 'No ad' }
];

const RESULT_TEXT = {
  filled: (detail) => 'Ad from ' + detail.brand + ' in ' + detail.ms + ' ms',
  empty: (detail) => 'No ad came back, ' + detail.ms + ' ms',
  timeout: (detail) => 'Timed out at ' + detail.ms + ' ms, no ad',
  'not installed': () => 'App is not installed',
  'ads off': () => 'Merchant turned ads off'
};

const panel = document.getElementById('demo');
let scenarios = [];
let lastResult = 'Waiting';

function chips(items, selectedId, group) {
  return items.map((item) => (
    '<button class="chip" type="button" data-group="' + group + '" data-id="' + item.id + '" aria-pressed="' + (item.id === selectedId) + '">' +
      escapeHTML(item.label) + '</button>'
  )).join('');
}

function eventRows() {
  const events = readEvents().slice().reverse();
  if (!events.length) return '<li>None</li>';
  return events.map((event) => (
    '<li><span>' + new Date(event.event_time).toLocaleTimeString('en-GB') + '</span>' +
    '<span class="name">' + escapeHTML(event.event_name) + '</span>' +
    '<span>' + escapeHTML(event.brand) + '</span></li>'
  )).join('');
}

function render() {
  panel.innerHTML =
    '<div class="demo-head"><h2>Demo</h2>' +
      '<button class="btn-plain" type="button" id="demo-toggle">' + (panel.dataset.open === 'true' ? 'Hide' : 'Show') + '</button></div>' +
    '<div class="demo-body">' +
      '<h3>Shipment</h3><div class="chips">' + chips(scenarios, read(KEYS.scenario, 'reached_hub'), 'scenario') + '</div>' +
      '<h3>Ad server</h3><div class="chips">' + chips(SERVER_MODES, read(KEYS.serverMode, 'normal'), 'mode') + '</div>' +
      '<h3>Last ad request</h3><div class="demo-result" id="demo-result">' + escapeHTML(lastResult) + '</div>' +
      '<h3><span>Events</span><button class="btn-plain" type="button" id="demo-clear">Clear</button></h3>' +
      '<ul class="event-list" id="demo-events">' + eventRows() + '</ul>' +
      '<div class="demo-links"><a href="merchant.html">Merchant setup</a><a href="brand.html">Brand portal</a>' +
        '<button class="btn-plain" type="button" id="demo-reset">Reset demo</button></div>' +
    '</div>';
}

panel.addEventListener('click', (event) => {
  const chip = event.target.closest('.chip');
  if (chip) {
    const isScenario = chip.dataset.group === 'scenario';
    write(isScenario ? KEYS.scenario : KEYS.serverMode, chip.dataset.id);
    render();
    window.dispatchEvent(new CustomEvent('osmos:show', { detail: isScenario ? chip.dataset.id : null }));
    return;
  }
  if (event.target.id === 'demo-toggle') {
    panel.dataset.open = panel.dataset.open === 'true' ? 'false' : 'true';
    render();
  }
  if (event.target.id === 'demo-clear') clearEvents();
  // Reset demo: forget saved campaigns, merchant rules, events, and demo controls.
  if (event.target.id === 'demo-reset') {
    Object.values(KEYS).forEach((key) => localStorage.removeItem(key));
    location.reload();
  }
});

window.addEventListener('osmos:event', () => {
  const list = document.getElementById('demo-events');
  if (list) list.innerHTML = eventRows();
});

window.addEventListener('osmos:ad-result', (event) => {
  lastResult = RESULT_TEXT[event.detail.outcome](event.detail);
  const result = document.getElementById('demo-result');
  if (result) result.textContent = lastResult;
});

function start(data) {
  scenarios = data.scenarios;
  panel.dataset.open = window.innerWidth >= 1100 ? 'true' : 'false';
  render();
}

// The page can be ready before or after this file loads. Handle the two cases.
if (window.osmosOrderData) start(window.osmosOrderData);
else window.addEventListener('osmos:ready', (event) => start(event.detail));
