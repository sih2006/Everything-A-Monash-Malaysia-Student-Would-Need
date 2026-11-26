// The food places map, drawn from OpenStreetMap tiles without a map library (ADR-0009).
// Positions use the Web Mercator projection that the tiles use: a point becomes pixels at a zoom level,
// and the map is the tiles and pins that fall inside a `width` by `height` window around the centre.

export const TILE = 256;
export const PLACE_VIEWS = [['area', 'The area'], ['close', 'Close up']];
export const HALAL_FILTERS = [['all', 'All'], ['certified', 'Halal certified'], ['muslimFriendly', 'Muslim-friendly'], ['unknown', 'Not checked'], ['notHalal', 'Not halal']];
export const PRICE_FILTERS = [['all', 'Any price'], ['$', '$'], ['$$', '$$'], ['$$$', '$$$']];
export const HALAL_WORDS = {
  certified: { text: 'Halal certified', mark: 'H', colour: 3 },
  muslimFriendly: { text: 'Muslim-friendly', mark: 'M', colour: 1 },
  unknown: { text: 'Not checked', mark: '?', colour: 0 },
  notHalal: { text: 'Not halal', mark: '×', colour: 2 }
};
export const BASIS_WORDS = {
  outlet: "This outlet's JAKIM certificate is listed",
  brand: 'The brand holds JAKIM certificates; this outlet is not checked',
  owner: 'Muslim-owned; this outlet has no certificate on record',
  name: 'Only from the name or the kind of food; not checked'
};
export const PRICE_WORDS = { $: 'under RM 15 a person', $$: 'RM 15 to 30 a person', $$$: 'over RM 30 a person' };
const ZOOM = { area: 14, close: 18 };

export const isOneOf = (list, value) => list.some(([id]) => id === value);
export const tileUrl = (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;

// A point in world pixels at zoom `z`.
export function project(lat, lng, z) {
  const size = TILE * 2 ** z;
  const s = Math.sin((lat * Math.PI) / 180);
  return { x: ((lng + 180) / 360) * size, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * size };
}

// Places that pass the filters. Closed places are never shown on the map or in the list of places to go.
export function filterPlaces(places, { halal = 'all', price = 'all' } = {}) {
  return places.filter((p) => !p.closed && (halal === 'all' || p.halal === halal) && (price === 'all' || p.price === price));
}

// Everything needed to draw the map, in percent of the window so it scales with the screen.
// "The area" shows the square around home and one pin per area. "Close up" shows each place around its area:
// a place's spot inside a mall is not known yet, so places sit in rings around the mall's centre.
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
  const pins = view === 'area'
    ? [{ ...at(data.area.lat, data.area.lng), label: data.area.name, count: shown.filter((p) => p.area === data.area.name).length }].filter((p) => p.count > 0)
    : shown.map((p, i) => {
      // Rings of 8, 14, 20 ... pins around the mall, the most visited nearest the centre.
      let ring = 0, start = 0;
      while (i >= start + 8 + ring * 6) { start += 8 + ring * 6; ring += 1; }
      const inRing = 8 + ring * 6, angle = ((i - start) / inRing) * 2 * Math.PI - Math.PI / 2, r = 62 + ring * 44;
      const base = project(p.lat, p.lng, z);
      return { ...pct({ x: base.x + r * Math.cos(angle), y: base.y + r * Math.sin(angle) }), place: p, ...HALAL_WORDS[p.halal] };
    });
  return {
    view, z, aspect: `${width} / ${height}`, tiles, pins,
    square: view === 'area' ? { x: nw.x, y: nw.y, w: se.x - nw.x, h: se.y - nw.y } : null,
    home: data.centre.isHome ? at(data.centre.lat, data.centre.lng) : null,
    mall: view === 'close' ? at(data.area.lat, data.area.lng) : null,
    count: shown.length
  };
}
