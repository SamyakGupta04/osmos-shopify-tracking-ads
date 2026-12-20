// What a page tells the ad server.
// It has the shipment signals and the order categories.
// It has no name, email, phone number, or address.

import { AD_UNIT } from './ad-server.js';

export function buildAdRequest(data, scenario) {
  return {
    client_id: data.merchant.client_id,
    page_type: 'ORDER_STATUS',
    ad_unit: AD_UNIT,
    context: {
      signals: scenario.signals,
      route: {
        origin: data.route.origin,
        destination: data.route.destination,
        distance_km: data.route.distance_km
      },
      order_categories: data.order.items.map((item) => item.category),
      product_name: data.order.items[0].short_name,
      merchant_sells: data.merchant.sells
    }
  };
}
