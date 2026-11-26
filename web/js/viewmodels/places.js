// The food places map, drawn from OpenStreetMap tiles without a map library (ADR-0009).
// Positions use the Web Mercator projection that the tiles use: a point becomes pixels at a zoom level,
// and the map is the tiles and pins that fall inside a `width` by `height` window around the centre.

export const TILE = 256;
export const PLACE_VIEWS = [['area', 'The area'], ['close', 'Close up']];
export const HALAL_FILTERS = [['all', 'All'], ['certified', 'Halal certified'], ['muslimFriendly', 'Muslim-friendly'], ['porkFree', 'Pork-free'], ['unknown', 'Not checked'], ['notHalal', 'Not halal']];
export const PRICE_FILTERS = [['all', 'Any price'], ['$', '$'], ['$$', '$$'], ['$$$', '$$$']];
export const HALAL_WORDS = {
  certified: { text: 'Halal certified', mark: 'H', colour: 3, tone: 'good' },
  muslimFriendly: { text: 'Muslim-friendly', mark: 'M', colour: 1, tone: 'good' },
  porkFree: { text: 'Pork-free, not halal', mark: 'P', colour: 4, tone: 'warn' },
  unknown: { text: 'Not checked', mark: '?', colour: 0, tone: '' },
  notHalal: { text: 'Not halal', mark: '×', colour: 2, tone: 'warn' }
};
export const BASIS_WORDS = {
  outlet: "This outlet's JAKIM certificate is listed",
  brand: 'The brand holds JAKIM certificates; this outlet is not checked',
  owner: 'Muslim-owned; no certificate on record',
  claim: 'Says its food is halal; no certificate',
  listing: 'From a food guide; no certificate on record',
  name: 'Only from the name or the kind of food; not checked'
};
export const PRICE_WORDS = { $: 'under RM 15 a person', $$: 'RM 15 to 35 a person', $$$: 'over RM 35 a person' };
const ZOOM = { area: 14, close: 18 };

export const isOneOf = (list, value) => list.some(([id]) => id === value);
// The halal filter can pick several statuses (for example Halal certified and Muslim-friendly). An empty list means all.
// `saved` may be a list, or the text kept in the browser: 'certified,muslimFriendly', or an old single value such as 'all'.
export const halalPicks = (saved) => (Array.isArray(saved) ? saved : String(saved ?? '').split(',')).filter((v) => v !== 'all' && isOneOf(HALAL_FILTERS, v));
export const toggleHalal = (picks, value) => (!isOneOf(HALAL_FILTERS, value) || value === 'all' ? picks
  : picks.includes(value) ? picks.filter((v) => v !== value) : [...picks, value]);
export const tileUrl = (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
// The place's own page on Google Maps, found by its name and area. No key is needed for a search link.
export const googleMapsUrl = (p) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.name}, ${p.area}`)}`;

// A point in world pixels at zoom `z`, and back.
export function project(lat, lng, z) {
  const size = TILE * 2 ** z;
  const s = Math.sin((lat * Math.PI) / 180);
  return { x: ((lng + 180) / 360) * size, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * size };
}
export function unproject(x, y, z) {
  const size = TILE * 2 ** z;
  const n = Math.PI - (2 * Math.PI * y) / size;
  return { lat: (180 / Math.PI) * Math.atan(Math.sinh(n)), lng: (x / size) * 360 - 180 };
}

// Places to show: open, not hidden, and passing the filters.
export function filterPlaces(places, { halal = [], price = 'all' } = {}) {
  const picks = halalPicks(halal);
  return places.filter((p) => !p.closed && !p.hidden && (picks.length === 0 || picks.includes(p.halal)) && (price === 'all' || p.price === price));
}

// Everything needed to draw the map, in percent of the window so it scales with the screen.
// "The area" shows the square around home and one pin per area. "Close up" shows each place: at its own spot when it is
// known (or the user put it there), or else in rings around the mall's centre, marked as an estimate.
export function presentPlacesMap(data, filters = {}, width = 640, height = 640) {
  const view = filters.view === 'close' ? 'close' : 'area';
  const z = ZOOM[view];
  const focus = view === 'close' ? data.area : data.centre;
  const c = project(focus.lat, focus.lng, z);
  const left = c.x - width / 2, top = c.y - height / 2;
  const pct = (pt) => ({ x: ((pt.x - left) / width) * 100, y: ((pt.y - top) / height) * 100 });
  const at = (lat, lng) => pct(project(lat, lng, z));
  const tiles = [];
  for (let tx = Math.floor(left / TILE); tx * TILE < left + width; tx += 1) {
    for (let ty = Math.floor(top / TILE); ty * TILE < top + height; ty += 1) {
      tiles.push({ url: tileUrl(z, tx, ty), x: ((tx * TILE - left) / width) * 100, y: ((ty * TILE - top) / height) * 100, w: (TILE / width) * 100, h: (TILE / height) * 100 });
    }
  }
  const shown = filterPlaces(data.places, filters);
  const nw = at(data.bounds.north, data.bounds.west), se = at(data.bounds.south, data.bounds.east);
  let pins;
  if (view === 'area') {
    const count = shown.filter((p) => p.area === data.area.name).length;
    pins = count ? [{ ...at(data.area.lat, data.area.lng), label: data.area.name, count }] : [];
  } else {
    let n = 0;
    pins = shown.map((p) => {
      const words = HALAL_WORDS[p.halal];
      if (p.exact || p.moved) return { ...at(p.lat, p.lng), place: p, ...words, estimated: false };
      // Rings of 8, 14, 20 ... pins around the mall, the most visited nearest the centre.
      const i = n++;
      let ring = 0, start = 0;
      while (i >= start + 8 + ring * 6) { start += 8 + ring * 6; ring += 1; }
      const angle = ((i - start) / (8 + ring * 6)) * 2 * Math.PI - Math.PI / 2, r = 62 + ring * 44;
      const base = project(p.lat, p.lng, z);
      return { ...pct({ x: base.x + r * Math.cos(angle), y: base.y + r * Math.sin(angle) }), place: p, ...words, estimated: true };
    });
  }
  return {
    view, z, aspect: `${width} / ${height}`, tiles, pins,
    window: { left, top, width, height },     // in world pixels: turns a press on the map back into a place on Earth
    square: view === 'area' ? { x: nw.x, y: nw.y, w: se.x - nw.x, h: se.y - nw.y } : null,
    home: data.centre.isHome ? at(data.centre.lat, data.centre.lng) : null,
    mall: view === 'close' ? at(data.area.lat, data.area.lng) : null,
    count: shown.length
  };
}

// Where a press on the map is on Earth: `fx` and `fy` are 0 to 1 across the map's width and height.
export function pointAt(window, z, fx, fy) {
  return unproject(window.left + fx * window.width, window.top + fy * window.height, z);
}
