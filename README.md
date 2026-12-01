# me
All my social profiles and contact links in one place.

Live site: **https://mehrabwv.github.io/me/** (once GitHub Pages is turned on, see below)

## Editing your links
Open **`links.js`**, the only file you need to change:
- `PROFILE`: your name, a one-line bio, and an optional photo.
- `LINKS`: one block per button (label, url, icon). Add, remove or reorder blocks.

Commit and push. The site updates in about a minute.

## Turning on GitHub Pages (one time)
1. Merge this code into the `main` branch.
2. On GitHub, open the repo and go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to *Deploy from a branch*, then choose **Branch:** `main` and the **/ (root)** folder, and click **Save**.
4. After about a minute the site is live at `https://mehrabwv.github.io/me/`.

## QR codes
- **Share this page** (bottom of the site) shows a QR code for the whole page.
- The small **QR button** next to each link shows a QR code for just that profile, so someone can scan it instead of you opening the link.

In the pop-up, **Copy link** copies that QR's link and **Save QR** downloads it as a PNG (e.g. `github-qr.png`).
The QR code points to the page URL, so you can change your links any time without reprinting it.

## Files
| File | What it does |
|---|---|
| `links.js` | **Your info and links (edit this)** |
| `index.html` | Page structure |
| `style.css` | Colors and layout (theme colors are at the top) |
| `app.js` | Builds the buttons and the QR pop-up from `links.js` |
