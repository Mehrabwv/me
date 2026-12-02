// ============================================================
//  EDIT THIS FILE to change what your page shows.
//  You never need to touch index.html, style.css or app.js.
// ============================================================

const PROFILE = {
  name: "Mehrab",                       // Your name, "etched" on the chip at the top
  code: "EE ASU 2030",                  // Small marking under your name, like a chip's part number
  bio: "Electrical engineering student at ASU. I build things with ESP32s, PCBs and 3D printers.",
  photo: "",                            // e.g. "photo.jpg" (put the file in this repo). Leave "" for no photo.
};

// Each entry becomes one button on the page, in this order.
//   label : text on the button
//   url   : your profile link (use the normal https:// link;
//           phones open the app automatically if it's installed)
//   icon  : a Font Awesome icon name. Browse more at
//           https://fontawesome.com/search?ic=brands
//           Examples: "fa-brands fa-youtube", "fa-brands fa-tiktok",
//           "fa-brands fa-x-twitter", "fa-brands fa-discord",
//           "fa-solid fa-envelope", "fa-solid fa-file-pdf"
//   username : (optional) text shown under the label. If you leave it
//              out, it's taken from the end of the url automatically,
//              e.g. ".../in/jane-doe" shows "@jane-doe".
//              Set username: "" to show nothing.
//
// To remove a button, delete its { ... } block.
// To add one, copy a block and change the values.

const LINKS = [
  {
    label: "LinkedIn",
    url: "https://www.linkedin.com/in/mehrab-rahman-383713400/",
    username: "Mehrab Rahman",   // instead of the long ID at the end of the link
    icon: "fa-brands fa-linkedin",
  },
  {
    label: "Resume",
    url: "https://drive.google.com/file/d/1R7cC50CFJHyBki0lXM14AKaNRbyvTOO5/view",
    username: "View PDF",
    icon: "fa-solid fa-file-pdf",
  },
  {
    label: "GitHub",
    url: "https://github.com/mehrabwv",
    icon: "fa-brands fa-github",
  },
  {
    label: "Email",
    url: "mailto:mehrab.schools@gmail.com",
    icon: "fa-solid fa-envelope",
  },
  {
    label: "Instagram",
    url: "https://instagram.com/its_me.hrab",
    icon: "fa-brands fa-instagram",
  },
];
