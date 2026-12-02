// Builds the page from the PROFILE and LINKS in links.js.
// You normally don't need to edit this file.

// Stop Chrome's automatic "Install app" banner from showing to visitors.
// The page can still be installed from the browser menu (⋮ → Add to Home screen).
addEventListener("beforeinstallprompt", (e) => e.preventDefault());

// ---- 1. The chip: name, small code, optional photo; then the bio ----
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

// ---- 2. One row ("pin") per link: [ pad + link ][ small QR button ] ----
const linksBox = document.getElementById("links");
for (const [i, link] of LINKS.entries()) {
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
  // Gold pad with the pin number (1, 2, 3...), then icon, then text
  a.innerHTML = `<span class="pad" aria-hidden="true">${i + 1}</span>
    <i class="${link.icon}" aria-hidden="true"></i>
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
const modal = document.getElementById("qr-modal");
let qr = null; // the QR drawer, created the first time it's needed

function showQR(text, title, name) {
  if (!qr) {
    qr = new QRCode(document.getElementById("qr"), {
      text: text,
      width: 220,
      height: 220,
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

  modal.hidden = false;
}

let currentText = pageUrl; // what "Copy link" copies

document.getElementById("share-btn").addEventListener("click", () =>
  showQR(pageUrl, "Scan to open this page", "my-links")
);

function closeModal() { modal.hidden = true; }
document.getElementById("qr-close").addEventListener("click", closeModal);
modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); }); // click outside
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

document.getElementById("copy-btn").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  try {
    await navigator.clipboard.writeText(currentText);
    btn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
  } catch {
    btn.textContent = "Copy failed";
  }
  setTimeout(() => (btn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy link'), 1500);
});
