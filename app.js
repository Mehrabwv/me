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

// ---- 2. One button per link ----
const linksBox = document.getElementById("links");
for (const link of LINKS) {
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
  linksBox.appendChild(a);
}

// ---- 3. Share button -> QR code pop-up ----
const pageUrl = window.location.href.split("#")[0];
const modal = document.getElementById("qr-modal");
let qrMade = false;

document.getElementById("share-btn").addEventListener("click", () => {
  if (!qrMade) {
    new QRCode(document.getElementById("qr"), {
      text: pageUrl,
      width: 220,
      height: 220,
      correctLevel: QRCode.CorrectLevel.M,
    });
    document.getElementById("qr-url").textContent = pageUrl;
    qrMade = true;
    // The library draws on a <canvas>; use it for the "Save QR" button
    setTimeout(() => {
      const canvas = document.querySelector("#qr canvas");
      if (canvas) document.getElementById("download-btn").href = canvas.toDataURL("image/png");
    }, 50);
  }
  modal.hidden = false;
});

function closeModal() { modal.hidden = true; }
document.getElementById("qr-close").addEventListener("click", closeModal);
modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); }); // click outside
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

document.getElementById("copy-btn").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  try {
    await navigator.clipboard.writeText(pageUrl);
    btn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
  } catch {
    btn.textContent = "Copy failed";
  }
  setTimeout(() => (btn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy link'), 1500);
});
