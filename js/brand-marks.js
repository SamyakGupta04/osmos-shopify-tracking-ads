// Brand logos for the demo. All brands are invented.
// A mark is a small symbol on a 20 x 20 grid. It draws in `currentColor`,
// and its cut lines use `--cut`, so one drawing works white on the brand
// colour (the tracker marker) and in the brand colour on white (the ad line).
// A wordmark is the brand name set in the brand's own type style.

const CUT = 'style="stroke:var(--cut)"';
const CUT_FILL = 'style="fill:var(--cut)"';

export const MARKS = {
  // Moka Hills, coffee roaster: a coffee bean.
  bean: '<ellipse cx="10" cy="10" rx="5.4" ry="7.6" transform="rotate(35 10 10)" fill="currentColor"/>' +
        '<path d="M13.2 5.3C9.4 7.8 11.2 12 6.9 14.7" fill="none" stroke-width="1.5" stroke-linecap="round" ' + CUT + '/>',
  // Spout & Co., kettle maker: a gooseneck kettle.
  spout: '<rect x="3.5" y="8.5" width="9" height="8" rx="1.6" fill="currentColor"/>' +
         '<rect x="6" y="6.4" width="4" height="2.6" rx="1" fill="currentColor"/>' +
         '<path d="M12.3 14.6c3.2 0 2.6-6.8 5.2-8.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  // Kumbha Sleep, mattresses: a crescent moon.
  moon: '<path d="M12.6 2.9a7.4 7.4 0 1 0 4.6 11.6 6.2 6.2 0 0 1-4.6-11.6z" fill="currentColor"/>',
  // Pigeon Air, airline: a paper plane.
  plane: '<path d="M2.4 9.6L17.6 2.8 13.2 17.2 9.6 11.6z" fill="currentColor"/>' +
         '<path d="M9.6 11.6L17.6 2.8" fill="none" stroke-width="1.3" ' + CUT + '/>',
  // Kosh, credit card: a card with a stripe.
  card: '<rect x="2.6" y="4.8" width="14.8" height="10.4" rx="2" fill="currentColor"/>' +
        '<rect x="2.6" y="7.4" width="14.8" height="2.2" ' + CUT_FILL + '/>' +
        '<rect x="5" y="11.6" width="4" height="1.5" rx=".6" ' + CUT_FILL + '/>',
  // Crunchwala, snacks: a burst.
  burst: '<path d="M10 2.4L11.7 4.7L14.5 3.9L14.5 6.7L17.2 7.7L15.6 10L17.2 12.3L14.5 13.3L14.5 16.1L11.7 15.3L10 17.6L8.3 15.3L5.5 16.1L5.5 13.3L2.8 12.3L4.4 10L2.8 7.7L5.5 6.7L5.5 3.9L8.3 4.7z" fill="currentColor"/>',
  // Kadak Chai Co, the example in the brand portal: a cutting chai glass.
  chai: '<path d="M5.4 7.6h9.2l-1.4 9.2H6.8z" fill="currentColor"/>' +
        '<path d="M5.9 10.4h8.2" fill="none" stroke-width="1.1" ' + CUT + '/>' +
        '<path d="M8.2 2.6c-.8.9.8 1.5 0 2.6M11.6 2.6c-.8.9.8 1.5 0 2.6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>'
};

// Type styles for wordmarks. CSS classes `wm-<style>` set the look.
export const WORDMARKS = ['serif', 'caps', 'rounded', 'italic', 'mono', 'heavy'];

export function markSVG(name, size) {
  if (!MARKS[name]) return '';
  return '<svg class="mark" width="' + size + '" height="' + size + '" viewBox="0 0 20 20" aria-hidden="true">' + MARKS[name] + '</svg>';
}

export function wordmarkClass(type) {
  return 'wm-' + (WORDMARKS.includes(type) ? type : 'caps');
}
