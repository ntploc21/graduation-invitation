# Graduation Invitation – Phước Lộc

Static site. No build step. Mobile first.

## Run locally
    python3 -m http.server 8000
    open http://localhost:8000

## Deploy to GitHub Pages
1. Push this folder to a GitHub repo.
2. Settings → Pages → Source: `main` branch, `/ (root)`.
3. The site is at `https://<user>.github.io/<repo>/`.
4. Set `og:image` in `index.html` to the full URL of `assets/invitation.jpg` (needed for link previews).

## Personal links
Use the guest name only: `.../#anh-minh` or `.../#Chị-Lan`.

## Edit
All facts and map points are in the `CFG` object at the top of `js/app.js`.
Open item: set the exact meeting point in `CFG.meet`.
