// Builds the password-protected site into the dist/ folder.
// GitHub Actions runs this on every push to main (see .github/workflows/deploy.yml).
//
// Steps:
//   1. Bundle index.html + style.css + links.js + app.js into ONE html file
//      (so none of your info is left in separate, unencrypted files).
//   2. Make the "share link" that unlocks the page automatically.
//      It goes in the page's Share QR code, so people who scan it skip the password.
//   3. Encrypt the bundle with StatiCrypt using your SITE_PASSWORD secret.
//   4. Tell search engines not to list the page (noindex).

const fs = require("fs");
const { execFileSync } = require("child_process");

const SITE_URL = "https://mehrabwv.github.io/me/";
// Random value mixed into the password hash. It is NOT secret, but keep it
// the same: changing it changes the share link, so printed QR codes stop working.
const SALT = "cd5f0a841cd499722fb40061aea55b7c";

// The icon font and QR library are served from this site (copied out of
// node_modules, installed by `npm ci`) instead of an outside CDN, so no other
// server can change the page or see who visits it.
function copyVendor(dest) {
  const files = {
    "node_modules/qrcodejs/qrcode.min.js": "qrcode.min.js",
    "node_modules/qrcodejs/LICENSE": "qrcode-LICENSE.txt",
    "node_modules/@fortawesome/fontawesome-free/css/all.min.css": "fontawesome/css/all.min.css",
    "node_modules/@fortawesome/fontawesome-free/webfonts": "fontawesome/webfonts",
    "node_modules/@fortawesome/fontawesome-free/LICENSE.txt": "fontawesome/LICENSE.txt",
    "node_modules/@fontsource/barlow-semi-condensed/LICENSE": "fonts/barlow-LICENSE.txt",
  };
  for (const weight of [400, 500, 600]) {
    const font = `barlow-semi-condensed-latin-${weight}-normal.woff2`;
    files[`node_modules/@fontsource/barlow-semi-condensed/files/${font}`] = `fonts/${font}`;
  }
  for (const [from, to] of Object.entries(files)) {
    if (!fs.existsSync(from)) fail(`${from} is missing. Run "npm ci" first.`);
    fs.cpSync(from, `${dest}/${to}`, { recursive: true });
  }
}

// `node build.js vendor`: only copy the libraries into ./vendor, so index.html
// can be previewed locally without a password or encryption.
if (process.argv[2] === "vendor") {
  copyVendor("vendor");
  console.log("Copied libraries into vendor/");
  process.exit(0);
}

const password = process.env.SITE_PASSWORD;
if (!password) fail("SITE_PASSWORD is not set. Add it under Settings → Secrets and variables → Actions.");
if (password.length < 14) fail("SITE_PASSWORD must be at least 14 characters so it can't be guessed by brute force.");

const staticrypt = (...args) =>
  execFileSync("npx", ["staticrypt", ...args, "--short", "-c", "false", "--salt", SALT], {
    env: { ...process.env, STATICRYPT_PASSWORD: password },
    stdio: ["ignore", "pipe", "inherit"], // never prompt; capture output so the link isn't printed to the public log
  }).toString().trim();

// ---- 1. Bundle into one file ----
const read = (f) => fs.readFileSync(f, "utf8");
let html = read("index.html");
const replaceOnce = (from, to) => {
  if (!html.includes(from)) fail(`index.html no longer contains: ${from}`);
  html = html.replace(from, () => to); // function form: no special "$" handling
};

// ---- 2. Share link (computed only; never printed) ----
const shareUrl = staticrypt("--share", SITE_URL);
if (!shareUrl.startsWith(SITE_URL + "#staticrypt_pwd=")) fail("Could not create the share link.");

replaceOnce('<link rel="stylesheet" href="style.css">', `<style>\n${read("style.css")}\n</style>`);
replaceOnce('<script src="links.js"></script>', `<script>\n${read("links.js")}\n</script>`);
replaceOnce(
  '<script src="app.js"></script>',
  `<script>window.SHARE_URL = ${JSON.stringify(shareUrl)};</script>\n<script>\n${read("app.js")}\n</script>`
);

fs.rmSync("dist", { recursive: true, force: true });
fs.mkdirSync("build-tmp", { recursive: true });
fs.writeFileSync("build-tmp/index.html", html);

// ---- 3. Encrypt ----
staticrypt(
  "build-tmp/index.html",
  "-d", "dist",
  "--remember", "365",                      // "Remember me" lasts a year (handy for the home-screen app)
  "--template-title", "Mehrab",
  "--template-instructions", "This page is private. Scan the QR code you were given, or enter the password.",
  "--template-button", "Open",
  "--template-placeholder", "Password",
  "--template-color-primary", "#8c1d40",
  "--template-color-secondary", "#E8EBEE"
);
fs.rmSync("build-tmp", { recursive: true, force: true });

// ---- 4. Password page: noindex, home-screen app tags, matching style ----
const out = "dist/index.html";
let encrypted = read(out);
if (!encrypted.includes("<head>") || !encrypted.includes("</head>")) fail("Unexpected StatiCrypt output (no <head>).");

// Reuse index.html's <meta>/<link> tags for the app (manifest, icons, theme color...)
const appTags = read("index.html")
  .split("\n")
  .filter((line) => /<meta name="(robots|theme-color|apple-|mobile-web-app)|<link rel="(manifest|icon|apple-touch-icon)"/.test(line))
  .map((line) => line.trim())
  .join("\n");
if (!appTags.includes('rel="manifest"')) fail("index.html is missing the home-screen app tags.");

encrypted = encrypted
  .replace(/<meta name="viewport"[^>]*>/, "") // replaced below with one that handles the iPhone notch
  .replace(
    "<head>",
    `<head>\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n${appTags}`
  )
  .replace(
    "</head>",
    `<style>\n${read("password-page.css")}\n</style>\n` +
      // Offline support, and no automatic "Install app" banner for visitors
      // (you can still install it yourself from the browser menu)
      `<script>if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");\n` +
      `addEventListener("beforeinstallprompt", (e) => e.preventDefault());</script>\n</head>`
  );
fs.writeFileSync(out, encrypted);
fs.writeFileSync("dist/.nojekyll", "");

// ---- 5. Files the pages load: libraries, font, icons, app manifest, offline support ----
copyVendor("dist/vendor");
fs.cpSync("icons", "dist/icons", { recursive: true });
fs.copyFileSync("manifest.webmanifest", "dist/manifest.webmanifest");
fs.writeFileSync("dist/sw.js", read("sw.js").replace("__BUILD__", Date.now().toString(36)));

console.log("Built encrypted site in dist/");

function fail(msg) {
  console.error("BUILD FAILED: " + msg);
  process.exit(1);
}
