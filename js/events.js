// Impression and click tracking.
//
// In production each event is a call to the Osmos event endpoint with the ad's
// `uclid`. Here each event goes to the console and to a log in localStorage.
//
// Each event fires one time for each ad. The guard is the `fired` set below.

import { KEYS, read, write } from './store.js';

const fired = new Set();

export function track(eventName, ad, clientId) {
  const key = ad.uclid + ':' + eventName;
  if (fired.has(key)) return false;
  fired.add(key);

  const event = {
    event_name: eventName,           // "impression" or "click"
    uclid: ad.uclid,
    campaign_id: ad.campaign_id,
    brand: ad.brand.name,
    moment: ad.moment,
    client_id: clientId,
    event_time: new Date().toISOString()
  };

  console.log('[osmos event]', JSON.stringify(event));

  const log = read(KEYS.events, []);
  log.push(event);
  write(KEYS.events, log.slice(-200));

  window.dispatchEvent(new CustomEvent('osmos:event', { detail: event }));
  return true;
}

// An impression counts when at least half of the ad is on the screen.
export function trackImpressionWhenVisible(element, ad, clientId) {
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      track('impression', ad, clientId);
      observer.disconnect();
    }
  }, { threshold: 0.5 });
  observer.observe(element);
}

export function readEvents() {
  return read(KEYS.events, []);
}

export function clearEvents() {
  write(KEYS.events, []);
  window.dispatchEvent(new CustomEvent('osmos:event'));
}

// Totals for one campaign, for the brand portal.
export function countEvents(campaignId) {
  const events = readEvents().filter((event) => event.campaign_id === campaignId);
  return {
    impressions: events.filter((event) => event.event_name === 'impression').length,
    clicks: events.filter((event) => event.event_name === 'click').length
  };
}
