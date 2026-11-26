import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HALAL_WORDS, TILE, filterPlaces, presentPlacesMap, project, tileUrl } from '../js/viewmodels/places.js';

const close = (a, b, d = 1e-6) => Math.abs(a - b) < d;

test('places map: points become tile pixels the way OpenStreetMap tiles do', () => {
  assert.deepEqual(project(0, 0, 0), { x: 128, y: 128 });               // the middle of the one world tile
  assert.ok(close(project(0, 180, 1).x, TILE * 2));
  assert.ok(project(10, 0, 3).y < project(0, 0, 3).y);                  // north is up
  assert.equal(tileUrl(14, 1, 2), 'https://tile.openstreetmap.org/14/1/2.png');
});

const place = (name, halal, price, visits = 0) => ({ name, halal, price, visits, area: 'Test Mall', lat: 3.1, lng: 101.6 });
const data = {
  centre: { lat: 3.1, lng: 101.6, isHome: false }, area: { name: 'Test Mall', lat: 3.1, lng: 101.6 },
  bounds: { south: 3.08, north: 3.12, west: 101.58, east: 101.62 },
  places: [place('A', 'certified', '$', 5), place('B', 'muslimFriendly', '$$'), place('C', 'unknown', null), place('D', 'notHalal', '$')]
};

test('places map: filters by halal status and price', () => {
  assert.deepEqual(filterPlaces(data.places, { halal: 'certified' }).map((p) => p.name), ['A']);
  assert.deepEqual(filterPlaces(data.places, { price: '$' }).map((p) => p.name), ['A', 'D']);
  assert.equal(filterPlaces(data.places, {}).length, 4);
  assert.deepEqual(filterPlaces([...data.places, { ...place('E', 'certified', '$'), closed: '2026-03-01' }], { halal: 'certified' }).map((p) => p.name), ['A']);   // closed: never shown
});

test('places map: the area view covers the window with tiles and centres the square; one pin per area', () => {
  const map = presentPlacesMap(data, { view: 'area' }, 640, 640);
  assert.equal(map.z, 14);
  for (const corner of [[0, 0], [99.9, 0], [0, 99.9], [99.9, 99.9]]) {
    assert.ok(map.tiles.some((t) => t.x <= corner[0] && corner[0] < t.x + t.w && t.y <= corner[1] && corner[1] < t.y + t.h), `corner ${corner}`);
  }
  assert.ok(close(map.square.x + map.square.w / 2, 50, 0.01) && close(map.square.y + map.square.h / 2, 50, 0.01));
  assert.deepEqual(map.pins.map((p) => p.count), [4]);
  assert.equal(map.home, null);
  assert.deepEqual(presentPlacesMap(data, { view: 'area', halal: 'notHalal' }).pins.map((p) => p.count), [1]);
  assert.deepEqual(presentPlacesMap(data, { view: 'area', price: '$$$' }).pins, []);   // nothing to show: no pin
});

test('places map: close up shows each place around the mall with its letter, and a home pin when set', () => {
  const map = presentPlacesMap({ ...data, centre: { lat: 3.101, lng: 101.601, isHome: true } }, { view: 'close' }, 640, 640);
  assert.equal(map.z, 18);
  assert.equal(map.square, null);
  assert.deepEqual(map.pins.map((p) => p.mark), ['H', 'M', '?', '×']);
  assert.ok(close(map.mall.x, 50) && close(map.mall.y, 50));           // close up is centred on the mall
  for (const p of map.pins) assert.ok(close(Math.hypot((p.x - 50) * 6.4, (p.y - 50) * 6.4), 62, 1e-6));   // the first ring
  assert.ok(map.home.x > 50 && map.home.y < 50);                        // home is north-east of the mall
  assert.equal(HALAL_WORDS.certified.text, 'Halal certified');
});
