# Graduation Invitation – Phước Lộc

Static site. No build step. Mobile first.

## Run locally
    python3 -m http.server 8000
    open http://localhost:8000

## Deploy to GitHub Pages
1. Push this folder to a GitHub repo.
2. Settings → Pages → Source: `main` branch, `/ (root)`.
3. The site is at `https://graduation.ntploc21.xyz/`.
4. `og:image` already points to the Pages URL. Change it if the repo name changes.

## Personal links
Use the guest name only: `.../#anh-minh` or `.../#Chị-Lan`.

## Edit
All facts and map points are in the `CFG` object at the top of `js/app.js`.

## Spitfire page
`/spitfire/` is a copy of the page for the Spitfire team. It has its own card (`assets/invitation-spitfire.jpg`),
ceremony time 10:30–11:30, and an extra map from HCMUS to MOO BEEF STEAK (`js/chai.js`).
Page settings are in `window.PAGE` at the bottom of `spitfire/index.html`.
Guest names on `/spitfire/` are checked against a list of Spitfire members.
A name not in the list shows "team Spitfire". The list is stored as hashes in `js/spitfire-allow.js`.
The real names are in `~/hcmus/spitfire-members.txt` (outside the repo, do not commit it).
To add a name or a nickname, edit that file and run `node tools/build-spitfire-allow.mjs`, then bump the `?v` of `spitfire-allow.js` in `spitfire/index.html` and `sw.js`.
If you change shared text in `index.html`, change it in `spitfire/index.html` too.

## Axon page
`/axon/` is the Spitfire page without the after-party part. It uses the general card and the 10:30–12:00 arrival time.
Its name list is `js/axon-allow.js` (Spitfire members plus the names in `~/hcmus/axon-extra.txt`).
Build it with `node tools/build-spitfire-allow.mjs --out js/axon-allow.js ~/hcmus/spitfire-members.txt ~/hcmus/axon-extra.txt`.

## Offline
`sw.js` caches the page, Leaflet, fonts and images. Both walking routes are fixed in `CFG`.
OSM tiles are not cached (OSM policy). With no network, or if tiles fail, the map shows an SVG sketch.
When you change a cached file: bump `?v=N` in `index.html` and `CACHE` in `sw.js`, and update `CORE` if the `?v=N` names change.
