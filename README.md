# Tracking page ads for Shopify, by Osmos

A working prototype for the Osmos FDE assignment. It shows how Osmos can put brand ads on the order tracking page of a Shopify store.

**Live demo:** https://samyakgupta04.github.io/osmos-shopify-tracking-ads/

## The idea in one paragraph

Shoppers open the tracking page again and again while they wait. Food delivery apps in India already sell that attention: Swiggy lets a brand replace the rider icon on the map. A Shopify parcel has no rider and takes days, so this prototype uses what the shopper reads on a Shopify page: where the parcel is, and one sentence about it. The brand becomes the marker on a route tracker, and it buys one line of text that is written from the live shipment facts. For example, for a kettle order on its fourth visit of the day: "Check number 4 today. You need a coffee. Oh. Right."

A brand can also add an entrance, the flying mascot. When the parcel reaches a new stop since the last visit, the brand's character carries the parcel along the route and then becomes the marker. Uber tested the same idea in December 2026, with Harry Potter's owl on its ride map.

## Run it

Open the live demo above. Nothing to install.

To run it on your computer, you need Python 3 or any static file server. There is no build step and no dependency.

```bash
git clone https://github.com/SamyakGupta04/osmos-shopify-tracking-ads.git
cd osmos-shopify-tracking-ads
python3 -m http.server 8000
```

Open http://localhost:8000. Do not open the HTML files directly: the browser does not load the JSON files from a `file://` address.

All three screens share state in the browser. To start again from the sample data, click **Reset demo** in the Demo panel on the tracking page.

## The three screens

| Screen | File | What to do |
|---|---|---|
| Shopper | `tracking.html` | Use the Demo panel to change the shipment state and the ad server behaviour. Watch the events. |
| Merchant | `merchant.html` | Install the app, add the block, set the brand rules, go live. |
| Brand | `brand.html` | Write one line for each moment, see the preview, launch. |

The three screens share state. A campaign that you launch in the brand portal competes in the auction on the tracking page immediately. A category that the merchant blocks stops those brands on the tracking page.

## How it meets the brief

**The ad comes from a mocked ad server response.** `js/ad-server.js` is the mock server. The page sends a request and gets JSON back after a delay. The campaigns are in `data/campaigns.json`. The server finds the shopper's moment from the shipment signals, runs an auction (highest bid among the eligible campaigns), fills the live details into the line, and returns this:

```json
{
  "request_id": "…",
  "ads": {
    "TRACKING_STATUS_LINE": [
      {
        "uclid": "1f5b1a93-…",
        "campaign_id": "cmp_moka_hills",
        "moment": "reached_hub",
        "brand": { "name": "Moka Hills", "color": "#a8481f", "icon": "bean", "type": "serif" },
        "elements": {
          "line": "Your kettle made it to Hubli. Our beans grow a few hours south. They waved.",
          "cta_text": null,
          "landing_url": "landing.html?brand=Moka%20Hills&…"
        }
      }
    ]
  }
}
```

The shape follows the pattern in the Osmos docs: each ad has a `uclid`, and the events send that `uclid` back.

**Events fire one time.** `js/events.js` sends an impression when half of the ad is on the screen, and a click when the shopper clicks it. Each event is keyed by `uclid` and event name, so a second scroll or a second click does not send it again. Events go to the browser console and to the Events list in the Demo panel.

**The no-ad case.** The route tracker draws first and needs no ad. If the ad server returns nothing, the tracker keeps a plain black marker and there is no gap. If the ad server is slow, the page stops waiting at 1 second and drops the late answer. Use "No ad" and "Slow" in the Demo panel to see the two cases.

**Merchant onboarding.** Four clicks: install, add the block, set the brand rules, go live. The merchant can block brand categories and hide brands that sell what the store sells.

**Brand campaign creation.** The brand selects which shoppers to reach, writes one line for each moment, adds live details such as `{days_left}` or `{hub_city}`, and sets a bid. The preview shows the line on a tracking page as the brand types.

## Where things are

```
tracking.html         the order status page
merchant.html         merchant setup
brand.html            brand portal
landing.html          where a click on the ad goes
data/order.json       the sample order and its six shipment states
data/campaigns.json   the mocked campaigns
js/ad-server.js       mock ad server: moments, auction, live details, latency
js/ad-request.js      what the page sends to the ad server
js/events.js          impression and click tracking, one time for each ad
js/tracking.js        the page: draw, ask for an ad, handle no ad
js/tracker-view.js    HTML for the shipment card and the tracker
js/brand-marks.js     brand logos and wordmark styles
js/demo-panel.js      the Demo panel, not part of the product
js/merchant.js        merchant setup flow
js/brand.js           brand portal
js/store.js           shared state in localStorage
```

Common changes:

- Change a line or a bid: `data/campaigns.json`.
- Turn the flying mascot on or off for a campaign: `"entrance": "mascot"` in `data/campaigns.json`. The drawing is `MASCOT` in `js/tracker-view.js`, and the motion is in `css/styles.css`.
- Add a moment: `detectMoment` in `js/ad-server.js`, then add lines for it.
- Change the timeout: `AD_TIMEOUT_MS` in `js/tracking.js`.
- Change the impression rule: `trackImpressionWhenVisible` in `js/events.js`.

## What is mocked

- **Shopify.** The page copies the layout of the Shopify Order status page. In production the tracker is a customer account UI extension in the slot that Shopify gives apps inside the shipment card.
- **The ad server and the event endpoint.** They are JavaScript functions, not HTTP calls.
- **The database.** The browser's `localStorage` holds the merchant settings, the launched campaigns, and the event log.
- **The shipment.** The six shipment states, the hub city, and the visit count come from `data/order.json`. In production they come from the carrier's tracking events and from a count of page views for that order.
- **The brands.** Northfold, Moka Hills, and all other brand names and logos are invented.

## Privacy

The ad request has the shipment signals, the route, and the product categories of the order. It has no name, email, phone number, or address. See `js/ad-request.js`.

## AI tools

I used Claude (Claude Code) for research on existing tracking page ads, for the concept drawings, and for the code. I directed the idea, selected the concept, and reviewed the result.
