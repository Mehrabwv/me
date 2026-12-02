# me
All my social profiles and contact links in one place.

Live site: **https://mehrabwv.github.io/me/** (password-protected)

## Editing your links
Open **`links.js`**, the only file you need to change:
- `PROFILE`: your name (shown large at the top), the small line under it, a one-line bio, and an optional photo.
- `LINKS`: one block per button (label, url, icon, and an optional username). Add, remove or reorder blocks.

Commit to `main`. GitHub Actions rebuilds and re-encrypts the site in about a minute (see the **Actions** tab).

## How the password protection works
- On every push to `main`, `.github/workflows/deploy.yml` runs `build.js`. It bundles the page into one file and encrypts it with [StatiCrypt](https://github.com/robinmoisson/staticrypt) using the `SITE_PASSWORD` secret.
- Visitors see a password box. The page is decrypted in their browser only if the password is right.
- The **Share this page** QR code contains an unlock code, so **anyone who scans it gets straight in** without typing the password. Only share that QR with people you want to have access.
- The page is marked `noindex`, so search engines won't list it.
- ⚠️ The encrypted *site* hides your info, but the *repo* source (`links.js`) is readable by anyone while the repo is public. Make the repo private to fully hide it (needs GitHub Pro, which is free with the GitHub Student Developer Pack).

## One-time setup
1. **Add the password:** go to **Settings → Secrets and variables → Actions → New repository secret**. Name it `SITE_PASSWORD` and use at least 14 characters as the value.
2. **Switch Pages to Actions:** go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. **Run it:** go to **Actions → Deploy site → Run workflow** (or just push any change).

## Changing the password
Update the `SITE_PASSWORD` secret, then re-run the workflow. ⚠️ This **changes the QR unlock code**, so old printed QR codes will show the password box instead. Make and print a new QR afterwards.
(Don't change `SALT` in `build.js` either, for the same reason.)

## Save it as an app on your phone
- **iPhone (Safari):** open the site, tap **Share** → **Add to Home Screen** → **Add**.
- **Android (Chrome):** open the site, tap **⋮** → **Add to Home screen** (or **Install app**).

It opens full-screen with its own chip icon, and works offline after the first visit. The home-screen app stores its unlock separately from the browser, so enter the password once and tick **Remember me** (it lasts a year).

## Android app (NFC tap to share)
`android/` is a small Android app that shows this page and adds what a website can't do:
- **Tap to share:** while the app is open, another phone can tap yours (NFC) to open your page. If a QR sheet is open, the tap shares that link instead.
- **Full brightness** and screen kept on while a QR code is showing.
- **Save QR** saves the image to Photos (Pictures/Mehrab).

GitHub Actions (`.github/workflows/android.yml`) builds it whenever `android/` changes. Download **mehrab-links.apk** from the [Android app release](https://github.com/mehrabwv/me/releases/tag/android-app) on your phone and open it to install (allow Chrome to install apps when asked). NFC must be on, and the phone unlocked with the app open.

## QR codes
- **Share this page** shows a QR code for the whole page, with the unlock code included.
- The small **QR button** next to each link shows a QR code for just that profile.

In the pop-up, **Copy link** copies that QR's link and **Save QR** downloads it as a PNG.

## Files
| File | What it does |
|---|---|
| `links.js` | **Your info and links (edit this)** |
| `index.html` | Page structure |
| `style.css` | Colors and layout (theme colors are at the top) |
| `password-page.css` | Restyles the password page to match |
| `manifest.webmanifest`, `sw.js`, `icons/` | Home-screen app: name, icon, offline support |
| `app.js` | Builds the buttons and the QR pop-up from `links.js` |
| `build.js` | Bundles and encrypts the site (run by GitHub Actions) |
| `.github/workflows/deploy.yml` | Runs `build.js` and publishes to GitHub Pages |
| `package.json` | Pins the versions of StatiCrypt, the icons (Font Awesome), the font (Hanken Grotesk) and the QR library |

The icons, font and QR library are copied from `node_modules` into the published site at build time, so the page loads nothing from outside servers.

## Previewing locally (optional)
Run `npm ci`, then `node build.js vendor` (copies the libraries into `vendor/`). Then open `index.html` through any local web server to see the unencrypted page.
To test the encrypted build, run `SITE_PASSWORD='your-long-password' node build.js`, and open `dist/index.html` through a local web server.
