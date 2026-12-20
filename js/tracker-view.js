// HTML for the shipment card and for the Osmos block inside it.
// The tracking page, the merchant setup, and the brand portal all use these.

import { escapeHTML } from './store.js';
import { markSVG, wordmarkClass } from './brand-marks.js';

const ICONS = {
  check: '<path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  truck: '<path d="M2 5h9v8H2zM11 8h4l3 3v2h-7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="6" cy="14.5" r="1.7" fill="#fff" stroke="currentColor" stroke-width="1.6"/><circle cx="14.5" cy="14.5" r="1.7" fill="#fff" stroke="currentColor" stroke-width="1.6"/>',
  clock: '<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M10 6v4.5l3 1.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  home: '<path d="M3 9.5L10 3.5l7 6V17H3z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
  back: '<path d="M16 10H4M9 5l-5 5 5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  kettle: '<path d="M5.6 8.1h7.5l1.3 7.5H4.4z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M7.5 8.1V6.9h3.7v1.2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M13.1 10c2.5 0 3.1 2.5 1.9 4.4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><path d="M5.6 10.6C3.1 10 2.5 8.1 2.5 6.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>'
};

export function icon(name, size = 20) {
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 20 20" aria-hidden="true">' + ICONS[name] + '</svg>';
}

// Brand colours come from campaign data. Accept only a plain hex colour.
export function safeColor(color) {
  return /^#[0-9a-fA-F]{6}$/.test(color) ? color : '#1a1a1a';
}

function markerHTML(progress, ad) {
  if (!ad) return '<div class="marker plain" style="left:' + progress + '%"></div>';
  // A brand with no logo shows its first letter.
  const mark = markSVG(ad.brand.icon, 20) || escapeHTML(ad.brand.name.charAt(0).toUpperCase());
  return '<div class="marker branded" style="left:' + progress + '%">' + mark + '</div>';
}

// The brand's logo and wordmark, under the line. The brand name is always shown.
export function brandTagHTML(brand) {
  return '<span class="line-brand ' + wordmarkClass(brand.type) + '">' + markSVG(brand.icon, 14) + escapeHTML(brand.name) + '</span>';
}

function lineHTML(progress, ad) {
  const end = ad.elements.cta_text
    ? '<span class="line-cta">' + escapeHTML(ad.elements.cta_text) + '</span>'
    : '<span class="line-chevron" aria-hidden="true">›</span>';
  return (
    '<a class="line" href="' + escapeHTML(ad.elements.landing_url) + '" target="_blank" rel="noopener" style="--p:' + (progress / 100) + '">' +
      '<span class="line-text">' + escapeHTML(ad.elements.line) +
        brandTagHTML(ad.brand) +
      '</span>' + end +
    '</a>'
  );
}

// The brand's character. It carries the parcel along the route when a new scan arrives.
// This bird is a stand-in. A real brand supplies its own character.
const MASCOT =
  '<div class="mascot-x"><div class="mascot-y"><svg width="62" height="62" viewBox="0 0 48 48" aria-hidden="true">' +
    '<path class="mascot-wing" d="M21 14L9 3l17 8z"/>' +
    '<path class="mascot-body" d="M13 15L4 11l2 8z"/>' +
    '<ellipse class="mascot-body" cx="24" cy="16" rx="11" ry="7"/>' +
    '<circle class="mascot-body" cx="34" cy="13" r="5.2"/>' +
    '<path d="M38.6 11.8L44.5 13.6 38.6 15.2z" fill="#1a1a1a"/>' +
    '<circle cx="35.6" cy="12" r="1.1" fill="#ffffff"/>' +
    '<path d="M24 23v8" stroke="#1a1a1a" stroke-width="1.3"/>' +
    '<rect x="17" y="31" width="14" height="11" rx="1.6" fill="#ffffff" stroke="#1a1a1a" stroke-width="1.7"/>' +
    '<path d="M24 31v11" stroke="#1a1a1a" stroke-width="1.3"/>' +
  '</svg></div></div>';

// The Osmos block. With no ad, it is a plain route tracker.
// With an ad, the brand colour goes on the marker, the brand name, and the glow.
// If `previousProgress` is given, the parcel moves from there to `progress`,
// so the shopper sees what changed since the last visit.
export function trackerHTML(route, progress, ad, previousProgress) {
  const last = route.stops.length - 1;
  const here = Math.floor(progress / 100 * last + 0.001); // the stop the parcel reached last
  const moves = typeof previousProgress === 'number' && previousProgress < progress;
  const mascot = moves && ad && ad.elements.entrance === 'mascot';

  let style = ad ? '--brand:' + safeColor(ad.brand.color) + ';' : '';
  if (moves) style += '--from:' + previousProgress + '%;--to:' + progress + '%';
  const classes = 'tracker' + (moves ? ' moving' : '') + (mascot ? ' mascot' : '');

  let html = '<div class="' + classes + '" style="' + style + '"><div class="strip">';

  route.stops.forEach((stop, index) => {
    const position = index === 0 ? ' first' : index === last ? ' last' : '';
    html += '<div class="stop' + position + (index === here ? ' here' : '') + '" style="left:' + (index / last * 100) + '%">' + escapeHTML(stop) + '</div>';
  });

  html += '<div class="rail"></div><div class="rail-done" style="width:' + progress + '%"></div>';

  route.stops.forEach((stop, index) => {
    const x = index / last * 100;
    const arrives = moves && x > previousProgress && x <= progress;
    html += '<div class="node' + (x <= progress ? ' passed' : '') + (arrives ? ' arrive' : '') + '" style="left:' + x + '%"></div>';
  });

  html += markerHTML(progress, ad) + (mascot ? MASCOT : '') + '</div>';
  if (ad) html += lineHTML(progress, ad);
  return html + '</div>';
}

// The Shopify shipment card. `slot` is the HTML that an app puts in the card.
export function shipmentCardHTML(scenario, slot) {
  return (
    '<div class="card shipment">' +
      '<div class="shipment-top">' +
        '<div class="shipment-headline">' + escapeHTML(scenario.headline) + '</div>' +
        '<div class="thumb">' + icon('kettle', 36) + '</div>' +
        '<div class="status">' + icon(scenario.icon) +
          '<div><strong>' + escapeHTML(scenario.status_label) + '</strong>' + escapeHTML(scenario.detail) + '</div>' +
        '</div>' +
        '<span class="btn">Track order with Shop</span>' +
      '</div>' +
      '<div class="app-slot">' + (slot || '') + '</div>' +
    '</div>'
  );
}
