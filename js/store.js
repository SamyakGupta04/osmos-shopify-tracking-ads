// Shared state for the three demo screens.
// The browser's localStorage stands in for the Osmos database, so that the
// merchant setup, the brand portal, and the tracking page see the same data.

export const KEYS = {
  merchant: 'osmos.merchant',     // the merchant's app settings
  campaigns: 'osmos.campaigns',   // campaigns made in the brand portal
  events: 'osmos.events',         // impression and click log
  serverMode: 'osmos.serverMode', // demo control: normal | slow | empty
  scenario: 'osmos.scenario'      // demo control: which shipment state to show
};

// The sample store starts with the app installed, so that the tracking page
// shows an ad the first time it opens. The merchant setup page replays the install.
export const DEFAULT_MERCHANT = {
  installed: true,
  adsOn: true,
  blockedCategories: [],
  hideCompetitors: true
};

// What a brand sells. Merchants allow or block these.
export const BRAND_CATEGORIES = [
  { id: 'coffee-tea', label: 'Coffee and tea' },
  { id: 'coffee-equipment', label: 'Coffee equipment' },
  { id: 'home-furnishing', label: 'Home and furnishing' },
  { id: 'travel', label: 'Travel' },
  { id: 'finance', label: 'Finance' },
  { id: 'food-snacks', label: 'Food and snacks' }
];

// What a shopper bought. Brands target these.
export const ORDER_CATEGORIES = [
  { id: 'coffee-equipment', label: 'Coffee equipment' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'bedding', label: 'Bedding' },
  { id: 'luggage', label: 'Luggage' },
  { id: 'fitness', label: 'Fitness' }
];

export function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (error) {
    return fallback;
  }
}

export function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getMerchant() {
  return { ...DEFAULT_MERCHANT, ...read(KEYS.merchant, {}) };
}

export function escapeHTML(text) {
  return String(text).replace(/[&<>"']/g, (char) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
  ));
}
