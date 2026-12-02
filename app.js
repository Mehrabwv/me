// Builds the page from the PROFILE and LINKS in links.js.
// You normally don't need to edit this file.

// Stop Chrome's automatic "Install app" banner from showing to visitors.
// The page can still be installed from the browser menu (⋮ → Add to Home screen).
addEventListener("beforeinstallprompt", (e) => e.preventDefault());

// ---- 1. Intro: optional photo, name, small subtitle; then the bio ----
document.getElementById("name").textContent = PROFILE.name;
const code = document.getElementById("code");
if (PROFILE.code) code.textContent = PROFILE.code;
else code.remove();
if (PROFILE.photo) {
  const img = document.getElementById("photo");
  img.src = PROFILE.photo;
  img.alt = PROFILE.name;
  img.hidden = false;
}
document.getElementById("bio").textContent = PROFILE.bio;

// Guess the username from a link when links.js doesn't give one:
//   "https://github.com/mehrabwv"          -> "@mehrabwv"
//   "https://www.linkedin.com/in/jane-doe/" -> "@jane-doe"
//   "mailto:me@example.com"                 -> "me@example.com"
function usernameFromUrl(url) {
  if (url.startsWith("mailto:")) return url.slice(7).split("?")[0];
  if (url.startsWith("tel:")) return url.slice(4);
  try {
    const parts = new URL(url).pathname.split("/").filter(Boolean); // drop empty bits
    const last = parts[parts.length - 1];
    if (!last) return "";
    return last.startsWith("@") ? last : "@" + last; // YouTube links already have "@"
  } catch {
    return ""; // not a valid URL: show no username
  }
}

// ---- 2. One row per link: [ link ][ small QR button ] ----
const linksBox = document.getElementById("links");
for (const link of LINKS) {
  const row = document.createElement("div");
  row.className = "row";

  // The main button: opens the profile
  const a = document.createElement("a");
  a.className = "link";
  a.href = link.url;
  // Websites open in a new tab; mailto:/tel: links open normally
  if (link.url.startsWith("http")) {
    a.target = "_blank";
    a.rel = "noopener";
  }
  a.innerHTML = `<i class="${link.icon}" aria-hidden="true"></i>
    <span class="text"><span class="label"></span><span class="username"></span></span>`;
  a.querySelector(".label").textContent = link.label;
  const username = link.username ?? usernameFromUrl(link.url);
  if (username) a.querySelector(".username").textContent = username;
  else a.querySelector(".username").remove();

  // The small button: shows a QR code for this one link instead
  const qrBtn = document.createElement("button");
  qrBtn.className = "qr-btn";
  qrBtn.type = "button";
  qrBtn.title = `QR code for ${link.label}`;
  qrBtn.setAttribute("aria-label", qrBtn.title);
  qrBtn.innerHTML = '<i class="fa-solid fa-qrcode" aria-hidden="true"></i>';
  qrBtn.addEventListener("click", () => showQR(link.url, `Scan for ${link.label}`, link.label));

  row.append(a, qrBtn);
  linksBox.appendChild(row);
}

// ---- 3. QR code pop-up (used by the Share button AND each link's QR button) ----
// On the live (password-protected) site, build.js sets window.SHARE_URL to a
// link that unlocks the page automatically, so the Share QR lets people in
// without typing the password. Locally it's just the normal address.
const pageUrl = window.SHARE_URL || window.location.href.split("#")[0];

// Inside the Android app (android/ folder) the page can also share by NFC tap,
// set full brightness and save QR images. In a normal browser `app` is undefined.
const app = window.AndroidApp;
if (app) app.setPageLink(pageUrl);

const modal = document.getElementById("qr-modal");
const sheet = modal.querySelector(".modal-box");

// While the sheet is open, swipes on it must not scroll the page behind it
// (on iPhones a leftover scroll would swallow the next tap)
modal.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });
let qr = null; // the QR drawer, created the first time it's needed

function showQR(text, title, name) {
  if (!qr) {
    qr = new QRCode(document.getElementById("qr"), {
      text: text,
      width: 248,
      height: 248,
      correctLevel: QRCode.CorrectLevel.M,
    });
  } else {
    qr.makeCode(text); // redraw the same box with new text
  }
  document.getElementById("qr-title").textContent = title;
  // Show the address without the long "#staticrypt_pwd=..." unlock code
  document.getElementById("qr-url").textContent = text.split("#")[0];
  currentText = text;

  // The library draws on a <canvas>; turn it into a PNG for "Save QR"
  const download = document.getElementById("download-btn");
  download.download = `${name.replace(/\W+/g, "-").toLowerCase()}-qr.png`;
  setTimeout(() => {
    const canvas = document.querySelector("#qr canvas");
    if (canvas) download.href = canvas.toDataURL("image/png");
  }, 50);

  // In the app with NFC on: say that tapping phones shares this same link
  document.getElementById("nfc-hint").hidden = !(app && app.nfcReady());

  openModal();
}

// In the app, "Save QR" saves to Photos (the app's web view can't download files)
document.getElementById("download-btn").addEventListener("click", (e) => {
  if (!app) return;
  e.preventDefault();
  const a = e.currentTarget;
  if (a.href) app.saveImage(a.href, a.download);
});

let currentText = pageUrl; // what "Copy link" copies

document.getElementById("share-btn").addEventListener("click", () =>
  showQR(pageUrl, "Scan to open this page", "my-links")
);

let closeTimer = null; // pending "slide away" after a swipe

// Keep the screen on while a QR code is showing, so it doesn't dim or lock
// while someone scans it. (Websites can't raise the brightness itself.)
let wakeLock = null;
async function keepScreenOn() {
  try {
    if ("wakeLock" in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => { wakeLock = null; });
    }
  } catch {
    wakeLock = null; // not allowed here (e.g. battery saver): the QR still works
  }
}
function letScreenSleep() {
  if (wakeLock) wakeLock.release().catch(() => {});
  wakeLock = null;
}
// The phone drops the wake lock when you switch apps; take it back on return
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && !modal.hidden && !modal.classList.contains("closing")) keepScreenOn();
});

function openModal() {
  keepScreenOn();
  clearTimeout(closeTimer); // a sheet opened right after a swipe must not be closed by it
  closeTimer = null;
  modal.classList.remove("closing");
  sheet.style.transform = "";
  sheet.style.transition = "";
  modal.hidden = false;
  document.documentElement.classList.add("sheet-open"); // page behind can't scroll
  if (app) app.qrShown(true, currentText); // app: full brightness, NFC shares this link
}

function closeModal() {
  letScreenSleep();
  clearTimeout(closeTimer);
  closeTimer = null;
  modal.hidden = true;
  modal.classList.remove("closing");
  sheet.style.transform = "";
  sheet.style.transition = "";
  document.documentElement.classList.remove("sheet-open");
  if (app) app.qrShown(false, ""); // app: normal brightness, NFC shares the page again
}

document.getElementById("qr-close").addEventListener("click", closeModal);
modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); }); // click outside
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

// Swipe the sheet down to close it (the bar at the top is the handle).
// Dragging it down 80px, or flicking it downwards, closes it; anything less springs back.
let dragStartY = null, dragY = 0;
let lastY = 0, lastTime = 0, speed = 0; // speed of the finger as it lifts, in px per ms

sheet.addEventListener("pointerdown", (e) => {
  if (e.target.closest("button, a")) return; // let the buttons work normally
  dragStartY = lastY = e.clientY;
  lastTime = performance.now();
  dragY = speed = 0;
  sheet.style.transition = "none";
  sheet.setPointerCapture(e.pointerId);
});

sheet.addEventListener("pointermove", (e) => {
  if (dragStartY === null) return;
  const now = performance.now();
  if (now > lastTime) speed = (e.clientY - lastY) / (now - lastTime);
  lastY = e.clientY;
  lastTime = now;
  dragY = Math.max(0, e.clientY - dragStartY); // only downwards
  sheet.style.transform = `translateY(${dragY}px)`;
});

function endDrag() {
  if (dragStartY === null) return;
  dragStartY = null;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  sheet.style.transition = reduceMotion ? "none" : "transform 180ms ease";
  if (dragY > 80 || (dragY > 20 && speed > 0.3)) {
    // Slide away, then close. "closing" lets taps through to the page straight away,
    // so the next tap works even while the sheet is still sliding out.
    modal.classList.add("closing");
    document.documentElement.classList.remove("sheet-open");
    sheet.style.transform = "translateY(100%)";
    closeTimer = setTimeout(closeModal, reduceMotion ? 0 : 180);
  } else {
    sheet.style.transform = ""; // spring back
  }
}
sheet.addEventListener("pointerup", endDrag);
sheet.addEventListener("pointercancel", endDrag);

document.getElementById("copy-btn").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  try {
    await navigator.clipboard.writeText(currentText);
    btn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
  } catch {
    // Copying is blocked here: show the full link and select it so it can be copied by hand
    const urlText = document.getElementById("qr-url");
    urlText.textContent = currentText;
    getSelection().selectAllChildren(urlText);
    btn.textContent = "Link selected";
  }
  setTimeout(() => (btn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy link'), 1500);
});
