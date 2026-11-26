// Food places near home, for the Places tab on Food. Collected from the web on 27 November 2026.
//
// Halal: a certificate from JAKIM is given to one outlet (premise), not to a whole brand. So each place says what its
// halal status rests on:
//   outlet: this outlet's certificate was found;  brand: the brand holds JAKIM certificates, this outlet was not checked;
//   owner:  a source says the business is Muslim-owned;  name: only the name or the kind of food suggests it.
// Price for one person: '$' under RM 15, '$$' RM 15 to 30, '$$$' over RM 30. Estimates from typical menu prices; null when
// not known yet. A place's spot inside a mall is not known yet, so it is shown at the mall.
// `match`: words in a bank or e-wallet record that mean this place (any case). Without it, the place's name is used.
// Keeping it up to date: a place that shuts gets `closed` (the day it was known to be closed) and leaves the map, but its
// visits stay in the owner's history. A place the owner tells us about gets `reported` (the day) instead of a web source.
// Change CHECKED whenever the list is checked again.

export const CHECKED = '2026-11-27';

export const HALAL_STATUS = ['certified', 'muslimFriendly', 'unknown', 'notHalal'];
export const PRICES = ['$', '$$', '$$$'];

// The square on the map reaches from home to SS15 (the LRT station) in each direction.
export const EDGE = { name: 'SS15', lat: 3.0756824, lng: 101.5861786 };

const LIST = 'https://restaurantguru.com/Sunway-GEO-Avenue-Subang-Jaya-ml';
const BRAND = (slug) => `https://halalketak.com/brands/${slug}/`;
const MOHD_CHAN = 'https://vulcanpost.com/828473/mohd-chan-halal-chinese-muslim-cantonese-restaurant-malaysia/';

const p = (name, kind, halal, basis, source, price = null, match = null, more = {}) => ({ name, kind, halal, basis, source, price, ...(match ? { match } : {}), ...more });

export const AREAS = [
  {
    id: 'sunway-geo', name: 'Sunway Geo Avenue', lat: 3.0647651, lng: 101.6088508,   // OpenStreetMap
    places: [
      p('Burger King Sunway Geo Avenue', 'Fast food', 'certified', 'brand', BRAND('burger-king'), '$', ['burger king sunway']),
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
      p('Hungry Club', 'Rice and pasta bowls', 'unknown', null, null, null, null, { reported: '2026-11-27', where: 'Opposite Burger King' }),
      p("Christine's Bakery", 'Bakery', 'unknown', null, LIST, '$', ["christine's bakery", 'christine bakery']),
      p('CoffeeBot Cafe', 'Coffee', 'unknown', null, LIST, '$', ['coffeebot']),
      p('Giraffe Café & Restaurant', 'Cafe', 'unknown', null, LIST),
      p('Miss Fu in Chengdu', 'Chinese', 'unknown', null, LIST),
      p('SenSen Malatang', 'Chinese hot pot', 'unknown', null, LIST),
      p('iTOR', 'Restaurant', 'unknown', null, LIST),
      p('Thai Bistro', 'Thai, seafood', 'unknown', null, LIST),
      p('VeryThai', 'Thai', 'unknown', null, LIST),
      p('Gobi Coffee', 'Cafe', 'unknown', null, LIST),
      p('Flower Girl Coffee', 'Cafe', 'unknown', null, LIST),
      p('The Mad Alchemy', 'Cafe', 'unknown', null, LIST),
      p('Monkey Bean', 'Coffee', 'unknown', null, LIST),
      p('5 Coffee', 'Coffee', 'unknown', null, LIST),
      p('Sips Coffee', 'Coffee', 'unknown', null, LIST),
      p('Mr. Kopi', 'Coffee', 'unknown', null, LIST),
      p('Lim Ko Pi', 'Cafe', 'unknown', null, LIST),
      p('Kean Seng Kopitiam', 'Kopitiam', 'unknown', null, LIST),
      p('Cafe Roffle', 'Desserts', 'unknown', null, LIST),
      p('Sweettime Dessert House', 'Desserts', 'unknown', null, LIST),
      p('Manna Dosirak', 'Korean', 'unknown', null, LIST),
      p('SOT BAB', 'Korean', 'unknown', null, LIST),
      p('Chicken Soup Master', 'Korean', 'unknown', null, LIST),
      p('Chon Dak', 'Korean', 'unknown', null, LIST),
      p('Suwon BBQ', 'Korean BBQ', 'unknown', null, LIST),
      p('The Bench Story', 'Korean', 'unknown', null, LIST),
      p('Kushiya Japanese Bistro', 'Japanese', 'unknown', null, LIST),
      p('Fukuniku Plus', 'Japanese', 'unknown', null, LIST),
      p('Hot & Roll', 'Restaurant', 'unknown', null, LIST),
      p('Vels Banana Leaf Curry House', 'Indian', 'unknown', null, LIST),
      p('The Tiffin Spot', 'Indian', 'unknown', null, LIST),
      p('SiChuan Little Chef', 'Chinese', 'unknown', null, LIST),
      p('Tsuen Wan Restaurant', 'Chinese, Hong Kong', 'unknown', null, LIST),
      p('BM Yam Rice', 'Chinese', 'unknown', null, LIST),
      p('Mr. Tasty', 'Chinese', 'unknown', null, LIST),
      p('Carrot Express Mixed Rice', 'Chinese mixed rice', 'unknown', null, LIST),
      p('Mama Kwong', 'Restaurant', 'unknown', null, LIST),
      p("Peter's Gourmet", 'Restaurant', 'unknown', null, LIST),
      p('The Roast Meat Shop', 'Chinese roast meat', 'unknown', null, LIST),
      p('Donkas Lab', 'Korean pork cutlet', 'notHalal', 'name', LIST),
      p('Beer Factory Express', 'Pub', 'notHalal', 'name', LIST)
    ]
  }
];

// Every place, with its area and the area's spot on the map.
export const PLACES = AREAS.flatMap((a) => a.places.map((place) => ({ ...place, area: a.name, lat: a.lat, lng: a.lng, exact: false })));
