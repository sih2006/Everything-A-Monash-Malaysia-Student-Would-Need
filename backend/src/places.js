// Food places near home, for the Places tab on Food. Collected from the web on 27 November 2026.
//
// Halal: a certificate from JAKIM is given to one outlet (premise), not to a whole brand. So each place says what its
// halal status rests on:
//   outlet: this outlet's certificate was found;  brand: the brand holds JAKIM certificates, this outlet was not checked;
//   owner:  a source says the business is Muslim-owned;  claim: the business says its food is halal, with no certificate;
//   listing: a food guide lists it that way;  name: only the name or the kind of food suggests it.
// 'porkFree' means no pork, but not halal: the meat may not be halal and there may be alcohol.
// Price for one person: '$' under RM 15, '$$' RM 15 to 35, '$$$' over RM 35. From food guides or typical menu prices; null
// when not known yet. `lat` and `lng` are a place's own spot, from OpenStreetMap; without them it is shown at its area.
// `match`: words in a bank or e-wallet record that mean this place (any case). Without it, the place's name is used.
// Keeping it up to date: a place that shuts gets `closed` (the day it was known to be closed) and leaves the map, but its
// visits stay in the owner's history. A place the owner tells us about gets `reported` (the day) instead of a web source.
// Change CHECKED whenever the list is checked again.

export const CHECKED = '2026-11-27';

export const HALAL_STATUS = ['certified', 'muslimFriendly', 'porkFree', 'unknown', 'notHalal'];
export const BASES = ['outlet', 'brand', 'owner', 'claim', 'listing', 'name'];
export const PRICES = ['$', '$$', '$$$'];

// The square on the map reaches from home to SS15 (the LRT station) in each direction.
export const EDGE = { name: 'SS15', lat: 3.0756824, lng: 101.5861786 };

const LIST = 'https://restaurantguru.com/Sunway-GEO-Avenue-Subang-Jaya-ml';
const BRAND = (slug) => `https://halalketak.com/brands/${slug}/`;
const MOHD_CHAN = 'https://vulcanpost.com/828473/mohd-chan-halal-chinese-muslim-cantonese-restaurant-malaysia/';
const GUIDE = (slug) => `https://hungreats.com/places/${slug}/`;

const p = (name, kind, halal, basis, source, price = null, match = null, more = {}) => ({ name, kind, halal, basis, source, price, ...(match ? { match } : {}), ...more });

export const AREAS = [
  {
    id: 'sunway-geo', name: 'Sunway Geo Avenue', lat: 3.0647651, lng: 101.6088508,   // OpenStreetMap
    places: [
      p('Burger King Sunway Geo Avenue', 'Fast food', 'certified', 'brand', BRAND('burger-king'), '$', ['burger king sunway'], { lat: 3.065148, lng: 101.608578 }),
      p('A&W Sunway Geo Avenue', 'Fast food', 'certified', 'brand', BRAND('a-and-w'), '$', ['a&w sunway geo', 'a & w sunway geo']),
      p('Tealive Sunway Geo', 'Drinks', 'certified', 'brand', BRAND('tealive'), '$', ['tealive sunway geo', 'tealive-sunway ge']),
      p('Oldtown White Coffee', 'Cafe', 'certified', 'brand', BRAND('oldtown-white-coffee'), '$$', ['oldtown sunway geo', 'old town sunway geo']),
      p('The Coffee Bean & Tea Leaf', 'Cafe', 'certified', 'brand', BRAND('coffee-bean'), '$$', ['coffee bean sunway geo']),
      p('Mohd Chan (Chinese Muslim)', 'Chinese, dim sum', 'muslimFriendly', 'owner', MOHD_CHAN, '$$', ['mohd chan-sunway ge', 'mohd chan sunway geo'], { closed: '2026-11-27' }),
      p('Ayam Gepuk Pak Gendut', 'Malay', 'muslimFriendly', 'name', LIST, '$'),
      p('Restoran Haji Iskandar', 'Malay', 'muslimFriendly', 'name', LIST),
      p('VAPS Nasi Kandar', 'Nasi kandar', 'muslimFriendly', 'name', LIST),
      p('Nasi Gulai AP', 'Malay', 'muslimFriendly', 'name', LIST),
      p('1978 Cucur Udang', 'Malay snacks', 'muslimFriendly', 'name', LIST),
      p('Restaurant Star Kebab', 'Kebab', 'muslimFriendly', 'name', LIST),
      p('San Francisco Coffee Sunway Geo', 'Cafe', 'certified', 'outlet', BRAND('san-francisco-coffee'), '$$', ['san francisco coffee sunway geo']),
      p('Mixue Sunway Geo', 'Ice cream and drinks', 'unknown', null, 'https://www.thestar.com.my/food/food-news/2025/12/13/mixue-achieves-halal-milestone', '$', ['mixue sunway geo', 'mixue-sunway geo'],
        { lat: 3.064784, lng: 101.608508, note: 'Mixue holds JAKIM certificates for many of its outlets; this one is not confirmed.', where: 'Unit K02-02' }),
      p('Hungry Club', 'Rice and pasta bowls', 'unknown', null, null, null, null, { reported: '2026-11-27', where: 'Opposite Burger King' }),
      p("Christine's Bakery", 'Bakery', 'muslimFriendly', 'claim', BRAND('christines-bakery'), '$', ["christine's bakery", 'christine bakery']),
      p('CoffeeBot Cafe', 'Coffee', 'unknown', null, LIST, '$', ['coffeebot']),
      p('Giraffe Café & Restaurant', 'Cafe', 'muslimFriendly', 'owner', 'https://www.lemon8-app.com/@cafehunter.my/7538990309703713297', '$$', null, { note: 'Its owners are applying for a halal certificate.' }),
      p('Miss Fu in Chengdu', 'Chinese', 'unknown', null, LIST),
      p('SenSen Malatang', 'Chinese hot pot', 'unknown', null, LIST),
      p('iTOR', 'Restaurant', 'porkFree', 'listing', GUIDE('itor-sunway-geo'), '$$'),
      p('Thai Bistro', 'Thai, seafood', 'porkFree', 'listing', GUIDE('thai-bistro-sunway-geo'), '$$'),
      p('VeryThai', 'Thai', 'notHalal', 'listing', GUIDE('very-thai-sunway-geo'), '$$'),
      p('Gobi Coffee', 'Cafe', 'unknown', null, LIST),
      p('Flower Girl Coffee', 'Cafe', 'porkFree', 'listing', GUIDE('flower-girl-coffee-sunway-geo'), '$$'),
      p('The Mad Alchemy', 'Cafe', 'unknown', null, LIST),
      p('Monkey Bean', 'Coffee', 'unknown', null, LIST),
      p('5 Coffee', 'Coffee', 'unknown', null, LIST),
      p('Sips Coffee', 'Coffee', 'unknown', null, LIST),
      p('Mr. Kopi', 'Coffee', 'unknown', null, LIST),
      p('Lim Ko Pi', 'Cafe', 'unknown', null, LIST),
      p('Kean Seng Kopitiam', 'Kopitiam', 'notHalal', 'listing', GUIDE('kean-seng-kopitiam-sunway-geo'), '$$'),
      p('Cafe Roffle', 'Desserts', 'unknown', null, LIST),
      p('Sweettime Dessert House', 'Desserts', 'unknown', null, LIST),
      p('Manna Dosirak', 'Korean', 'unknown', null, LIST),
      p('SOT BAB', 'Korean', 'notHalal', 'listing', GUIDE('sot-bab-sunway-geo'), '$$$'),
      p('Chicken Soup Master', 'Korean', 'porkFree', 'listing', GUIDE('chicken-soup-master-sunway-geo'), '$$$'),
      p('Chon Dak', 'Korean fried chicken', 'muslimFriendly', 'listing', GUIDE('chon-dak-sunway-geo'), '$$'),
      p('Suwon BBQ', 'Korean BBQ', 'unknown', null, LIST),
      p('The Bench Story', 'Korean', 'unknown', null, LIST),
      p('Kushiya Japanese Bistro', 'Japanese', 'notHalal', 'listing', GUIDE('kushiya-japanese-bistro-sunway-geo'), '$$'),
      p('Fukuniku Plus', 'Japanese', 'unknown', null, LIST),
      p('Hot & Roll', 'Restaurant', 'unknown', null, LIST),
      p('Vels Banana Leaf Curry House', 'Indian', 'porkFree', 'listing', 'https://froggybitsoflife.blogspot.com/2025/03/banana-leaf-set-with-chicken-varuval.html', null, null, { note: 'A diner wrote that it has no pork and no beef.' }),
      p('The Tiffin Spot', 'Indian', 'unknown', null, LIST),
      p('SiChuan Little Chef', 'Chinese', 'unknown', null, LIST),
      p('Tsuen Wan Restaurant', 'Chinese, Hong Kong', 'unknown', null, LIST),
      p('BM Yam Rice', 'Chinese', 'unknown', null, LIST),
      p('Mr. Tasty', 'Chinese', 'unknown', null, LIST),
      p('Carrot Express Mixed Rice', 'Chinese mixed rice', 'unknown', null, LIST),
      p('Mama Kwong', 'Restaurant', 'unknown', null, LIST),
      p("Peter's Gourmet", 'Restaurant', 'unknown', null, LIST),
      p('The Roast Meat Shop', 'Chinese roast meat', 'unknown', null, LIST),
      p('Donkas Lab', 'Korean pork cutlet', 'notHalal', 'listing', GUIDE('donkas-lab-sunway-geo'), '$$'),
      p('Beer Factory Express', 'Pub', 'notHalal', 'name', LIST)
    ]
  }
];

// Every place, with its area and the area's spot on the map.
export const PLACES = AREAS.flatMap((a) => a.places.map((place) => ({ ...place, area: a.name, lat: place.lat ?? a.lat, lng: place.lng ?? a.lng, exact: place.lat !== undefined })));
