# ADR-0009: A map of food places

## Status

Proposed. Built on 27 November 2026 as a first frame for the owner to review. Not the owner's decision until they review it.

## Date

2026-11-27

## Context

The owner wants a map of food places near home on the Food screen: places with a halal certificate, Muslim-friendly places, the price range, and the places they visit often, found from their payments. The map is a square centred on home that reaches SS15 in each direction. The first frame covers only Sunway Geo Avenue.

The project rules say: free tiers only, no packages and no build step in `web/` without a record, and no personal data in the public repository.

## Options considered

1. **OpenStreetMap tiles, drawn by the app's own code.** The map is a grid of free 256-pixel images from `tile.openstreetmap.org`, with pins placed by about 30 lines of the same maths the tiles use (Web Mercator). No package, no key, no account. The tile servers see the area being looked at, and the screen must show "© OpenStreetMap contributors".
2. **Leaflet or MapLibre (a map library).** Dragging, zooming and pinch work out of the box, but it is a package the web app would load, against ADR-0003.
3. **Google Maps.** The best place data, but it needs a key and a billing account.
4. **No real map**: a drawn square with dots. Nothing leaves the laptop, but there are no streets, so it is hard to read.

## Decision (proposed)

Option 1. Two fixed views, **The area** (the square around home) and **Close up** (one mall), instead of free dragging and zooming. The place list lives in `backend/src/places.js`, with a source for every halal status and a note on what it rests on: this outlet's JAKIM certificate, the brand's certificates only, the owner being Muslim, or only the name. Home is typed in or taken from the device's location, and is kept only in the local database (`food.home`), never in the code.

## Consequences

- The map needs the internet. Without it, the pins and lists still show over an empty grey square.
- The OpenStreetMap tile servers see the requests for the tiles (the area, not who is asking). The app sends only its address as the referrer.
- Most places' exact spots are not in OpenStreetMap, so Close up shows them in rings around the mall, marked as estimates. The owner can move a place by pressing the map; the spot is saved only in the local database (`food.placeEdits`).
- Each place has an "Open in Google Maps" link: a search link with the place's name and area, which needs no key. Google only sees it when the owner presses it.
- Halal status can go out of date, and a certificate is for one outlet. The screen tells the user to check the certificate at the outlet.
- If dragging and zooming become important (for example on the phone app in 0.8), this decision is reviewed and a library such as Leaflet considered.
