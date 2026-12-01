// Builds the page from the PROFILE and LINKS in links.js.
// You normally don't need to edit this file.

// ---- 1. Profile: photo (or initials), name, bio ----
const avatar = document.getElementById("avatar");
if (PROFILE.photo) {
  const img = document.createElement("img");
  img.src = PROFILE.photo;
  img.alt = PROFILE.name;
  avatar.appendChild(img);
} else {
  // No photo: show initials, e.g. "Mehrab Smith" -> "MS"
  avatar.textContent = PROFILE.name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
document.getElementById("name").textContent = PROFILE.name;
document.getElementById("bio").textContent = PROFILE.bio;

// ---- 2. One row per link: [ big link button ][ small QR button ] ----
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
  a.innerHTML = `<i class="${link.icon}"></i><span></span>`;
  a.querySelector("span").textContent = link.label;

  // The small button: shows a QR code for this one link instead
  const qrBtn = document.createElement("button");
  qrBtn.className = "qr-btn";
  qrBtn.type = "button";
  qrBtn.title = `QR code for ${link.label}`;
  qrBtn.setAttribute("aria-label", qrBtn.title);
  qrBtn.innerHTML = '<i class="fa-solid fa-qrcode"></i>';
  qrBtn.addEventListener("click", () => showQR(link.url, `Scan for ${link.label}`, link.label));

  row.append(a, qrBtn);
  linksBox.appendChild(row);
}

// ---- 3. QR code pop-up (used by the Share button AND each link's QR button) ----
const pageUrl = window.location.href.split("#")[0];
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
  document.getElementById("qr-url").textContent = text;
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
