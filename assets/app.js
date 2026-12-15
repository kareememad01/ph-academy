/**
 * منصة ترياق (Teryaq) — brand-new platform UI (2026-12-10 rebuild).
 * Dark luxury identity derived from the PH logo: near-black, gold,
 * emerald/teal glow, silver accents. Arabic RTL, mobile-first PWA.
 *
 * FREE Spark mode: Firebase Auth + Firestore + Hosting only.
 * No Blaze, no Cloud Storage, no Cloud Functions, no payment.
 * Videos/files are DIRECT uploads from the admin panel to an invisible
 * free object bucket (Tigris) behind a free Cloudflare Worker that
 * verifies Firebase tokens + enrolment and mints presigned URLs.
 * Students only ever see the in-platform player/viewer.
 *
 * Admin authority = verified admin email in the Auth ID token,
 * enforced in firestore.rules (role field here is display-only).
 */
import { firebaseConfig, isFirebaseConfigured, googleDriveConfig } from "../firebase-config.js";
import { initDriveUpload } from "./drive-upload.js?v=1";

const SDK = "https://www.gstatic.com/firebasejs/10.12.5";
const ADMIN_EMAIL = "kareememad12007925@gmail.com";
const MEDIA_WORKER_URL = (firebaseConfig.mediaWorkerUrl || "").replace(/\/$/, "");
const PAGE = { courses: 100, contentPerCourse: 200, notifications: 50,
  adminStudents: 100, ownProgress: 1000, ownAttempts: 200 };

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
  (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let toastTimer = null;
function toast(msg) {
  const t = $("toast"); t.textContent = String(msg).replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F]+\s*/gu, ""); t.style.display = "block";
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.style.display = "none"; }, 4200);
}


/* ---------------- professional SVG icons (replaces emoji UI) ----------------
   Templates keep short emoji markers; iconify() swaps them for crisp inline
   SVG in the DOM (incl. dynamically injected modal/player/nav content via a
   batched MutationObserver). Toasts/options/placeholders strip emoji. */
const ICON_PATHS = {
  home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
  book:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  grad:'<path d="M12 4 2 9l10 5 10-5z"/><path d="M6 11.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5"/><path d="M22 9v5"/>',
  trophy:'<path d="M8 21h8M12 17v4"/><path d="M7 4h10v6a5 5 0 0 1-10 0z"/><path d="M7 6H4a2 2 0 0 0 2 4h1M17 6h3a2 2 0 0 1-2 4h-1"/>',
  medal:'<circle cx="12" cy="14" r="6"/><path d="M8.5 9 6 2h4l2 4 2-4h4l-2.5 7"/><path d="m12 11 1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2L8.8 13.3 11 13z"/>',
  bell:'<path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/>',
  bellOff:'<path d="M8.7 3A6 6 0 0 1 18 8c0 7 3 8 3 8H8"/><path d="M6.3 6.3C6.1 7.1 6 8 6 8c0 7-3 8-3 8h14"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/><path d="m3 3 18 18"/>',
  crown:'<path d="m3 8 4.5 4L12 5l4.5 7L21 8l-1.6 10H4.6z"/><path d="M5 21h14"/>',
  shield:'<path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10z"/><path d="m9 11.5 2 2 4-4.5"/>',
  lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  key:'<circle cx="8" cy="15" r="4.5"/><path d="m11.2 11.8 8.3-8.3M17 6l3 3M14 9l2.5 2.5"/>',
  card:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8.1 10a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.9.5 2.9.7a2 2 0 0 1 1.6 1.9z"/>',
  smartphone:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  camera:'<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  send:'<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
  share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  mail:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  clipboard:'<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h4"/>',
  message:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
  edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  chart:'<path d="M3 3v18h18"/><path d="m7 15 4-5 3 3 5-7"/>',
  folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  film:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 4v16M17 4v16M2 9h5M2 15h5M17 9h5M17 15h5"/>',
  play:'<circle cx="12" cy="12" r="9"/><path d="m10 8.5 6 3.5-6 3.5z"/>',
  package:'<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  trash:'<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 11v6M14 11v6"/>',
  download:'<path d="M12 3v12m0 0 4.5-4.5M12 15 7.5 10.5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  upload:'<path d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  id:'<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="11" r="2"/><path d="M5.5 17c.6-1.4 1.4-2 2.5-2s1.9.6 2.5 2M14 10h5M14 14h5"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
  logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  pill:'<path d="m10.5 3.5 10 10a4.95 4.95 0 0 1-7 7l-10-10a4.95 4.95 0 0 1 7-7z"/><path d="m7 10 7 7"/>',
  steth:'<path d="M5 3v6a5 5 0 0 0 10 0V3"/><path d="M5 3H3M15 3h2M10 14v2a5 5 0 0 0 5 5h1a4 4 0 0 0 4-4v-2"/><circle cx="20" cy="12" r="2.5"/>',
  flask:'<path d="M10 2v6L4.5 18a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 8V2"/><path d="M8.5 2h7M7.5 14h9"/>',
  bolt:'<path d="M13 2 4 14h6l-1 8 9-12h-6z"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check:'<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5.5"/>',
  alert:'<path d="M12 3 2 21h20z"/><path d="M12 10v5M12 18.5h.01"/>',
  ticket:'<path d="M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a3 3 0 0 0 0 6v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a3 3 0 0 0 0-6z"/><path d="M13 5v2M13 11v2M13 17v2"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  save:'<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  refresh:'<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',
  activity:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  bulb:'<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.4 1 2.3h6c0-.9.4-1.8 1-2.3A7 7 0 0 0 12 2z"/>',
  building:'<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/><path d="M16 9h3a1 1 0 0 1 1 1v11M2 21h20"/><path d="M8 7h2M8 11h2M8 15h2M12 7h.01M12 11h.01M12 15h.01"/>',
};
const EMOJI_ICON = {
  "🏠":"home","📚":"book","🎓":"grad","🏆":"trophy","🥇":"medal","🥈":"medal","🥉":"medal",
  "🔔":"bell","🔕":"bellOff","👑":"crown","🛡":"shield","🔒":"lock","🔐":"lock","🔑":"key",
  "💳":"card","📞":"phone","📱":"smartphone","📸":"camera","📩":"send","📧":"mail",
  "📋":"clipboard","💬":"message","👤":"user","📝":"edit","📊":"chart","📈":"chart",
  "📁":"folder","🗂":"folder","🎬":"film","▶":"play","📦":"package","🔍":"search",
  "🗑":"trash","📥":"download","📤":"upload","🖼":"image","👁":"eye","📅":"calendar",
  "🆔":"id","🌐":"globe","⚙":"settings","🚪":"logout","💊":"pill","🩺":"steth",
  "🧪":"flask","⚗":"flask","⚡":"bolt","⏳":"clock","⏱":"clock","✅":"check","✔":"check",
  "🎉":"check","⚠":"alert","🎟":"ticket","💾":"save","🔄":"refresh","💪":"activity",
  "💡":"bulb","🏛":"building",
};
const EMOJI_RE = new RegExp(
  "(" + Object.keys(EMOJI_ICON).sort((a,b)=>b.length-a.length)
    .map((e)=>e.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|") + ")\\uFE0F?", "g");
function iconSpan(name) {
  const s = document.createElement("span");
  s.className = "ui-icon"; s.setAttribute("aria-hidden", "true");
  s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false">${ICON_PATHS[name] || ICON_PATHS.book}</svg>`;
  return s;
}
function iconify(rootEl) {
  if (!rootEl || rootEl.nodeType !== 1) return;
  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => {
      if (!EMOJI_RE.test(n.nodeValue)) { EMOJI_RE.lastIndex = 0; return NodeFilter.FILTER_REJECT; }
      EMOJI_RE.lastIndex = 0;
      return n.parentElement?.closest("option,script,style,textarea,select,.ui-icon")
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    },
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const frag = document.createDocumentFragment();
    let last = 0, m;
    EMOJI_RE.lastIndex = 0;
    while ((m = EMOJI_RE.exec(node.nodeValue))) {
      if (m.index > last) frag.appendChild(document.createTextNode(node.nodeValue.slice(last, m.index)));
      frag.appendChild(iconSpan(EMOJI_ICON[m[1]]));
      last = m.index + m[0].length;
    }
    if (last < node.nodeValue.length) frag.appendChild(document.createTextNode(node.nodeValue.slice(last)));
    node.replaceWith(frag);
  }
}
let iconQueue = [], iconScheduled = false;
const iconObserver = new MutationObserver((records) => {
  for (const r of records) for (const n of r.addedNodes)
    if (n.nodeType === 1 && !n.classList?.contains("ui-icon")) iconQueue.push(n);
  if (!iconQueue.length || iconScheduled) return;
  iconScheduled = true;
  requestAnimationFrame(() => {
    const batch = iconQueue; iconQueue = []; iconScheduled = false;
    iconObserver.disconnect();
    batch.forEach(iconify);
    iconObserver.observe(document.body, { childList: true, subtree: true });
  });
});
iconObserver.observe(document.body, { childList: true, subtree: true });
iconify(document.body);

/* ---------------- professional UX: reveal, ripple, skeletons ----------------
   Pure presentation layer: never changes data, routes, or actions.
   Reveal hiding is added by JS only, and reduced-motion users (or browsers
   without IntersectionObserver) always see content immediately. */
const uxReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
let uxObserver = null;
function skeletonHTML(kind = "page") {
  if (kind === "player") return `<div class="ux-skel ux-skel-player" aria-hidden="true"></div>`;
  const cards = Array.from({ length: 6 }, () => `<div class="ux-skel ux-skel-card"></div>`).join("");
  const rows = Array.from({ length: 4 }, () => `<div class="ux-skel ux-skel-row"></div>`).join("");
  const head = kind === "home"
    ? `<div class="ux-skel ux-skel-hero"></div>`
    : `<div class="ux-skel ux-skel-title"></div><div class="ux-skel ux-skel-line" style="width:62%"></div>`;
  return `<div class="ux-skeleton" role="status" aria-label="جارٍ التحميل">${head}
    <div class="ux-skel-grid">${cards}</div><div style="margin-top:22px">${rows}</div></div>`;
}
function initUX(rootEl = document) {
  const instant = uxReducedMotion() || !("IntersectionObserver" in window) ||
    window.innerWidth < 760 ||
    (route.name === "courses" && !!catalogFilter.q);
  document.documentElement.classList.toggle("ux-instant", instant);
  const targets = rootEl.querySelectorAll(
    ".hero,.section,.card,.step,.row,.panel,.cat-strip,.cta-banner," +
    ".pro-faq details,.contact-panel,.stat,.notice,.qblock");
  if (!targets.length) return;
  if (instant) {
    targets.forEach((el) => el.classList.add("ux-reveal", "ux-in"));
    return;
  }
  if (!uxObserver) {
    uxObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.remove("ux-pending");
          entry.target.classList.add("ux-in");
          uxObserver.unobserve(entry.target);
        }
      }
    }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
  }
  targets.forEach((el, i) => {
    if (el.classList.contains("ux-in")) return;
    el.classList.add("ux-reveal", "ux-pending");
    // Stagger siblings in grids/strips; cap so late items never feel slow.
    const siblings = el.parentElement
      ? [...el.parentElement.children].filter((n) => n.classList?.contains("ux-reveal"))
      : [];
    const idx = Math.max(0, siblings.indexOf(el));
    el.style.setProperty("--ux-delay", `${Math.min(idx, 7) * 70}ms`);
    uxObserver.observe(el);
  });
  // Safety net: nothing may stay hidden if observation misses an element.
  setTimeout(() => rootEl.querySelectorAll?.(".ux-pending").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 1.15) {
      el.classList.remove("ux-pending"); el.classList.add("ux-in");
    }
  }), 1400);
}
document.addEventListener("pointerdown", (e) => {
  if (uxReducedMotion() || window.matchMedia?.("(pointer: coarse)").matches) return;
  const el = e.target.closest(".btn,nav.main button,.tabs button,.theme-opt,.car-btn");
  if (!el || el.disabled) return;
  const r = el.getBoundingClientRect();
  const size = Math.max(r.width, r.height) * 2.1;
  const ripple = document.createElement("span");
  ripple.className = "ux-ripple";
  ripple.style.width = ripple.style.height = `${size}px`;
  ripple.style.left = `${e.clientX - r.left}px`;
  ripple.style.top = `${e.clientY - r.top}px`;
  el.appendChild(ripple);
  setTimeout(() => ripple.remove(), 700);
}, { passive: true });

const tsMs = (v) => (v && typeof v.toMillis === "function" ? v.toMillis() : (v || 0));
const fmtDate = (v) => tsMs(v) ? new Date(tsMs(v)).toLocaleDateString("ar-EG") : "—";
const extractYoutubeId = (u) => {
  const s = String(u || "").trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  // watch (any param order) / embed / shorts / live / v / youtu.be /
  // music + m. subdomains / youtube-nocookie — all common paste shapes.
  const m = s.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?[^#\s]*?\bv=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
  return m ? m[1] : "";
};
const extractDriveId = (u) => {
  const s = String(u || "").trim();
  if (/^[A-Za-z0-9_-]{20,}$/.test(s)) return s; // bare file id pasted alone
  if (/drive\.google\.com\/drive\/folders\//i.test(s)) return ""; // folder != playable file
  const m = s.match(/\/(?:file\/)?d\/([A-Za-z0-9_-]+)/) || s.match(/[?&]id=([A-Za-z0-9_-]+)/);
  return m ? m[1] : "";
};
// Downscale an image chosen in a file input (max dimension, JPEG) so it
// fits safely inside a Firestore document as a data URL.
const readImageDataUrl = (inputId, maxDim = 900, quality = 0.8) => new Promise((resolve) => {
  const f = document.getElementById(inputId)?.files?.[0];
  if (!f) return resolve("");
  const img = new Image();
  img.onload = () => {
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    resolve(canvas.toDataURL("image/jpeg", quality));
  };
  img.onerror = () => resolve("");
  img.src = URL.createObjectURL(f);
});
/* Course/package cover from Google Drive: the Drive buttons fill a link
 * input; store a thumbnail URL (renders as <img>) instead of base64. */
const driveCoverImage = (inputId) => {
  const v = document.getElementById(inputId)?.value.trim() || "";
  if (!v) return "";
  const id = extractDriveId(v);
  if (id) return `https://drive.google.com/thumbnail?id=${id}&sz=w1200`;
  return /^https?:\/\//i.test(v) ? v : "";
};
const fmtSize = (n) => !n ? "" : n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
const fmtClock = (s) => { s = Math.max(0, Math.floor(s || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

/* ---------------- state ---------------- */
let fb = null;               // { app, auth, db, api }
let user = null;             // Firebase Auth user
let profile = null;          // users/{uid} doc
let isAdmin = false;
let isOwner = false; // the platform owner (kareememad12007925@gmail.com): supreme, untouchable
let isModerator = false; // role "moderator": manages course content + Q&A; no roles/settings
const canManageContent = () => isAdmin || isModerator;
let adminVerifySent = false;
let courses = [];            // published (+ all for admin)
let enrollments = new Map(); // courseId -> enrollment
let chapterEnrollments = new Set(); // "courseId::chapter"
let lectureEnrollments = new Set(); // lectureId
const CONTACT_PHONE = "01129847667";
const CONTACT_PHONE_INTL = "201129847667";
let paymentSettings = { instapay: CONTACT_PHONE, vodafone: CONTACT_PHONE };
let progress = new Map();    // lectureId -> progress doc
let attempts = [];           // own quiz attempts
let notifications = [];
let contentCache = new Map();// courseId -> {lectures, files, quizzes}
let route = { name: "home", param: "" };
let courseTab = "lectures";
let adminTab = "stats";
let catalogFilter = { q: "", mode: "all" };
let studentsPage = { rows: [], cursor: null, exhausted: false, search: "", loadedAt: 0 };
let platformCountsAt = 0;
let pendingProfile = null; // registration fields, consumed by ensureProfile (auth listener races the form)
let platformCounts = null;
let quizRun = null;          // {quiz, answers, timerId, endsAt}
let currentLecture = null;   // lecture in open player
let leaderboardRows = [];    // {uid, displayName, points, completed, bestAvg}
let myPoints = 0;
let homePackages = [];       // packages shown on the homepage as courses
let sessionSeq = 0;          // invalidates stale async work after logout/account switch
let authKnown = false;       // first onAuthStateChanged callback has fired
let sessionLoading = false;  // auth known, core data still loading (show shell/skeleton)
let coreReady = false;
let renderSeq = 0;           // only the newest render may write the page
let dashboardWarmKey = "";   // course-content warm-up already scheduled for this data

/* Minimal display-only profile cache: lets the dashboard greet the student
 * instantly on login while Firestore confirms the real profile in parallel.
 * Never trusted for authority (admin/disabled always come from Auth/Firestore),
 * keyed by uid, and cleared on logout. */
const profileCacheKey = (uid) => `teryaq-profile-v1:${uid}`;
function readCachedProfile(u) {
  try {
    const raw = localStorage.getItem(profileCacheKey(u.uid));
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p || p.id !== u.uid) return null;
    if (p.email && u.email && p.email !== u.email.toLowerCase()) return null;
    return { id: u.uid, name: p.name || "", email: (u.email || p.email || "").toLowerCase(),
      acuId: p.acuId || "", phone: p.phone || "", role: "student" };
  } catch { return null; }
}
function cacheProfile(p) {
  if (!p?.id) return;
  try {
    localStorage.setItem(profileCacheKey(p.id), JSON.stringify({
      id: p.id, name: p.name || "", email: (p.email || "").toLowerCase(),
      acuId: p.acuId || "", phone: p.phone || "",
    }));
  } catch {}
}
function clearCachedProfile(uid) {
  if (!uid) return;
  try { localStorage.removeItem(profileCacheKey(uid)); } catch {}
}

/* ---------------- crypto helpers ---------------- */
async function sha256Hex(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const normalizeCode = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const codeHashOf = (c) => sha256Hex(normalizeCode(c));
function randomActivationCode() {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  const chars = [...bytes].map((b) => alphabet[b % alphabet.length]);
  return "PH-" + [0, 5, 10, 15].map((i) => chars.slice(i, i + 5).join("")).join("-");
}

/* ---------------- firebase init ---------------- */
async function initFirebase() {
  const [appMod, authMod, fsMod] = await Promise.all([
    import(`${SDK}/firebase-app.js`),
    import(`${SDK}/firebase-auth.js`),
    import(`${SDK}/firebase-firestore.js`),
  ]);
  const app = appMod.initializeApp(firebaseConfig);
  if (firebaseConfig.appCheckSiteKey) {
    try {
      const ac = await import(`${SDK}/firebase-app-check.js`);
      ac.initializeAppCheck(app, {
        provider: new ac.ReCaptchaEnterpriseProvider(firebaseConfig.appCheckSiteKey),
        isTokenAutoRefreshEnabled: true,
      });
    } catch (e) { console.warn("[PH] App Check init failed", e); }
  }
  let db;
  try {
    db = fsMod.initializeFirestore(app, {
      localCache: fsMod.persistentLocalCache({ tabManager: fsMod.persistentMultipleTabManager() }),
    });
  } catch { db = fsMod.getFirestore(app); }
  fb = { app, auth: authMod.getAuth(app), db, api: { auth: authMod, fs: fsMod } };
  authMod.getRedirectResult(fb.auth).then((res) => {
    if (res?.user) toast("✅ تم تسجيل الدخول بجوجل — أهلاً بيك في منصة ترياق");
  }).catch((err) => toast(googleAuthErrorMessage(err)));

  authMod.onAuthStateChanged(fb.auth, async (u) => {
    authKnown = true;
    const seq = ++sessionSeq;
    const previousUid = user?.uid;
    if (previousUid && previousUid !== u?.uid) clearCachedProfile(previousUid);
    user = u;
    if (!u) {
      clearCachedProfile(previousUid);
      profile = null; isAdmin = false; isOwner = false; isModerator = false;
      enrollments = new Map(); chapterEnrollments = new Set();
      lectureEnrollments = new Set(); progress = new Map(); attempts = [];
      notifications = []; contentCache = new Map(); courses = [];
      homePackages = []; leaderboardRows = []; myPoints = 0;
      sessionLoading = false; coreReady = false; dashboardWarmKey = "";
      stopNotificationWatcher();
      render({ preserveScroll: true });
      return;
    }
    // Fast open: paint the shell immediately from Auth + cached profile,
    // then load everything else in parallel instead of one long chain
    // (token -> profile -> push/SW -> catalog -> own data -> notifications
    // -> packages -> leaderboard write) before the first render.
    sessionLoading = true; coreReady = false; dashboardWarmKey = "";
    isOwner = u.email === ADMIN_EMAIL && u.emailVerified === true;
    isAdmin = isOwner;
    isModerator = false;
    const pending = pendingProfile?.email === (u.email || "").toLowerCase()
      ? pendingProfile : null;
    profile = readCachedProfile(u) || {
      id: u.uid, name: pending?.name || u.displayName || "",
      email: (u.email || "").toLowerCase(),
      acuId: pending?.acuId || "", phone: pending?.phone || "",
      role: isOwner ? "admin" : "student",
    };
    if (u.email === ADMIN_EMAIL && !u.emailVerified) {
      toast("⚠️ حساب الأدمن يحتاج تأكيد الإيميل — أرسلنا رابط تأكيد، افتحه ثم سجّل خروج ودخول");
      if (!adminVerifySent) {
        adminVerifySent = true;
        authMod.sendEmailVerification(u).catch(() => {});
      }
    }
    render({ preserveScroll: true });

    // Push state can wait on the service worker; never block opening on it.
    refreshPushState().then(() => {
      if (seq === sessionSeq && !$("modal").classList.contains("open") &&
          ["home", "dashboard", "notifications"].includes(route.name))
        render({ preserveScroll: true });
    }).catch(() => {});

    // Custom-claim admin check in parallel. The verified owner email is
    // already admin above; a claim-only admin gets the full catalog as
    // soon as the token lands, without delaying everyone else's login.
    const tokenPromise = u.getIdTokenResult().then(async (token) => {
      if (seq !== sessionSeq || token.claims.admin !== true || isAdmin) return;
      isAdmin = true; isModerator = false;
      await loadCatalog().catch(() => {});
      if (seq === sessionSeq) render({ preserveScroll: true });
    }).catch(() => {});

    try {
      // Profile confirmation and core data race each other; the page
      // opens when the slower of the two finishes, not their sum.
      const [,] = await Promise.all([
        ensureProfile(u, seq),
        refreshAll({ fast: true, seq }),
      ]);
      if (seq !== sessionSeq) return;
      // Roles: the users doc role field (only the owner can set it — see
      // Firestore rules). Co-admins get full admin powers; moderators manage
      // course content/exams and Q&A, but never roles or platform settings.
      isOwner = u.email === ADMIN_EMAIL && u.emailVerified === true;
      if (isOwner || profile?.role === "admin") isAdmin = true;
      isModerator = !isAdmin && profile?.role === "moderator";
      // A disabled (deleted) account cannot use the platform, except the
      // owner email which can never be disabled this way.
      if (profile?.disabled && !isOwner) {
        toast("⛔ تم تعطيل حسابك من قبل الأدمن — تواصل مع إدارة المنصة");
        await authMod.signOut(fb.auth);
        return;
      }
      cacheProfile(profile);
      sessionLoading = false; coreReady = true;
      render({ preserveScroll: true });
      loadSecondaryData(seq).catch(() => {});
      // A co-admin/moderator catalog was fetched published-only while the
      // role was still being confirmed; top it up with drafts in background.
      if ((isAdmin && !isOwner) || isModerator) {
        contentCache = new Map();
        loadCatalog().then(() => {
          if (seq === sessionSeq) render({ preserveScroll: true });
        }).catch(() => {});
      }
      void tokenPromise;
    } catch (e) {
      if (seq !== sessionSeq) return;
      console.error(e);
      sessionLoading = false; coreReady = true;
      toast("⚠️ تعذر تحميل بياناتك — راجع الاتصال");
      render({ preserveScroll: true });
    }
  });
}

async function ensureProfile(u, seq = sessionSeq) {
  const { doc, getDoc, setDoc, serverTimestamp } = fb.api.fs;
  const ref = doc(fb.db, "users", u.uid);
  const snap = await getDoc(ref);
  if (seq !== sessionSeq) return; // logged out / switched account meanwhile
  const adminProfile = u.email === ADMIN_EMAIL && u.emailVerified === true;
  const email = (u.email || "").toLowerCase();
  const pending = pendingProfile && pendingProfile.email === email ? pendingProfile : null;
  if (!snap.exists()) {
    profile = { id: u.uid, name: pending?.name || u.displayName || "", email,
      acuId: pending?.acuId || "", phone: pending?.phone || "",
      role: adminProfile ? "admin" : "student" };
    await setDoc(ref, {
      name: profile.name, email, acuId: profile.acuId, phone: profile.phone,
      emailLower: email, nameLower: profile.name.toLowerCase(),
      acuIdLower: profile.acuId.toLowerCase(),
      role: profile.role, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
  } else {
    profile = { id: snap.id, ...snap.data() };
    // Backfill anything a racing/older signup left blank so the student is
    // findable in the admin list (name/search fields/createdAt) immediately.
    const fix = {};
    if (!profile.name && (pending?.name || u.displayName)) fix.name = pending?.name || u.displayName;
    if (!profile.acuId && pending?.acuId) fix.acuId = pending.acuId;
    if (!profile.phone && pending?.phone) fix.phone = pending.phone;
    if ((profile.email || "").toLowerCase() !== email) fix.email = email;
    if (!profile.emailLower) fix.emailLower = email;
    if (!profile.nameLower && (fix.name || profile.name)) fix.nameLower = (fix.name || profile.name).toLowerCase();
    if (profile.acuIdLower == null) fix.acuIdLower = (fix.acuId || profile.acuId || "").toLowerCase();
    if (!profile.createdAt) fix.createdAt = serverTimestamp();
    if (adminProfile && profile.role !== "admin") fix.role = "admin";
    if (Object.keys(fix).length) {
      Object.assign(profile, fix);
      // Backfill is housekeeping, not something login should wait on.
      setDoc(ref, { ...fix, updatedAt: serverTimestamp() }, { merge: true }).catch(() => {});
    }
  }
  if (seq === sessionSeq) cacheProfile(profile);
  if (pending) pendingProfile = null;
}

/* ---------------- bounded queries (scale guardrails) ---------------- */
async function queryDocs(name, constraints = []) {
  const { collection, getDocs, query } = fb.api.fs;
  const snap = await getDocs(query(collection(fb.db, name), ...constraints));
  return snap.docs.map((d) => ({ id: d.id, ...d.data(), _snap: d }));
}
async function rowsForUids(name, uids) {
  const { where, limit } = fb.api.fs;
  const out = [];
  const chunks=[];for(let i=0;i<uids.length;i+=30)chunks.push(uids.slice(i,i+30));const parts=await Promise.all(chunks.map((c)=>queryDocs(name,[where("uid","in",c),limit(1000)]).catch(()=>[])));return parts.flat();for(let i=0;i<0;i++){
    out.push(...await queryDocs(name,
      [where("uid", "in", uids.slice(i, i + 30)), limit(1000)]).catch(() => []));
  }
  return out;
}

async function loadCatalog() {
  if (!fb) return;
  const { where, orderBy, limit } = fb.api.fs;
  if (user && canManageContent()) {
    courses = await queryDocs("courses", [limit(PAGE.courses)]);
  } else if (user) {
    courses = await queryDocs("courses",
      [where("published", "==", true), limit(PAGE.courses)]);
  } else {
    courses = []; // rules: catalogue requires sign-in
  }
}

async function loadOwnData(uid) {
  const { where, limit } = fb.api.fs;
  const [enr, prog, att] = await Promise.all([
    queryDocs("enrollments", [where("uid", "==", uid), limit(PAGE.courses)]).catch(() => []),
    queryDocs("progress", [where("uid", "==", uid),
      limit(PAGE.ownProgress)]).catch(() => []),
    queryDocs("quizAttempts", [where("uid", "==", uid),
      limit(PAGE.ownAttempts)]).catch(() => []),
  ]);
  return { enr, prog, att };
}
function applyOwnData({ enr, prog, att }) {
  enrollments = new Map(enr.filter((e) => e.status === "active" && !e.lectureId && !e.chapter).map((e) => [e.courseId, e]));
  chapterEnrollments = new Set(enr.filter((e) => e.status === "active" && e.chapter)
    .map((e) => `${e.courseId}::${e.chapter}`));
  lectureEnrollments = new Set(enr.filter((e) => e.status === "active" && e.lectureId)
    .map((e) => e.lectureId));
  progress = new Map(prog.map((p) => [p.lectureId, p]));
  attempts = att;
}
/* Secondary data (notifications + leaderboard write) must never delay
 * opening the platform after login; it lands in the background and only
 * the nav badge / notifications page refresh when it arrives. */
async function loadSecondaryData(seq) {
  await Promise.all([
    loadNotifications().catch(() => { notifications = []; }),
    syncLeaderboard().catch(() => {}),
  ]);
  if (seq !== sessionSeq || !user) return;
  startNotificationWatcher();
  renderNav();
  if (route.name === "notifications" && !$("modal").classList.contains("open"))
    render({ preserveScroll: true });
}
async function refreshAll({ fast = false, seq = sessionSeq } = {}) {
  if (!fb || !user) return;
  const uid = user.uid;
  contentCache = new Map();
  dashboardWarmKey = "";
  // Catalog, own data, and packages are independent: fetch them together
  // instead of catalog-first-then-the-rest.
  const [, own, packages] = await Promise.all([
    loadCatalog().catch(() => {}),
    loadOwnData(uid),
    queryDocs("packages", []).catch(() => []),
  ]);
  if (seq !== sessionSeq || user?.uid !== uid) return;
  applyOwnData(own);
  homePackages = packages;
  if (fast) {
    // Login path: open now. The auth flow starts secondary data once the
    // profile/role is confirmed, so an admin never syncs as a student.
    return;
  }
  await loadSecondaryData(seq);
}

async function loadNotifications() {
  const { where, orderBy, limit } = fb.api.fs;
  const scopes = [null, ...enrollments.keys()];
  if (isAdmin) scopes.push(...courses.map((c) => c.id));
  const uniq = [...new Set(scopes)];
  const chunks = await Promise.all([
    ...uniq.map((courseId) =>
      queryDocs("notifications", [where("courseId", "==", courseId),
        limit(PAGE.notifications)]).catch(() => [])),
    // Personal notifications addressed to this student only.
    user ? queryDocs("notifications", [where("targetUid", "==", user.uid),
      limit(PAGE.notifications)]).catch(() => []) : [],
    // Admin sees personal notifications he sent (sentinel courseId keeps
    // them out of every student's general/course queries + rules check).
    isAdmin ? queryDocs("notifications", [where("courseId", "==", "__personal__"),
      limit(PAGE.notifications)]).catch(() => []) : [],
  ]);
  const seen = new Map();
  for (const n of chunks.flat()) seen.set(n.id, n);
  notifications = [...seen.values()]
    .sort((a, b) => tsMs(b.createdAt) - tsMs(a.createdAt))
    .slice(0, PAGE.notifications);
}

const contentWatchers = new Map(); function watchCourseContent(courseId) { if (!fb || !user || contentWatchers.has(courseId) || !fb.api.fs.onSnapshot) return; const { collection, query, where, limit, onSnapshot } = fb.api.fs; const unsubs = []; for (const name of ["lectures", "files", "quizzes"]) { const cons = canManageContent() ? [where("courseId", "==", courseId), limit(PAGE.contentPerCourse)] : [where("courseId", "==", courseId), where("published", "==", true), limit(PAGE.contentPerCourse)]; unsubs.push(onSnapshot(query(collection(fb.db, name), ...cons), (snap) => { const cur = contentCache.get(courseId); if (!cur) return; const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => tsMs(a.createdAt) - tsMs(b.createdAt)); const sig = (arr) => JSON.stringify((arr || []).map((x) => x.id + "|" + (x.title || "") + "|" + x.published)); const changed = sig(cur[name]) !== sig(rows); cur[name] = rows; cur._at = Date.now(); if (changed && route.name === "course" && route.param === courseId && !$("modal").classList.contains("open")) render({ preserveScroll: true }); }, () => {})); } contentWatchers.set(courseId, unsubs); } async function loadCourseContent(courseId, force = false) {
  const hit = contentCache.get(courseId);
  if (hit && !force) { if (Date.now() - (hit._at || 0) >= 5000 && !hit._refreshing) { hit._refreshing = true; loadCourseContent(courseId, true).catch(() => {}).finally(() => { hit._refreshing = false; }); } return hit; }
  const { where, orderBy, limit } = fb.api.fs;
  const part = (name) => queryDocs(name, canManageContent()
    ? [where("courseId", "==", courseId), limit(PAGE.contentPerCourse)]
    : [where("courseId", "==", courseId),
       where("published", "==", true), limit(PAGE.contentPerCourse)])
    .then((rows) => rows.sort((a,b)=>tsMs(a.createdAt)-tsMs(b.createdAt)))
    .catch(() => []);
  const [lectures, files, quizzes] = await Promise.all(
    [part("lectures"), part("files"), part("quizzes")]);
  const content = { lectures, files, quizzes, _at: Date.now() }; watchCourseContent(courseId);
  contentCache.set(courseId, content);
  return content;
}

const courseById = (id) => courses.find((c) => c.id === id);
const hasAccess = (course) => !!course &&
  (canManageContent() || enrollments.has(course.id) || course.accessType === "open");
// Per-lecture access: whole course, its chapter, or this lecture alone.
const hasLectureAccess = (lecture, course) => !!lecture && !!course &&
  (hasAccess(course)
    || (lecture.chapter && chapterEnrollments.has(`${course.id}::${lecture.chapter}`))
    || lectureEnrollments.has(lecture.id));
const chapterKey = (courseId, chapter) =>
  `${courseId}_chapter_${String(chapter || "").trim().replace(/\//g, "-")}`;
const lectureKey = (lectureId) => `lecture_${lectureId}`;

async function loadPaymentSettings() {
  if (!fb) return paymentSettings;
  const { doc, getDoc } = fb.api.fs;
  try {
    const snap = await getDoc(doc(fb.db, "settings", "payment"));
    if (snap.exists()) paymentSettings = { ...paymentSettings, ...snap.data() };
    if (!paymentSettings.instapay) paymentSettings.instapay = CONTACT_PHONE;
    if (!paymentSettings.vodafone) paymentSettings.vodafone = CONTACT_PHONE;
  } catch (e) { /* settings not set yet */ }
  return paymentSettings;
}

/* Payment subscription (InstaPay / Vodafone Cash): the student picks a
 * method, transfers to the admin's number, and submits the transfer
 * reference. The request stays "pending" in the platform until the admin
 * personally confirms the money arrived and approves it — nothing is
 * activated automatically. */
async function openPaySubscribe(kind, targetId, courseId) {
  const course = courseById(courseId);
  if (!course) return;
  const settings = await loadPaymentSettings();
  let title = course.title, amount = course.price || 0, label = "الكورس كاملاً";
  let lecture = null, chapter = "";
  if (kind === "package") {
    const { doc, getDoc } = fb.api.fs;
    const snap = await getDoc(doc(fb.db, "packages", targetId));
    if (!snap.exists()) { toast("⚠️ الباقة غير موجودة"); return; }
    const pkg = snap.data();
    title = pkg.title; amount = pkg.price || 0;
    label = `باقة من ${(pkg.lectureIds || []).length} محاضرة في كورس "${course.title}"`;
  } else if (kind === "lecture") {
    const content = await loadCourseContent(courseId);
    lecture = content.lectures.find((l) => l.id === targetId);
    if (!lecture) return;
    title = lecture.title; amount = lecture.price || 0; label = "هذه المحاضرة فقط";
  } else if (kind === "chapter") {
    chapter = targetId;
    const content = await loadCourseContent(courseId);
    const inChapter = content.lectures.filter((l) => l.chapter === chapter);
    amount = inChapter[0]?.chapterPrice || 0;
    title = `الفصل: ${chapter}`; label = `كل محاضرات فصل "${chapter}"`;
  }
  const methodNumber = (m) => m === "instapay" ? (settings.instapay || "") : (settings.vodafone || "");
  openModal(`
    <h2>💳 اشترك — ${esc(title)}</h2>
    <p style="color:var(--muted);margin:8px 0 18px;line-height:1.9">
      ${esc(label)} • السعر: <b style="color:var(--gold2)">${amount ? `${amount} جنيه` : "مجاني"}</b><br>
      حوّل المبلغ من InstaPay أو فودافون كاش، ثم سجّل بيانات التحويل هنا.
      طلبك يظهر للأدمن كـ"بانتظار المراجعة"، وهو يفعّله بنفسه بعد التأكد من وصول الفلوس.</p>
    <form id="pay-form">
      <div class="field"><label>طريقة الدفع</label>
        <select id="pay-method">
          <option value="instapay">InstaPay</option>
          <option value="vodafone_cash">فودافون كاش</option>
        </select></div>
      <div class="notice" id="pay-number-box" style="margin-bottom:14px"></div>
      <div class="field"><label>رقم التحويل / المرجع (من التطبيق بعد التحويل)</label>
        <input id="pay-ref" required placeholder="مثال: رقم العملية أو مرجع التحويل"></div>
      <div class="field"><label>رقم موبايلك اللي حوّلت منه</label>
        <input id="pay-sender" required placeholder="01xxxxxxxxx"></div>
      <div class="field"><label>ملاحظة (اختياري)</label>
        <input id="pay-note" placeholder="أي تفاصيل إضافية"></div>
      <div class="field"><label>📸 سكرين شوت من التحويل (صورة من تطبيق البنك/فودافون كاش — تُضغط تلقائياً قبل الرفع)</label>
        <input id="pay-proof" type="file" accept="image/*"></div>
      <button class="btn btn-gold" style="width:100%" type="submit">📩 إرسال طلب الدفع للمراجعة</button>
    </form>`);
  const renderNumber = () => {
    const m = $("pay-method").value;
    const num = methodNumber(m);
    $("pay-number-box").innerHTML = num
      ? `حوّل <b style="color:var(--gold2)">${amount} جنيه</b> على رقم الدفع التالي
         (${m === "instapay" ? "InstaPay" : "فودافون كاش"}) ثم سجّل مرجع التحويل بالأسفل.
         <div class="pay-number"><b dir="ltr">${esc(num)}</b>
           <button class="btn btn-emerald btn-sm" type="button" data-action="copy-payment-number" data-number="${esc(num)}">📋 نسخ الرقم</button></div>
         <div class="pay-methods"><span class="badge">📞 فودافون كاش</span><span class="badge teal">📱 InstaPay</span></div>`
      : `⚠️ الأدمن لم يضف رقم ${m === "instapay" ? "InstaPay" : "فودافون كاش"} بعد — تواصل معه أولاً.`;
  };
  $("pay-method").addEventListener("change", renderNumber);
  renderNumber();
  // Compress the transfer screenshot in the browser before it is stored:
  // max 1280px on the longest side, JPEG starting at quality 0.75, then
  // quality/size are reduced only as needed to stay under 400KB.
  const readProofImage = async () => {
    const f = $("pay-proof")?.files?.[0];
    if (!f) return "";
    const MAX_BYTES = 400 * 1024;
    const dataUrlBytes = (dataUrl) => {
      const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
      const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
      return Math.floor((base64.length * 3) / 4) - padding;
    };
    let bitmap = null;
    let objectUrl = "";
    try {
      if (window.createImageBitmap) {
        try {
          bitmap = await createImageBitmap(f, { imageOrientation: "from-image" });
        } catch (e) {
          bitmap = await createImageBitmap(f);
        }
      } else {
        objectUrl = URL.createObjectURL(f);
        bitmap = await new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = objectUrl;
        });
      }
      const sourceWidth = bitmap.width;
      const sourceHeight = bitmap.height;
      if (!sourceWidth || !sourceHeight) return "";
      let scale = Math.min(1, 1280 / Math.max(sourceWidth, sourceHeight));
      let smallest = "";
      // A few bounded passes guarantee a small upload even for noisy,
      // high-resolution screenshots, while normal screenshots keep the
      // full 1280px / JPEG 0.75 result from the first pass.
      for (let pass = 0; pass < 8; pass++) {
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(sourceWidth * scale));
        canvas.height = Math.max(1, Math.round(sourceHeight * scale));
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const qualities = pass === 0 ? [0.75, 0.68, 0.6, 0.52, 0.45] : [0.65, 0.55, 0.45];
        for (const quality of qualities) {
          const dataUrl = canvas.toDataURL("image/jpeg", quality);
          if (!smallest || dataUrlBytes(dataUrl) < dataUrlBytes(smallest)) smallest = dataUrl;
          if (dataUrlBytes(dataUrl) <= MAX_BYTES) return dataUrl;
        }
        scale *= 0.82;
      }
      return smallest;
    } catch (e) {
      return "";
    } finally {
      if (bitmap?.close) bitmap.close();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    }
  };
  $("pay-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const proofImage = await readProofImage();
      const proofBytes = proofImage
        ? Math.floor(((proofImage.length - proofImage.indexOf(",") - 1) * 3) / 4)
        : 0;
      if (proofBytes > 400 * 1024) {
        toast("⚠️ صورة التحويل كبيرة جداً — جرّب صورة أصغر أو أوضح"); return;
      }
      const { collection, addDoc, serverTimestamp } = fb.api.fs;
      await addDoc(collection(fb.db, "paymentRequests"), {
        uid: user.uid, studentName: profile?.name || "", studentEmail: user.email || "",
        kind, targetId, courseId, chapter: chapter || "",
        title, amount: Math.round(Number(amount) || 0), method: $("pay-method").value,
        reference: $("pay-ref").value.trim(),
        senderPhone: $("pay-sender").value.trim(),
        note: $("pay-note").value.trim(),
        proofImage,
        status: "pending", createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      });
      closeModal();
      toast("📩 تم إرسال طلب الدفع — الأدمن هيراجعه ويفعّل اشتراكك بعد التأكد من التحويل");
    } catch (err) { toast(`⚠️ ${err.message || "تعذر إرسال الطلب"}`); }
  });
}
/* Admin preview: the admin must be able to open/play ANYTHING he uploaded
 * without an activation code. Client hasAccess() already allows admin, but
 * Firestore rules + the media service + progress/quiz writes all require a
 * real active enrollment, so give the admin one automatically (idempotent).
 * This is what was missing in the "test" course: the admin was treated as
 * a non-enrolled visitor by the backend even though the UI showed him in. */
async function ensureAdminEnrollment(courseId) {
  if (!fb || !user || !isAdmin || !courseId) return;
  if (enrollments.has(courseId)) return;
  const { doc, getDoc, setDoc, serverTimestamp } = fb.api.fs;
  const ref = doc(fb.db, "enrollments", `${user.uid}_${courseId}`);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists() || snap.data().status !== "active") {
      await setDoc(ref, {
        uid: user.uid, courseId, status: "active", source: "admin_preview",
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      }, { merge: true });
    }
    enrollments.set(courseId, { uid: user.uid, courseId, status: "active", source: "admin_preview" });
  } catch (e) { console.warn("[PH] admin enrollment failed", e); }
}
/* ---------------- points & leaderboard ---------------- */
/* Points: 10 per completed lecture + best quiz percent per quiz.
 * Stored in leaderboard/{uid} so every student can read the ranking
 * without reading other students' private progress/attempt docs.
 * Display name is the first name only, for privacy. */
/* External exams (Google Forms link) record "done" in progress with
 * lectureId "quiz_<id>" + kind "external_exam" — that fits the existing
 * Firestore progress rules (own doc, enrolled course) with no rules
 * change, and must never count as a completed lecture / points. */
const isExternalExamProgress = (p) => !!p &&
  (p.kind === "external_exam" || String(p.lectureId || "").startsWith("quiz_"));
const completedLectures = (rows) =>
  rows.filter((p) => p.completed && !isExternalExamProgress(p)).length;
function calcPoints() {
  const completed = completedLectures([...progress.values()]);
  const best = new Map();
  for (const a of attempts) {
    best.set(a.quizId, Math.max(best.get(a.quizId) || 0, a.percent || 0));
  }
  const quizPoints = [...best.values()].reduce((s, v) => s + v, 0);
  return { points: Math.round(completed * 10 + quizPoints), completed, quizPoints };
}
async function syncLeaderboard() {
  if (!fb || !user) return;
  // The admin is NOT a student: he never appears in the leaderboard,
  // and previewing a lecture/quiz never earns him points. Remove any
  // leaderboard doc created for him before this rule existed.
  if (canManageContent()) {
    const { doc, deleteDoc } = fb.api.fs;
    await deleteDoc(doc(fb.db, "leaderboard", user.uid)).catch(() => {});
    return;
  }
  const { points, completed } = calcPoints();
  if (points === myPoints && leaderboardRows.length) return;
  myPoints = points;
  const { doc, setDoc, serverTimestamp } = fb.api.fs;
  const firstName = String(profile?.name || user.email || "طالب").trim().split(/\s+/)[0];
  await setDoc(doc(fb.db, "leaderboard", user.uid), {
    uid: user.uid, displayName: firstName, points, completed,
    updatedAt: serverTimestamp(),
  }, { merge: true }).catch(() => {});
}
async function loadLeaderboard() {
  if (!fb) return;
  const { orderBy, limit } = fb.api.fs;
  leaderboardRows = await queryDocs("leaderboard",
    [orderBy("points", "desc"), limit(50)]).catch(() => []);
  // Never show the admin in the ranking, even if an old doc remains.
  if (canManageContent()) leaderboardRows = leaderboardRows.filter((r) => r.uid !== user.uid);
}

/* ---------------- lecture Q&A (anonymous) ---------------- */
/* Privacy (Farag's rule): a student's name is NEVER shown. Questions show
 * as "St." only, and a question is visible to other students ONLY after
 * the admin answers it. The asker sees his own pending question as
 * "بانتظار رد الأدمن", and the admin sees everything. */
const ANON_LABEL = "St.";
async function loadLectureQuestions(lectureId) {
  const { where, limit } = fb.api.fs;
  // No orderBy: where+orderBy needs a composite index that may not exist,
  // which silently returned [] (questions never appeared). Sort locally.
  const rows = await queryDocs("lectureQuestions",
    [where("lectureId", "==", lectureId), limit(100)]).catch(() => []);
  return rows.sort((a, b) => tsMs(a.createdAt) - tsMs(b.createdAt));
}
function openLectureQuestions(lecture) {
  loadLectureQuestions(lecture.id).then(async (rows) => {
    const visible = rows.filter((q) =>
      q.status === "answered" || q.uid === user.uid || canManageContent());
    openModal(`
      <h2>💬 أسئلة ومناقشة — ${esc(lecture.title)}</h2>
      <p style="color:var(--muted);margin:8px 0 18px;line-height:1.9">
        اسأل عن أي نقطة في المحاضرة. اسمك <b>لا يظهر أبداً</b> — سؤالك يظهر باسم
        <b style="color:var(--gold2)">${ANON_LABEL}</b>، ولا يظهر لباقي الطلاب
        إلا بعد أن يرد عليه الأدمن.</p>
      ${visible.length ? `<div class="list">${visible.map((q) => `
        <div class="qblock">
          <h4>👤 ${ANON_LABEL} <span style="color:var(--muted);font-weight:400">• ${fmtDate(q.createdAt)}</span></h4>
          <p style="line-height:1.9">${esc(q.question)}</p>
          ${q.status === "answered" && q.answer
            ? `<p style="color:var(--teal);line-height:1.9;margin-top:10px">👑 <b>رد الأدمن:</b> ${esc(q.answer)}</p>`
            : `<p style="color:var(--gold2);margin-top:10px">⏳ بانتظار رد الأدمن</p>`}
        </div>`).join("")}</div>`
        : `<div class="empty"><span class="big">💬</span>لا توجد أسئلة بعد — كن أول من يسأل.</div>`}
      <form id="ask-form" style="margin-top:18px">
        <div class="field"><label>سؤالك (سيظهر باسم ${ANON_LABEL} فقط)</label>
          <textarea id="ask-text" rows="3" required placeholder="اكتب سؤالك عن المحاضرة..."></textarea></div>
        <button class="btn btn-gold" style="width:100%" type="submit">📩 إرسال السؤال بسرية</button>
      </form>`);
    $("ask-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const text = $("ask-text").value.trim();
      if (!text) return;
      try {
        const { collection, addDoc, serverTimestamp } = fb.api.fs;
        await addDoc(collection(fb.db, "lectureQuestions"), {
          lectureId: lecture.id, courseId: lecture.courseId, uid: user.uid,
          question: text, answer: "", status: "pending",
          createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        });
        closeModal();
        toast("📩 تم إرسال سؤالك بسرية — سيظهر بعد رد الأدمن");
      } catch (err) { toast(`⚠️ ${err.message || "تعذر إرسال السؤال"}`); }
    });
  });
}

/* ---------------- admin: student exams, manual re-grade, follow-up --- */
// Effective correctness of one answer: an admin override wins over the
// auto-graded result (used when the admin fixes a question for a student).
function effectiveCorrect(attempt, correct, i) {
  const ov = attempt.overrides || {};
  return ov[String(i)] !== undefined ? !!ov[String(i)] : !!correct[i];
}

// Recompute a student's leaderboard points from scratch (10 per completed
// lecture + best percent per quiz) — used after a manual re-grade.
async function recomputeLeaderboardFor(uid) {
  const { doc, getDoc, setDoc, serverTimestamp } = fb.api.fs;
  const [prog, att] = await Promise.all([
    rowsForUids("progress", [uid]), rowsForUids("quizAttempts", [uid]),
  ]);
  const completed = completedLectures(prog);
  const best = new Map();
  for (const a of att) best.set(a.quizId, Math.max(best.get(a.quizId) || 0, a.percent || 0));
  const points = completed * 10 + [...best.values()].reduce((s, v) => s + v, 0);
  let displayName = "طالب";
  try {
    const uSnap = await getDoc(doc(fb.db, "users", uid));
    if (uSnap.exists()) displayName = String(uSnap.data().name || uSnap.data().email || "طالب").trim().split(/\s+/)[0];
  } catch {}
  await setDoc(doc(fb.db, "leaderboard", uid), {
    uid, displayName, points, completed, updatedAt: serverTimestamp(),
  }, { merge: true }).catch(() => {});
}

function openStudentExams(uid, name) {
  const s = studentsPage.rows.find((r) => r.id === uid);
  const att = [...(s?.attempts || [])].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  openModal(`
    <h2>📝 امتحانات ${esc(name || "")}</h2>
    <p style="color:var(--muted);margin:8px 0 18px;line-height:1.9">كل محاولاته بدرجاتها. اضغط "عرض الإجابات" لتشوف إجابة كل سؤال وتعدّل التصحيح بنفسك.</p>
    ${att.length ? `<div class="list">${att.map((a) => `<div class="row"><div class="ic">⚡</div>
      <div class="meta"><b>${esc(a.quizTitle || "كويز")}</b>
        <span>${fmtDate(a.createdAt)} • ${a.score}/${a.total} (${a.percent}%)${a.manualGrade ? " • ✏️ تصحيح يدوي" : ""}${a.autoSubmitted ? " • ⏱️ تسليم تلقائي" : ""}</span></div>
      <button class="btn btn-gold btn-sm" data-action="review-attempt" data-id="${a.id}">عرض الإجابات</button></div>`).join("")}</div>`
    : `<div class="empty">لم يحل أي امتحان بعد.</div>`}
    <button class="btn btn-ghost" data-action="close-modal" style="width:100%;margin-top:14px">إغلاق</button>`, true);
}

async function openAttemptReview(attemptId) {
  if (!canManageContent()) { toast("⛔ مراجعة الإجابات للأدمن أو المشرف فقط"); return; }
  const { doc, getDoc } = fb.api.fs;
  const snap = await getDoc(doc(fb.db, "quizAttempts", attemptId));
  if (!snap.exists()) { toast("⚠️ المحاولة غير موجودة"); return; }
  const a = { id: snap.id, ...snap.data() };
  let questions = a.qSnapshot || null;
  let quiz = null;
  if (!questions) {
    const qSnap = await getDoc(doc(fb.db, "quizzes", a.quizId)).catch(() => null);
    if (qSnap?.exists()) {
      quiz = { id: qSnap.id, ...qSnap.data() };
      questions = (quiz.questions || []).map((q, i) => ({ q: q.q, options: q.options || [], correct: (quiz.correctAnswers || [])[i] ?? -1 }));
    }
  }
  if (!questions) { toast("⚠️ لا توجد أسئلة محفوظة لهذه المحاولة"); return; }
  let correct = a.correct || null;
  if (!correct && quiz) {
    correct = [];
    for (let i = 0; i < (a.answers || []).length; i++) {
      const hash = await sha256Hex(`${quiz.answerSalt}:${quiz.id}:${i}:${a.answers[i]}`);
      correct.push(hash === (quiz.answerHashes || [])[i]);
    }
  }
  if (!correct) correct = questions.map(() => false);
  const answers = a.answers || [];
  openModal(`
    <h2>📝 ${esc(a.quizTitle || "كويز")}</h2>
    <p style="color:var(--muted);margin:8px 0 4px;line-height:1.9">${fmtDate(a.createdAt)} • النتيجة: <b style="color:var(--gold2)">${a.score}/${a.total} (${a.percent}%)</b>${a.manualGrade ? " • ✏️ فيها تصحيح يدوي" : ""}</p>
    <p style="color:var(--muted);margin:0 0 18px;line-height:1.9">دوس على زرار "محسوب صح/غلط" تحت أي سؤال لتعديل تصحيحه بنفسك — الدرجة والترتيب بيتحدثوا فوراً.</p>
    ${questions.map((q, i) => {
      const eff = effectiveCorrect(a, correct, i);
      const sel = answers[i];
      return `<div class="qblock">
        <h4>${i + 1}. ${esc(q.q)}</h4>
        ${(q.options || []).map((opt, j) => {
          let cls = "";
          if (sel === j) cls = eff ? "right" : "wrong";
          else if (j === q.correct) cls = "right";
          return `<div class="opt ${cls}"><span>${"أبجد"[j] || j + 1}.</span><span>${esc(opt)}</span>
            ${sel === j ? `<span>${eff ? "✅ إجابته — صح" : "❌ إجابته — غلط"}</span>` : j === q.correct ? `<span>✅ الإجابة الصحيحة</span>` : ""}</div>`;
        }).join("")}
        <div style="margin-top:10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <span style="color:var(--muted)">تصحيحك لهذا السؤال:</span>
          <button class="btn ${eff ? "btn-emerald" : "btn-ghost"} btn-sm" data-action="toggle-answer" data-id="${a.id}" data-q="${i}" data-cur="${eff ? 1 : 0}">${eff ? "✅ محسوب صح" : "❌ محسوب غلط"}</button>
          <span style="color:var(--muted);font-size:.85rem">دوس عليه لعكس التصحيح</span>
        </div>
      </div>`;
    }).join("")}
    <button class="btn btn-gold" data-action="close-modal" style="width:100%">إغلاق</button>`, true);
}

async function toggleAttemptAnswer(attemptId, qIndex, cur) {
  if (!canManageContent()) { toast("⛔ تعديل التصحيح للأدمن أو المشرف فقط"); return; }
  const { doc, getDoc, updateDoc, serverTimestamp } = fb.api.fs;
  const snap = await getDoc(doc(fb.db, "quizAttempts", attemptId));
  if (!snap.exists()) return;
  const a = { id: snap.id, ...snap.data() };
  let correct = a.correct || null;
  if (!correct) {
    const qSnap = await getDoc(doc(fb.db, "quizzes", a.quizId)).catch(() => null);
    if (!qSnap?.exists()) { toast("⚠️ تعذر إعادة التصحيح — الكويز غير موجود"); return; }
    const quiz = { id: qSnap.id, ...qSnap.data() };
    correct = [];
    for (let i = 0; i < (a.answers || []).length; i++) {
      const hash = await sha256Hex(`${quiz.answerSalt}:${quiz.id}:${i}:${a.answers[i]}`);
      correct.push(hash === (quiz.answerHashes || [])[i]);
    }
  }
  const overrides = { ...(a.overrides || {}) };
  overrides[String(qIndex)] = !cur;
  let score = 0;
  for (let i = 0; i < (a.answers || []).length; i++) {
    if (overrides[String(i)] !== undefined ? overrides[String(i)] : correct[i]) score++;
  }
  const total = a.answers.length;
  const percent = total ? Math.round((score / total) * 100) : 0;
  await updateDoc(doc(fb.db, "quizAttempts", attemptId), {
    overrides, score, percent, manualGrade: true, updatedAt: serverTimestamp(),
  });
  await recomputeLeaderboardFor(a.uid);
  toast(`✏️ تم تعديل التصحيح — النتيجة الجديدة ${score}/${total} (${percent}%)`);
  await openAttemptReview(attemptId);
}

async function openStudentProgress(uid, name) {
  const s = studentsPage.rows.find((r) => r.id === uid);
  const [prog, views] = await Promise.all([
    rowsForUids("progress", [uid]), rowsForUids("fileViews", [uid]),
  ]);
  const enrolledIds = (s?.enrolled || []).map((e) => e.courseId);
  const blocks = [];
  for (const cid of enrolledIds) {
    const c = courseById(cid);
    const content = await loadCourseContent(cid).catch(() => ({ lectures: [], files: [], quizzes: [] }));
    const pMap = new Map(prog.filter((p) => p.courseId === cid).map((p) => [p.lectureId, p]));
    blocks.push(`<h3 style="margin:18px 0 10px">📚 ${esc(c?.title || cid)}</h3>
      <div class="list">${(content.lectures || []).map((l) => {
        const p = pMap.get(l.id);
        return `<div class="row"><div class="ic">${p?.completed ? "✅" : p ? "▶️" : "⏳"}</div>
          <div class="meta"><b>${esc(l.title)}</b>
            <span>${p?.completed ? "مكتملة ✅" : p ? `شاف ${p.percent || 0}% — وقف عند ${fmtClock(p.positionSeconds || 0)}` : "لم يبدأها بعد"}</span></div></div>`;
      }).join("") || `<div class="empty">لا توجد محاضرات.</div>`}</div>`);
  }
  openModal(`
    <h2>📊 متابعة ${esc(name || "")}</h2>
    <p style="color:var(--muted);margin:8px 0 18px;line-height:1.9">
      📚 كورسات مفعّلة: <b style="color:var(--gold2)">${enrolledIds.length}</b> •
      🎬 محاضرات مكتملة: <b style="color:var(--gold2)">${completedLectures(prog)}</b> •
      ⚡ محاولات كويز: <b style="color:var(--gold2)">${(s?.attempts || []).length}</b> •
      📁 ملفات فتحها: <b style="color:var(--gold2)">${views.length}</b></p>
    ${blocks.join("") || `<div class="empty">لا توجد كورسات مفعّلة بعد.</div>`}
    <h3 style="margin:18px 0 10px">📁 الملفات اللي فتحها</h3>
    <div class="list">${views.sort((a, b) => (b.openedAt?.seconds || 0) - (a.openedAt?.seconds || 0)).slice(0, 20).map((v) =>
      `<div class="row"><div class="ic">📁</div><div class="meta"><b>${esc(v.title || v.fileId)}</b><span>${fmtDate(v.openedAt)}</span></div></div>`).join("") || `<div class="empty">لم يفتح أي ملف بعد.</div>`}</div>
    <h3 style="margin:18px 0 10px">⚡ الكويزات</h3>
    <div class="list">${[...(s?.attempts || [])].map((a) =>
      `<div class="row"><div class="ic">⚡</div><div class="meta"><b>${esc(a.quizTitle || "كويز")}</b><span>${fmtDate(a.createdAt)} • ${a.score}/${a.total} (${a.percent}%)</span></div></div>`).join("") || `<div class="empty">لم يحل أي كويز بعد.</div>`}</div>
    <button class="btn btn-gold" data-action="close-modal" style="width:100%;margin-top:14px">إغلاق</button>`, true);
}

/* Add / change / clear the external-exam link on an existing quiz.
 * Clearing the link on a link-only quiz leaves it with no questions —
 * the admin is warned and can delete it instead. */
async function openEditQuizExternal(quizId) {
  if (!canManageContent()) { toast("⛔ تعديل الامتحانات للأدمن أو المشرف فقط"); return; }
  const { doc, getDoc, updateDoc, serverTimestamp } = fb.api.fs;
  const snap = await getDoc(doc(fb.db, "quizzes", quizId));
  if (!snap.exists()) { toast("⚠️ الكويز غير موجود"); return; }
  const quiz = { id: snap.id, ...snap.data() };
  const hasQuestions = (quiz.questions || []).length > 0;
  openModal(`
    <h2>🔗 رابط امتحان خارجي — ${esc(quiz.title)}</h2>
    <p style="color:var(--muted);margin:8px 0 18px;line-height:1.9">
      الصق رابط Google Forms أو أي امتحان خارجي. ${hasQuestions
        ? "الكويز ده له أسئلة داخل المنصة، والرابط هيظهر كزرار إضافي جنب «ابدأ الكويز»."
        : "ده امتحان برابط فقط من غير أسئلة داخلية."}
      سيب الحقل فاضي واحفظ عشان تشيل الرابط.</p>
    <form id="edit-quiz-external-form">
      <div class="field"><label>رابط الامتحان الخارجي</label>
        <input id="eqe-url" type="url" dir="ltr" style="text-align:left"
          value="${esc(quiz.externalUrl || "")}"
          placeholder="https://docs.google.com/forms/d/e/.../viewform"></div>
      <button class="btn btn-gold" type="submit" style="width:100%">💾 حفظ الرابط</button>
    </form>`);
  $("edit-quiz-external-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const raw = $("eqe-url").value.trim();
    try {
      if (!raw) {
        if (!hasQuestions && !confirm("الكويز ده من غير أسئلة داخلية — شيل الرابط هيخليه فاضي. متأكد؟")) return;
        await updateDoc(doc(fb.db, "quizzes", quiz.id), {
          externalUrl: "", externalProvider: "", embedUrl: "",
          type: hasQuestions ? "internal" : "external",
          updatedAt: serverTimestamp() });
        toast("✅ تم حذف رابط الامتحان الخارجي");
      } else {
        const info = normalizeExternalExamUrl(raw);
        if (!info) { toast("⚠️ الرابط غير صالح — الصق رابط https صحيح"); return; }
        await updateDoc(doc(fb.db, "quizzes", quiz.id), {
          externalUrl: info.url, externalProvider: info.provider,
          embedUrl: info.embedUrl,
          type: hasQuestions ? "internal" : "external",
          updatedAt: serverTimestamp() });
        toast(info.embedUrl
          ? "✅ تم حفظ الرابط — هيظهر جوه المنصة"
          : "✅ تم حفظ الرابط — هيفتح في تاب جديد");
      }
      contentCache.delete(quiz.courseId);
      closeModal();
      await refreshAll(); render();
    } catch (err) { toast(`⚠️ ${err.message || "تعذر حفظ الرابط"}`); }
  });
}
async function openEditQuizAnswers(quizId) {
  if (!canManageContent()) { toast("⛔ تعديل الامتحانات للأدمن أو المشرف فقط"); return; }
  const { doc, getDoc } = fb.api.fs;
  const snap = await getDoc(doc(fb.db, "quizzes", quizId));
  if (!snap.exists()) { toast("⚠️ الكويز غير موجود"); return; }
  const quiz = { id: snap.id, ...snap.data() };
  openModal(`
    <h2>✏️ تعديل الإجابات الصحيحة — ${esc(quiz.title)}</h2>
    <p style="color:var(--muted);margin:8px 0 18px;line-height:1.9">غيّر الإجابة الصحيحة لأي سؤال واحفظ — بعد الحفظ اضغط "إعادة تصحيح كل المحاولات" فيعيد تصحيح كل الطلاب اللي حلوا الكويز ده بالإجابات الجديدة.</p>
    <form id="edit-quiz-answers-form" data-id="${quiz.id}">
      ${(quiz.questions || []).map((q, i) => `<div class="qblock">
        <h4>${i + 1}. ${esc(q.q)}</h4>
        <div class="field"><label>الإجابة الصحيحة</label>
          <select class="eqa-correct" data-i="${i}">${(q.options || []).map((opt, j) =>
            `<option value="${j}" ${((quiz.correctAnswers || [])[i] ?? q.correct) === j ? "selected" : ""}>${esc(opt)}</option>`).join("")}</select></div>
      </div>`).join("")}
      <button class="btn btn-gold" type="submit" style="width:100%">💾 حفظ الإجابات الجديدة</button>
    </form>
    <button class="btn btn-emerald" data-action="regrade-quiz" data-id="${quiz.id}" style="width:100%;margin-top:10px">🔄 إعادة تصحيح كل محاولات هذا الكويز</button>
    <button class="btn btn-ghost" data-action="close-modal" style="width:100%;margin-top:10px">إغلاق</button>`, true);
  document.getElementById("edit-quiz-answers-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const correctAnswers = [...document.querySelectorAll(".eqa-correct")].map((s) => Number(s.value));
    const { doc, updateDoc, setDoc, serverTimestamp } = fb.api.fs;
    const answerHashes = [];
    for (let i = 0; i < correctAnswers.length; i++) {
      answerHashes.push(await sha256Hex(`${quiz.answerSalt}:${quiz.id}:${i}:${correctAnswers[i]}`));
    }
    await updateDoc(doc(fb.db, "quizzes", quiz.id), { correctAnswers, answerHashes, updatedAt: serverTimestamp() });
    await setDoc(doc(fb.db, "quizAnswerKeys", quiz.id),
      { correctAnswers, updatedAt: serverTimestamp() }, { merge: true });
    toast("✅ تم حفظ الإجابات الجديدة — اضغط إعادة تصحيح لتطبيقها على كل المحاولات");
  });
}

async function regradeQuiz(quizId) {
  if (!canManageContent()) { toast("⛔ إعادة التصحيح للأدمن أو المشرف فقط"); return; }
  const { doc, getDoc, updateDoc, serverTimestamp, where } = fb.api.fs;
  const qSnap = await getDoc(doc(fb.db, "quizzes", quizId));
  if (!qSnap.exists()) { toast("⚠️ الكويز غير موجود"); return; }
  const quiz = { id: qSnap.id, ...qSnap.data() };
  const att = await queryDocs("quizAttempts", [where("quizId", "==", quizId)]);
  if (!att.length) { toast("لا توجد محاولات لهذا الكويز بعد"); return; }
  const uids = new Set();
  for (const a of att) {
    const correct = [];
    let score = 0;
    for (let i = 0; i < (a.answers || []).length; i++) {
      const hash = await sha256Hex(`${quiz.answerSalt}:${quiz.id}:${i}:${a.answers[i]}`);
      const ok = hash === (quiz.answerHashes || [])[i];
      correct.push(ok);
      if (ok) score++;
    }
    const total = a.answers.length;
    const percent = total ? Math.round((score / total) * 100) : 0;
    await updateDoc(doc(fb.db, "quizAttempts", a.id), {
      score, percent, correct, overrides: {}, manualGrade: false, updatedAt: serverTimestamp(),
    });
    uids.add(a.uid);
  }
  for (const uid of uids) await recomputeLeaderboardFor(uid);
  toast(`🔄 تمت إعادة تصحيح ${att.length} محاولة لـ ${uids.size} طالب — والترتيب اتحدث`);
}

async function adminEnrollStudent(studentUid, courseId) {
  if (!isAdmin) { toast("⛔ تفعيل الكورسات للطلاب للأدمن فقط"); return; }
  const { doc, setDoc, serverTimestamp } = fb.api.fs;
  await setDoc(doc(fb.db, "enrollments", `${studentUid}_${courseId}`), {
    uid: studentUid, courseId, status: "active", source: "admin_granted",
    grantedBy: user.uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  }, { merge: true });
  await audit("enrollment_granted", { studentUid, courseId });
}
function courseProgressPct(courseId, lectures) {
  if (!lectures?.length) return 0;
  const done = lectures.filter((l) => progress.get(l.id)?.completed).length;
  return Math.round((done / lectures.length) * 100);
}

/* ---------------- modal / routing ---------------- */
function openModal(html, wide = false) {
  const box = $("modal-box");
  box.className = "modal-box" + (wide ? " wide" : "");
  box.innerHTML = `<button class="x" data-action="close-modal" aria-label="إغلاق"><svg class="ui-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>` + html;
  $("modal").classList.add("open");
  initUX(box);
}
function closeModal() {
  // Closing during a quiz = auto-submit (no escaping the exam by closing it).
  if (quizRun && !quizRun.submitted) { submitQuiz(true); return; }
  if (quizRun?.submitted) { quizRun = null; }
  flushCurrentProgress();
  $("modal").classList.remove("open");
  $("modal-box").innerHTML = "";
  currentLecture = null;
}
$("modal").addEventListener("click", (e) => { if (e.target === $("modal")) closeModal(); });

/* ---------------- share the platform ---------------- */
function platformShareData() {
  const url = "https://teryaqedu.pages.dev/";
  return {
    title: "منصة ترياق | Teryaq",
    text: "منصة ترياق — المنصة التعليمية الشاملة لكلية الصيدلة: محاضرات وملفات وكويزات وتقدم محفوظ على كل أجهزتك.",
    url,
  };
}
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}
function openShareFallback() {
  const { title, text, url } = platformShareData();
  const wa = `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`;
  const tg = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  const fb = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
  const brandIcon = (path) =>
    `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="${path}"/></svg>`;
  openModal(`
    <div class="share-sheet">
      <img class="share-logo" src="./assets/teryaq-logo-320.jpg" width="96" height="96" decoding="async" alt="منصة ترياق">
      <h2>مشاركة المنصة</h2>
      <p>ابعت لينك ${esc(title)} لزمايلك وخليهم يستفيدوا من المحاضرات والكويزات.</p>
      <div class="share-grid">
        <a class="share-option wa" href="${wa}" target="_blank" rel="noopener">
          <span class="share-ic">${brandIcon("M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z")}</span>
          واتساب</a>
        <a class="share-option tg" href="${tg}" target="_blank" rel="noopener">
          <span class="share-ic">${brandIcon("M21.9 4.4 19 19.1c-.2 1-.8 1.2-1.6.8l-4.5-3.3-2.2 2.1c-.2.2-.4.4-.9.4l.3-4.6L18.5 7c.4-.3-.1-.5-.6-.2L7.6 13.3 3.2 11.9c-1-.3-1-1 .2-1.4l17.3-6.7c.8-.3 1.5.2 1.2.6Z")}</span>
          تيليجرام</a>
        <a class="share-option fb" href="${fb}" target="_blank" rel="noopener">
          <span class="share-ic">${brandIcon("M14 8h2.5V4.5H14A4.5 4.5 0 0 0 9.5 9v2H7v3.5h2.5V21H13v-6.5h2.6l.4-3.5h-3V9c0-.6.4-1 1-1Z")}</span>
          فيسبوك</a>
      </div>
      <div class="share-link-row">
        <input id="share-link" type="text" readonly value="${esc(url)}" aria-label="لينك المنصة">
        <button class="btn btn-gold" type="button" data-action="share-copy">نسخ اللينك</button>
      </div>
    </div>`);
}
async function sharePlatform() {
  const data = platformShareData();
  if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
    try {
      await navigator.share(data);
      return;
    } catch (err) {
      if (err?.name === "AbortError") return; // user closed the share sheet
    }
  }
  openShareFallback();
}

/* ---------------- hamburger drawer ---------------- */
function openDrawer() { $("nav-drawer").classList.add("open"); $("drawer-overlay").classList.add("open"); }
function closeDrawer() { $("nav-drawer").classList.remove("open"); $("drawer-overlay").classList.remove("open"); }
$("menu-btn").addEventListener("click", openDrawer);
$("drawer-close").addEventListener("click", closeDrawer);
$("drawer-overlay").addEventListener("click", closeDrawer);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });

function parseRoute() {
  const h = location.hash.replace(/^#\/?/, "");
  const [name, param] = h.split("/");
  route = { name: name || "home", param: decodeURIComponent(param || "") };
}
window.addEventListener("hashchange", () => { parseRoute(); render(); });
const go = (hash) => { if (location.hash === hash) { parseRoute(); render(); } else location.hash = hash; };

/* ---------------- device push notifications (Web Push / VAPID) -------- */
// The browser subscribes this device and saves the subscription in
// Firestore (pushSubscriptions/{uid}); a scheduled job on the server sends
// platform events to it, and the service worker shows them as system
// notifications on the phone — like WhatsApp — even when the app is closed.
// VAPID public key (safe to ship in the app); the private key never leaves
// the server.
const VAPID_PUBLIC_KEY = "BIBdcLuTUtsUF3QVxMsLbUMzxkMoSqMtlKwUiziUvWGIkcC7YSVr-f8bnKO_v5nDLTjMam0X1nSBjT-FshS3w7I";
let pushState = "unknown"; // enabled | local | denied | unsupported | unknown
function urlBase64ToUint8Array(base64) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}
const withTimeout = (promise, ms, msg) => Promise.race([
  promise, new Promise((_, rej) => setTimeout(() => rej(new Error(msg)), ms))]);
/* Register (or recover) the service worker explicitly: awaiting
 * navigator.serviceWorker.ready alone hangs forever if the boot-time
 * registration failed, which made the enable button silently do nothing. */
async function ensureServiceWorker() {
  if (!("serviceWorker" in navigator)) throw new Error("المتصفح لا يدعم Service Worker");
  let reg = await navigator.serviceWorker.getRegistration("./").catch(() => null);
  if (!reg) reg = await withTimeout(
    navigator.serviceWorker.register("./service-worker.js"), 10000,
    "تعذر تسجيل خدمة الإشعارات — حدّث الصفحة وحاول تاني");
  await withTimeout(navigator.serviceWorker.ready, 10000,
    "خدمة الإشعارات لسه بتجهز — حدّث الصفحة وحاول تاني").catch(() => reg);
  return reg;
}
async function showDeviceNotification(title, body, url = "./#/notifications") {
  // Works for Web Push devices AND as the in-app fallback (app open or in
  // a background tab) when no push server has sent anything yet.
  try {
    const reg = await ensureServiceWorker();
    await reg.showNotification(title || "منصة ترياق", {
      body: body || "", icon: "./assets/icon-192.png", badge: "./assets/icon-192.png",
      tag: "teryaq-" + Date.now(), data: { url },
    });
    return true;
  } catch {
    try { new Notification(title || "منصة ترياق", { body: body || "" }); return true; }
    catch { return false; }
  }
}
async function refreshPushState() {
  if (!user) { pushState = "unknown"; return; }
  if (!("Notification" in window)) { pushState = "unsupported"; return; }
  if (Notification.permission === "denied") { pushState = "denied"; return; }
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    // e.g. iPhone Safari before "Add to Home Screen": local/in-app only.
    pushState = Notification.permission === "granted" ? "local" : "unsupported";
    return;
  }
  try {
    const reg = await ensureServiceWorker();
    const sub = await reg.pushManager.getSubscription();
    pushState = sub ? "enabled" : "unknown";
  } catch { pushState = "unknown"; }
}
async function enablePush() {
  if (!user) { toast("⚠️ سجّل دخولك الأول عشان تفعّل الإشعارات على جهازك"); return; }
  if (!("Notification" in window)) {
    toast("⚠️ جهازك أو متصفحك لا يدعم الإشعارات — على الآيفون: شارك ← إضافة إلى الشاشة الرئيسية، وافتح المنصة من الأيقونة ثم فعّل الإشعارات");
    return;
  }
  try {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") {
      toast("⛔ الإشعارات مرفوضة — فعّلها من إعدادات المتصفح للموقع (أيقونة القفل جنب الرابط ← الإشعارات ← سماح)");
      pushState = "denied"; render(); return;
    }
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      // No Web Push here: in-app notifications still arrive live while the
      // platform is open/background tab (see startNotificationWatcher).
      pushState = "local";
      await showDeviceNotification("منصة ترياق", "تم تفعيل إشعارات المنصة على جهازك");
      toast("🔔 اتفعّلت إشعارات المنصة — هتوصلك طول ما المنصة مفتوحة. للإشعارات والمنصة مقفولة ثبّت المنصة على الشاشة الرئيسية");
      render(); return;
    }
    const reg = await ensureServiceWorker();
    let sub = await reg.pushManager.getSubscription();
    const subscribe = () => reg.pushManager.subscribe({
      userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });
    if (!sub) {
      try { sub = await subscribe(); }
      catch (e) {
        // Stale subscription made with a different VAPID key blocks subscribe.
        if (e && e.name === "InvalidStateError") {
          const old = await reg.pushManager.getSubscription().catch(() => null);
          if (old) await old.unsubscribe().catch(() => {});
          sub = await subscribe();
        } else throw e;
      }
    }
    let saved = true;
    try {
      const { doc, setDoc, serverTimestamp } = fb.api.fs;
      await setDoc(doc(fb.db, "pushSubscriptions", user.uid), {
        uid: user.uid, subscription: sub.toJSON(), updatedAt: serverTimestamp(),
      });
    } catch { saved = false; }
    pushState = "enabled";
    await showDeviceNotification("منصة ترياق", "تم تفعيل إشعارات الموبايل على جهازك");
    toast(saved
      ? "🔔 تم تفعيل إشعارات الموبايل — جرّبنا إشعار دلوقتي، وإشعارات المنصة هتوصلك على جهازك"
      : "🔔 الإشعارات اتفعّلت على الجهاز، بس حفظ الاشتراك في حسابك فشل — إشعارات المنصة هتوصلك طول ما هي مفتوحة، وحاول تفعّل تاني بعد شوية");
    render();
  } catch (e) {
    const msg = e && e.name === "NotAllowedError"
      ? "المتصفح رفض تفعيل الإشعارات — فعّلها من إعدادات الموقع في المتصفح"
      : (e.message || "خطأ غير معروف");
    toast(`⚠️ تعذر تفعيل الإشعارات: ${msg}`);
  }
}
async function disablePush() {
  try {
    const reg = await ensureServiceWorker();
    const sub = await reg.pushManager?.getSubscription();
    if (sub) await sub.unsubscribe().catch(() => {});
    const { doc, deleteDoc } = fb.api.fs;
    await deleteDoc(doc(fb.db, "pushSubscriptions", user.uid)).catch(() => {});
  } catch {}
  pushState = "unknown";
  toast("🔕 تم إيقاف إشعارات الموبايل");
  render();
}
function pushButton() {
  if (!user) return "";
  if (pushState === "enabled" || pushState === "local")
    return `<button class="btn btn-ghost btn-sm" data-action="disable-push">🔕 إشعارات الموبايل مفعّلة — إيقاف</button>`;
  if (pushState === "denied")
    return `<button class="btn btn-ghost btn-sm" data-action="enable-push">🔔 الإشعارات مرفوضة من المتصفح — اضغط لمعرفة التفعيل</button>`;
  return `<button class="btn btn-emerald btn-sm" data-action="enable-push">🔔 فعّل إشعارات الموبايل على جهازك</button>`;
}
/* Banner shown at the top of every page for logged-in users who have not
 * enabled device push yet, so every student sees the opt-in the first time
 * they open the platform. Dismiss hides it for 3 days. */
function pushBanner() {
  if (!user || pushState !== "unknown") return "";
  let dismissedUntil = 0;
  try { dismissedUntil = Number(localStorage.getItem("ph-push-dismissed-until") || 0); } catch {}
  if (Date.now() < dismissedUntil) return "";
  return `<div class="notice" style="display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-top:14px">
    <span>🔔 <b>فعّل إشعارات الموبايل</b> — عشان يوصلك إشعار على جهازك لما تنزل محاضرة جديدة أو يرد الأدمن على سؤالك.</span>
    <span style="display:flex;gap:8px">
      <button class="btn btn-emerald btn-sm" data-action="enable-push">تفعيل</button>
      <button class="btn btn-ghost btn-sm" data-action="dismiss-push">مش دلوقتي</button>
    </span></div>`;
}

/* In-app notification fallback: there is no push-sending server on the
 * free plan yet, so broadcasts alone never reach a closed app. While the
 * platform is open (even a background tab) we listen live to Firestore
 * and surface each NEW announcement as a device notification / toast. */
let notifUnsubs = [];
let seenNotifIds = null; // seeded on first snapshot: no spam for old items
function stopNotificationWatcher() {
  notifUnsubs.forEach((u) => { try { u(); } catch {} });
  notifUnsubs = []; seenNotifIds = null;
}
function startNotificationWatcher() {
  stopNotificationWatcher();
  if (!fb || !user || !fb.api.fs.onSnapshot) return;
  const { collection, query, where, orderBy, limit, onSnapshot } = fb.api.fs;
  const scopes = [null, ...enrollments.keys()];
  if (isAdmin) scopes.push(...courses.map((c) => c.id));
  seenNotifIds = new Set(notifications.map((n) => n.id));
  const watchQueries = [...new Set(scopes)].slice(0, 12).map((courseId) =>
    query(collection(fb.db, "notifications"),
      where("courseId", "==", courseId), limit(20)));
  watchQueries.push(query(collection(fb.db, "notifications"),
    where("targetUid", "==", user.uid), limit(20)));
  watchQueries.forEach((q) => {
    const unsub = onSnapshot(q, (snap) => {
      let changed = false;
      snap.docChanges().forEach((ch) => {
        if (ch.type !== "added") return;
        const n = { id: ch.doc.id, ...ch.doc.data() };
        if (seenNotifIds.has(n.id)) return;
        seenNotifIds.add(n.id); changed = true;
        if (!notifications.some((x) => x.id === n.id)) notifications.unshift(n);
        if ("Notification" in window && Notification.permission === "granted") {
          showDeviceNotification(n.title || "إشعار جديد من منصة ترياق", n.body || "");
        } else {
          toast(`🔔 ${n.title || "إشعار جديد"}${n.body ? " — " + n.body : ""}`);
        }
      });
      if (changed && route.name === "notifications") render();
    }, () => {}); // permission/index errors: in-app page still loads on demand
    notifUnsubs.push(unsub);
  });
}

/* ---------------- auth ---------------- */
function openAuth(tab = "login") {
  openModal(`
    <img class="logo-sm" src="./assets/teryaq-logo-320.jpg" width="128" height="128" decoding="async" alt="منصة ترياق">
    <h2 style="text-align:center">بوابة الدخول الموحدة</h2>
    <p style="text-align:center;color:var(--muted);margin-bottom:18px">منصة ترياق — حسابك وتقدمك على كل أجهزتك</p>

    <button class="btn btn-google" type="button" data-action="google-login" aria-label="تسجيل الدخول بجوجل">
      <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>
      <span>تسجيل الدخول بجوجل</span>
    </button>
    <div class="auth-divider" aria-hidden="true"><span>أو بالبريد الإلكتروني</span></div>
    <div class="tabs" style="justify-content:center">
      <button data-action="auth-tab" data-tab="login" class="${tab === "login" ? "active" : ""}">🔐 تسجيل الدخول</button>
      <button data-action="auth-tab" data-tab="register" class="${tab === "register" ? "active" : ""}">🎓 إنشاء حساب طالب</button>
    </div>
    ${tab === "login" ? `
    <form id="login-form">
      <div class="field"><label>البريد الإلكتروني</label>
        <input id="login-email" type="email" required autocomplete="email" autocapitalize="none" spellcheck="false" dir="ltr" style="text-align:left" placeholder="example@mail.com"></div>
      <div class="field"><label>كلمة المرور</label>
        <input id="login-pass" type="password" required autocomplete="current-password" placeholder="••••••••"></div>
      <button class="btn btn-gold" id="login-submit" style="width:100%" type="submit">دخول إلى المنصة</button>
      <p style="text-align:center;margin-top:14px">
        <a href="#" data-action="forgot">نسيت كلمة المرور؟</a></p>
    </form>` : `
    <form id="register-form">
      <div class="field"><label>الاسم بالكامل</label>
        <input id="reg-name" required autocomplete="name" placeholder="اسمك الثلاثي"></div>
      <div class="grid2">
        <div class="field"><label>الرقم الجامعي (ID) — اختياري</label>
          <input id="reg-acuid" inputmode="numeric" autocomplete="off" dir="ltr" style="text-align:left" placeholder="مثال: 202400123"></div>
        <div class="field"><label>رقم الهاتف / الواتساب</label>
          <input id="reg-phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" style="text-align:left" placeholder="01xxxxxxxxx"></div>
      </div>
      <div class="field"><label>البريد الإلكتروني</label>
        <input id="reg-email" type="email" required autocomplete="email" autocapitalize="none" spellcheck="false" dir="ltr" style="text-align:left" placeholder="example@mail.com"></div>
      <div class="grid2">
        <div class="field"><label>كلمة المرور</label>
          <input id="reg-pass" type="password" required minlength="6" autocomplete="new-password" placeholder="6 أحرف على الأقل"></div>
        <div class="field"><label>تأكيد كلمة المرور</label>
          <input id="reg-pass2" type="password" required autocomplete="new-password" placeholder="كرر كلمة المرور"></div>
      </div>
      <div class="field"><label>كود تفعيل كورس (اختياري)</label>
        <input id="reg-code" autocapitalize="characters" autocomplete="off" dir="ltr" placeholder="PH-XXXXX-XXXXX-XXXXX-XXXXX" style="font-family:monospace;text-align:left"></div>
      <button class="btn btn-emerald" id="reg-submit" style="width:100%" type="submit">🎓 إنشاء حسابي وبدء التعلم</button>
      <p style="text-align:center;color:var(--muted);margin-top:10px;line-height:1.8">التسجيل بياخد أقل من دقيقة — أو سجّل بجوجل من فوق على طول.</p>
    </form>`}`);
  const lf = $("login-form"), rf = $("register-form");
  if (lf) lf.addEventListener("submit", handleLogin);
  if (rf) rf.addEventListener("submit", handleRegister);
}


function googleAuthErrorMessage(err) {
  const code = err?.code || "";
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request")
    return "⚠️ اتقفلت نافذة جوجل قبل إتمام الدخول — جرّب تاني";
  if (code === "auth/account-exists-with-different-credential")
    return "⚠️ الإيميل ده مسجل قبل كده بطريقة تانية — سجّل دخولك بالإيميل وكلمة المرور";
  if (code === "auth/unauthorized-domain")
    return "⚠️ الدومين الحالي غير مضاف في Firebase — ضيفه في Authorized domains وحاول تاني";
  if (code === "auth/operation-not-allowed")
    return "⚠️ تسجيل الدخول بجوجل غير مفعّل في Firebase Console";
  if (code === "auth/network-request-failed")
    return "⚠️ مشكلة في الاتصال — راجع النت وحاول تاني";
  return `⚠️ تعذر تسجيل الدخول بجوجل${err?.message ? ` (${err.message})` : ""}`;
}
async function handleGoogleLogin(btn) {
  if (!fb) { toast("⚠️ المنصة لسه بتحمّل — استنى لحظة وحاول تاني"); return; }
  const label = btn?.querySelector("span");
  const original = label?.textContent;
  if (btn) { btn.disabled = true; btn.setAttribute("aria-busy", "true"); }
  if (label) label.textContent = "جارٍ فتح جوجل…";
  try {
    const provider = new fb.api.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    await fb.api.auth.signInWithPopup(fb.auth, provider);
    closeModal();
    toast("✅ تم تسجيل الدخول بجوجل — أهلاً بيك في منصة ترياق");
  } catch (err) {
    // Popup blockers / in-app browsers: fall back to full-page redirect.
    if (err?.code === "auth/popup-blocked" || err?.code === "auth/operation-not-supported-in-this-environment") {
      try {
        const provider = new fb.api.auth.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        await fb.api.auth.signInWithRedirect(fb.auth, provider);
        return;
      } catch (redirectErr) { toast(googleAuthErrorMessage(redirectErr)); }
    } else {
      toast(googleAuthErrorMessage(err));
    }
  } finally {
    if (btn && document.body.contains(btn)) {
      btn.disabled = false; btn.removeAttribute("aria-busy");
      if (label && original) label.textContent = original;
    }
  }
}

function authErrorMessage(err, fallback) {
  const code = err?.code || "";
  const map = {
    "auth/email-already-in-use": "الإيميل ده مسجل بالفعل — سجّل دخولك بدل إنشاء حساب",
    "auth/invalid-email": "صيغة الإيميل مش صحيحة — راجعه وحاول تاني",
    "auth/weak-password": "كلمة المرور قصيرة — خليها 6 أحرف على الأقل",
    "auth/invalid-credential": "الإيميل أو كلمة المرور غلط — راجعهم وحاول تاني",
    "auth/user-not-found": "الحساب ده مش موجود — اعمل حساب جديد",
    "auth/wrong-password": "كلمة المرور غلط — أو استخدم «نسيت كلمة المرور»",
    "auth/too-many-requests": "محاولات كتير ورا بعض — استنى دقايق وحاول تاني",
    "auth/network-request-failed": "مشكلة في الاتصال — راجع النت وحاول تاني",
    "auth/operation-not-allowed": "طريقة التسجيل دي مش مفعّلة في المنصة دلوقتي — جرّب جوجل",
    "auth/user-disabled": "الحساب ده موقوف — تواصل مع إدارة المنصة",
  };
  return map[code] || fallback;
}
function setBusy(id, busy, busyText) {
  const b = $(id); if (!b) return;
  if (busy) { b.dataset.label = b.textContent; b.disabled = true; b.textContent = busyText; }
  else { b.disabled = false; if (b.dataset.label) b.textContent = b.dataset.label; }
}
async function handleLogin(e) {
  e.preventDefault();
  if (!fb) { toast("⚠️ المنصة لسه بتحمّل — استنى لحظة وحاول تاني"); return; }
  setBusy("login-submit", true, "جارٍ تسجيل الدخول…");
  try {
    await fb.api.auth.signInWithEmailAndPassword(fb.auth,
      $("login-email").value.trim().toLowerCase(), $("login-pass").value);
    closeModal();
    toast("✅ تم تسجيل الدخول — تقدمك متزامن على كل أجهزتك");
  } catch (err) { toast("⚠️ " + authErrorMessage(err, "تعذر تسجيل الدخول — راجع بياناتك وحاول تاني")); }
  finally { setBusy("login-submit", false); }
}

async function handleRegister(e) {
  e.preventDefault();
  if (!fb) { toast("⚠️ المنصة لسه بتحمّل — استنى لحظة وحاول تاني"); return; }
  const name = $("reg-name").value.trim();
  const acuId = $("reg-acuid").value.trim();
  const phone = $("reg-phone").value.trim();
  // Firebase Auth stores emails lowercased; storing the typed case made the
  // profile write fail the Firestore rules (email mismatch) for anyone who
  // typed a capital letter — account created, profile missing, admin never
  // saw them. Normalize once, everywhere.
  const email = $("reg-email").value.trim().toLowerCase();
  const pass = $("reg-pass").value;
  if (name.length < 2) { toast("⚠️ اكتب اسمك بالكامل"); return; }
  if (pass.length < 6) { toast("⚠️ كلمة المرور لازم تكون 6 أحرف على الأقل"); return; }
  if (pass !== $("reg-pass2").value) { toast("⚠️ كلمتا المرور غير متطابقتين"); return; }
  const code = $("reg-code").value.trim();
  setBusy("reg-submit", true, "جارٍ إنشاء حسابك…");
  // The auth-state listener fires the moment the account exists and creates
  // the profile itself; hand it the form fields so it never writes blanks.
  pendingProfile = { name, acuId, phone, email };
  try {
    const cred = await fb.api.auth.createUserWithEmailAndPassword(fb.auth, email, pass);
    fb.api.auth.updateProfile(cred.user, { displayName: name }).catch(() => {});
    const { doc, setDoc, serverTimestamp, collection, getDocs, query, where, limit } = fb.api.fs;
    // Merge (not overwrite): ensureProfile may have created the doc already.
    // A profile-write hiccup must not report the whole signup as failed.
    await setDoc(doc(fb.db, "users", cred.user.uid), {
      name, acuId, phone, email, role: "student",
      emailLower: email, nameLower: name.toLowerCase(),
      acuIdLower: acuId.toLowerCase(),
      updatedAt: serverTimestamp(),
    }, { merge: true }).catch(() => {});
    if (email === ADMIN_EMAIL) {
      await fb.api.auth.sendEmailVerification(cred.user).catch(() => {});
      toast("📧 أرسلنا رابط تأكيد إلى إيميل الأدمن — فعّله ثم سجّل خروج ودخول لفتح لوحة الأدمن");
    }
    const open = await getDocs(query(collection(fb.db, "courses"),
      where("published", "==", true), where("accessType", "==", "open"), limit(PAGE.courses)))
      .catch(() => ({ docs: [] }));
    for (const c of open.docs) {
      await setDoc(doc(fb.db, "enrollments", `${cred.user.uid}_${c.id}`), {
        uid: cred.user.uid, courseId: c.id, status: "active", source: "open_course",
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      }, { merge: true }).catch(() => {});
    }
    if (code) {
      user = cred.user;
      await redeemActivationCode(code).catch((err) =>
        toast(`⚠️ تم إنشاء الحساب لكن تعذر تفعيل الكود: ${err.message}`));
    }
    closeModal();
    toast(`🎉 أهلاً بك يا ${name} — حسابك وتقدمك محفوظان على كل أجهزتك`);
    render();
  } catch (err) {
    pendingProfile = null;
    toast("⚠️ " + authErrorMessage(err, "تعذر إنشاء الحساب — حاول تاني"));
  } finally { setBusy("reg-submit", false); }
}

async function handleForgot() {
  // Ask for the email in its own form (prefilled from the login field),
  // then send Firebase's reset email IN ARABIC to that registered email.
  const prefilled = ($("login-email")?.value || "").trim();
  openModal(`
    <h2>🔑 إعادة تعيين كلمة المرور</h2>
    <p style="color:var(--muted);margin:8px 0 18px;line-height:1.9">اكتب بريدك الإلكتروني المسجل في المنصة، وهنبعت لك رابط إعادة تعيين كلمة المرور — افتحه من بريدك واكتب كلمة سر جديدة.</p>
    <form id="forgot-form">
      <div class="field"><label>البريد الإلكتروني</label>
        <input id="forgot-email" type="email" required autocomplete="email" placeholder="example@mail.com" value="${esc(prefilled)}"></div>
      <button class="btn btn-gold" style="width:100%" type="submit">📧 ابعت لي رابط إعادة التعيين</button>
    </form>`, true);
  $("forgot-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("forgot-email").value.trim().toLowerCase();
    try {
      fb.auth.languageCode = "ar"; // reset email arrives in Arabic
      await fb.api.auth.sendPasswordResetEmail(fb.auth, email);
      closeModal();
      toast("📧 أرسلنا رابط إعادة تعيين كلمة المرور إلى بريدك — افتح بريدك واضغط عليه");
    } catch (err) {
      // Don't reveal whether the email is registered.
      closeModal();
      toast("📧 لو البريد ده مسجل في المنصة، هيوصلك رابط إعادة التعيين خلال دقائق — راجع بريدك (ومجلد الرسائل غير المرغوبة)");
    }
  });
}

async function logout() {
  flushCurrentProgress();
  clearCachedProfile(user?.uid);
  await fb.api.auth.signOut(fb.auth);
  go("#/");
  toast("تم تسجيل الخروج بنجاح");
}

/* ---------------- activation codes ---------------- */
/**
 * Spark redemption: ONE Firestore transaction — increment the code's
 * usedCount by exactly 1 AND create the self-enrollment. Rules verify
 * both halves with getAfter(); neither can happen alone.
 */
async function redeemActivationCode(code, expectedCourseId = "") {
  if (!user) throw new Error("سجّل دخولك أولاً ثم فعّل الكود");
  const { doc, runTransaction, serverTimestamp } = fb.api.fs;
  const hash = await codeHashOf(code);
  const codeRef = doc(fb.db, "activationCodes", hash);
  return runTransaction(fb.db, async (tx) => {
    const codeSnap = await tx.get(codeRef);
    if (!codeSnap.exists()) throw new Error("كود التفعيل غير صحيح");
    const data = codeSnap.data();
    if (expectedCourseId && data.courseId !== expectedCourseId) {
      throw new Error("هذا الكود لا يخص هذا الكورس");
    }
    const enrollRef = doc(fb.db, "enrollments", `${user.uid}_${data.courseId}`);
    const enrollSnap = await tx.get(enrollRef);
    if (enrollSnap.exists() && enrollSnap.data().status === "active") {
      return { alreadyEnrolled: true, courseId: data.courseId };
    }
    if (data.active !== true) throw new Error("هذا الكود موقوف");
    if (tsMs(data.expiresAt) <= Date.now()) throw new Error("انتهت صلاحية هذا الكود");
    if ((data.usedCount || 0) >= (data.maxUses || 0)) {
      throw new Error("استُنفدت مرات استخدام هذا الكود");
    }
    tx.update(codeRef, { usedCount: (data.usedCount || 0) + 1, updatedAt: serverTimestamp() });
    tx.set(enrollRef, {
      uid: user.uid, courseId: data.courseId, status: "active",
      source: "activation_code", codeHash: hash,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
    return { alreadyEnrolled: false, courseId: data.courseId };
  }).catch((err) => {
    if (err?.code === "permission-denied") {
      throw new Error("تعذر تفعيل الكود بسبب الصلاحيات — تأكد أنك مسجل دخولك وحاول مرة أخرى");
    }
    throw err;
  });
}

function openRedeem(courseId = "") {
  if (!user) { openAuth("login"); toast("⚠️ سجّل دخولك أولاً ثم فعّل الكود"); return; }
  const course = courseById(courseId);
  openModal(`
    <h2>🔑 تفعيل كورس بكود الاشتراك</h2>
    <p style="color:var(--muted);margin:8px 0 18px;line-height:1.9">
      ${course ? `الكورس: <b style="color:var(--gold2)">${esc(course.title)}</b><br>` : ""}
      أدخل كود التفعيل الذي استلمته وسيُفتح الكورس على حسابك في كل أجهزتك.</p>
    <form id="redeem-form">
      <div class="field"><label>كود التفعيل</label>
        <input id="redeem-code" required placeholder="PH-XXXXX-XXXXX-XXXXX-XXXXX"
          style="font-family:monospace" autocomplete="off"></div>
      <button class="btn btn-gold" style="width:100%" type="submit">تفعيل الكورس</button>
    </form>`);
  $("redeem-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const r = await redeemActivationCode($("redeem-code").value.trim(), courseId);
      closeModal();
      toast(r.alreadyEnrolled ? "✅ الكورس مفعّل على حسابك بالفعل"
        : "🎉 تم تفعيل الكورس على حسابك في كل أجهزتك");
      await refreshAll();
      go(`#/course/${r.courseId}`);
    } catch (err) { toast(`⚠️ ${err.message || "تعذر تفعيل الكود"}`); }
  });
}

async function enrollOpenCourse(course) {
  const { doc, setDoc, serverTimestamp } = fb.api.fs;
  await setDoc(doc(fb.db, "enrollments", `${user.uid}_${course.id}`), {
    uid: user.uid, courseId: course.id, status: "active", source: "open_course",
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  await refreshAll();
}

/* ---------------- media Worker (direct upload/playback) ---------------- */
const mediaReady = () => !!MEDIA_WORKER_URL;
const MEDIA_SETUP_MSG = "⚠️ الفيديو ده مرفوع مباشرة وتخزين الملفات لسه مش مربوط، فمش هيشتغل دلوقتي. الحل المؤقت للأدمن: ارفع المحاضرة برابط يوتيوب (غير مدرج) أو جوجل درايف وهتشتغل فورًا جوه المنصة. باقي المنصة شغال بالكامل.";
async function mediaPost(path, body) {
  const token = await user.getIdToken();
  const res = await fetch(`${MEDIA_WORKER_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `media_worker_${res.status}`);
  return data;
}
function putWithProgress(url, file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) onProgress(Math.round((ev.loaded / ev.total) * 100));
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300)
      ? resolve() : reject(new Error(`upload_failed_${xhr.status}`));
    xhr.onerror = () => reject(new Error("upload_network_error"));
    xhr.send(file);
  });
}
async function directUpload(file, { courseId, kind, ownerId, rendition = "" }, onProgress) {
  if (!mediaReady()) throw new Error(MEDIA_SETUP_MSG);
  const { uploadUrl, objectKey } = await mediaPost("/upload-url", {
    courseId, kind, ownerId, rendition, fileName: file.name,
    contentType: file.type || "application/octet-stream", sizeBytes: file.size,
  });
  await putWithProgress(uploadUrl, file, onProgress);
  return objectKey;
}
async function mintPlaybackUrl(courseId, objectKey, lecture = null) {
  if (!mediaReady()) throw new Error(MEDIA_SETUP_MSG);
  const { playbackUrl } = await mediaPost("/playback-url", {
    courseId, objectKey,
    lectureId: lecture?.id || "", chapter: lecture?.chapter || "",
  });
  return playbackUrl;
}

/* ---------------- progress sync ---------------- */
/* Throttled writes: at most 1/min of playback + pause/end/hide flush.
 * Percent/completed monotonic; positionSeconds = exact resume point. */
const progressState = new Map();
async function writeProgress(lecture, video) {
  if (!fb || !user || !lecture || !video.duration) return;
  const st = progressState.get(lecture.id) || { maxPercent: 0 };
  const percent = Math.max(st.maxPercent || 0, progress.get(lecture.id)?.percent || 0,
    Math.min(100, Math.round((video.currentTime / video.duration) * 100)));
  st.maxPercent = percent; st.lastWriteAt = Date.now();
  st.lastPos = Math.floor(video.currentTime);
  progressState.set(lecture.id, st);
  const docData = {
    uid: user.uid, courseId: lecture.courseId, lectureId: lecture.id,
    positionSeconds: st.lastPos, percent, completed: percent >= 90,
  };
  progress.set(lecture.id, { ...docData, updatedAt: Date.now() });
  const { doc, setDoc, serverTimestamp } = fb.api.fs;
  await setDoc(doc(fb.db, "progress", `${user.uid}_${lecture.courseId}_${lecture.id}`),
    { ...docData, updatedAt: serverTimestamp() }, { merge: true }).catch(() => {});
  if (docData.completed) syncLeaderboard().catch(() => {});
}
function saveProgress(lecture, video, flush = false) {
  // Admin preview must NOT create progress: the admin is not a student
  // and must never show up in "completed lectures" or the leaderboard.
  if (canManageContent()) return;
  if (!lecture || !video?.duration) return;
  const st = progressState.get(lecture.id) || { lastWriteAt: 0, lastPos: -999, maxPercent: 0 };
  progressState.set(lecture.id, st);
  const pos = Math.floor(video.currentTime);
  const completedNow = pos / video.duration >= 0.9 && (st.maxPercent || 0) < 90;
  const due = Date.now() - (st.lastWriteAt || 0) >= 60000 &&
    Math.abs(pos - (st.lastPos ?? -999)) >= 15;
  if (flush || completedNow || due) {
    clearTimeout(st.pendingTimer);
    writeProgress(lecture, video);
    return;
  }
  clearTimeout(st.pendingTimer);
  st.pendingTimer = setTimeout(() => writeProgress(lecture, video), 60000);
}
function flushCurrentProgress() {
  const video = $("player-el");
  if (currentLecture && video) saveProgress(currentLecture, video, true);
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") flushCurrentProgress();
});
window.addEventListener("pagehide", flushCurrentProgress);

function playerWatermark(){const t=[(typeof profile!=="undefined"?profile?.name:""),(typeof currentUser!=="undefined"?currentUser?.email:"")||(typeof profile!=="undefined"?profile?.email:"")].filter(Boolean).join(" • ")||"Teryaq";return `<div class="player-watermark" aria-hidden="true"><span>${esc(t)}</span></div>`;} function stripExternalPlayerLinks(){document.querySelectorAll("#modal-box iframe,#modal-box video").forEach(f=>{if(f.tagName==="VIDEO"){try{f.controlsList?.add("nodownload","noremoteplayback");}catch(_){}f.disablePictureInPicture=true;}const p=f.parentElement;if(p&&!p.querySelector(":scope > .player-shield-top")){if(getComputedStyle(p).position==="static")p.style.position="relative";p.insertAdjacentHTML("afterbegin",'<div class="player-shield-top"></div><div class="player-shield-bottom"></div><div class="player-shield-bl"></div>'+playerWatermark());}});document.querySelectorAll("#modal-box iframe[src*='youtube']").forEach(f=>{const p=f.parentElement;if(p&&!p.querySelector(":scope > .player-ctl"))p.insertAdjacentHTML("beforeend",'<button class="player-ctl player-ctl-play" aria-label="تشغيل أو إيقاف" onclick="const f=this.parentElement.querySelector(\'iframe\');const on=this.dataset.on===\'1\';this.dataset.on=on?\'0\':\'1\';this.textContent=on?\'▶\':\'⏸\';f?.contentWindow?.postMessage(JSON.stringify({event:\'command\',func:on?\'pauseVideo\':\'playVideo\',args:[]}),\'*\')">▶</button><button class="player-ctl player-ctl-fs" aria-label="ملء الشاشة" onclick="this.parentElement.requestFullscreen?.()">⛶</button>');});document.querySelectorAll("#modal-box a[href*='youtube.com/watch'],#modal-box a[href*='youtu.be/'],#modal-box a[href*='drive.google.com/file'],#modal-box a[href*='drive.google.com/uc'],#modal-box a[href*='docs.google.com']").forEach(a=>a.remove());document.querySelectorAll("#modal-box p").forEach(p=>{if(/غير مدرج|افتحه على|Google Drive|يوتيوب|درايف/.test(p.textContent||""))p.remove();});document.querySelectorAll(".muted,.small,.lecture-meta,.row-meta").forEach(el=>{if(el.children.length===0&&/(يوتيوب|درايف) •/.test(el.textContent||""))el.textContent=el.textContent.replace(/[^•]*?(يوتيوب|درايف) • /g,"");});} new MutationObserver(()=>stripExternalPlayerLinks()).observe(document.body,{childList:true,subtree:true}); document.addEventListener("contextmenu",e=>{if(e.target.closest?.(".pro-player,.player-shield-wrap,#modal-box iframe,#modal-box video"))e.preventDefault();}); document.addEventListener("dragstart",e=>{if(e.target.closest?.(".pro-player,.player-shield-wrap"))e.preventDefault();}); document.addEventListener("keyup",e=>{if(e.key==="PrintScreen"&&document.querySelector("#modal-box iframe,#modal-box video")){const b=document.querySelector("#modal-box");if(b){b.classList.add("player-blur");setTimeout(()=>b.classList.remove("player-blur"),1500);}try{toast("المحتوى محمي داخل منصة ترياق");}catch(_){}}}); /* ---------------- video player ---------------- */
async function openLecture(lecture) {
  currentLecture = lecture;
  openModal(`
    <span class="badge">${esc(lecture.chapter || "محاضرة")}</span>
    <h2 style="margin:10px 0 4px">${esc(lecture.title)}</h2>
    <p style="color:var(--muted);margin-bottom:16px;line-height:1.9">${esc(lecture.description || "")}</p>
    <div id="player-area">${skeletonHTML("player")}
      <p style="text-align:center;color:var(--muted)">⏳ جاري تجهيز المحاضرة داخل المنصة...</p></div>`, true);
  // YouTube (unlisted) lecture: embedded player INSIDE the platform —
  // the student never leaves for the YouTube app. Related videos are
  // reduced (rel=0, modest branding); they can't be blocked entirely.
  const driveId0 = lecture.driveId || extractDriveId(lecture.driveUrl || lecture.videoUrl || lecture.url || "");
  const youtubeId0 = lecture.youtubeId || extractYoutubeId(lecture.youtubeUrl || lecture.videoUrl || lecture.url || "");
  if (driveId0 || lecture.driveUrl) {
    const course = courseById(lecture.courseId);
    if (!hasLectureAccess(lecture, course)) {
      $("player-area").innerHTML = `<div class="notice">🔒 هذه المحاضرة غير مفعّلة عندك.</div>
        <button class="btn btn-emerald" data-action="pay-subscribe" data-kind="lecture"
          data-id="${lecture.id}" data-course="${lecture.courseId}" style="width:100%;margin-top:10px">
          💳 اشترك في هذه المحاضرة${lecture.price ? ` — ${lecture.price} جنيه` : ""}</button>`;
      return;
    }
    if (isAdmin) await ensureAdminEnrollment(lecture.courseId);
    const done = progress.get(lecture.id)?.completed;
    const did = driveId0;
    if (!did) {
      $("player-area").innerHTML = `<div class="notice red">⚠️ رابط جوجل درايف لهذه المحاضرة غير صحيح — لازم يكون رابط ملف فيديو (مش فولدر). تواصل مع الأدمن لتصحيح الرابط.</div>`;
      return;
    }
    $("player-area").innerHTML = `
      <div class="pro-player"><iframe src="https://drive.google.com/file/d/${esc(did)}/preview"
        title="${esc(lecture.title)}" allow="autoplay; fullscreen; picture-in-picture"
        allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
      <p style="color:var(--muted);font-size:.9em;margin:8px 0 0">لو ظهرت رسالة طلب إذن أو الفيديو مشتغلش: الملف لازم يكون مشاركًا «أي شخص لديه الرابط» على درايف — أو افتحه من الزرار تحت.</p>
      <div class="lecture-actions">
        ${canManageContent() ? `<span class="lecture-action lecture-action-status">🛡️ معاينة فريق المنصة — لا تُحفظ كتقدم</span>`
          : done ? `<span class="lecture-action lecture-action-done">✅ مكتملة — أحسنت، تقدمك محفوظ</span>`
          : `<button class="btn btn-emerald lecture-action lecture-action-primary" data-action="yt-complete" data-id="${lecture.id}"><span class="la-ic">✓</span> سجّل إني شاهدت المحاضرة</button>`}
        <a class="lecture-action lecture-action-secondary" href="https://drive.google.com/file/d/${esc(did)}/view" target="_blank" rel="noopener"><span class="la-ic">▶</span> مشتغلش؟ افتحه على جوجل درايف</a>
        <button class="btn btn-ghost lecture-action" data-action="reload-lecture">↻ إعادة تحميل المشغل</button>
      </div>`;
    return;
  }
  if (youtubeId0) {
    const course = courseById(lecture.courseId);
    if (!hasLectureAccess(lecture, course)) {
      $("player-area").innerHTML = `<div class="notice">🔒 هذه المحاضرة غير مفعّلة عندك.
        اشترك فيها منفردة أو في فصلها أو في الكورس كاملاً.</div>
        <button class="btn btn-emerald" data-action="pay-subscribe" data-kind="lecture"
          data-id="${lecture.id}" data-course="${lecture.courseId}" style="width:100%;margin-top:10px">
          💳 اشترك في هذه المحاضرة${lecture.price ? ` — ${lecture.price} جنيه` : ""}</button>`;
      return;
    }
    if (isAdmin) await ensureAdminEnrollment(lecture.courseId);
    const done = progress.get(lecture.id)?.completed;
    $("player-area").innerHTML = `
      <div style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:14px;border:1px solid var(--line)">
        <div class="player-shield-top"></div><div class="player-shield-bottom"></div><div class="player-shield-bl"></div>${playerWatermark()}<iframe src="https://www.youtube-nocookie.com/embed/${esc(youtubeId0)}?rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&fs=1&disablekb=0&enablejsapi=1"
          title="${esc(lecture.title)}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowfullscreen referrerpolicy="strict-origin-when-cross-origin"
          style="position:absolute;top:0;left:0;width:100%;height:100%;border:0"></iframe>
      </div>
      <p style="color:var(--muted);font-size:.9em;margin:8px 0 0">لو ظهر «الفيديو غير متاح»: الفيديو لازم يكون «غير مدرج» (Unlisted) مش «خاص» على يوتيوب — أو افتحه من الزرار تحت.</p>
      <div class="lecture-actions">
        ${canManageContent() ? `<span class="lecture-action lecture-action-status">🛡️ معاينة فريق المنصة — لا تُحفظ كتقدم</span>`
          : done ? `<span class="lecture-action lecture-action-done">✅ مكتملة — أحسنت، تقدمك محفوظ</span>`
          : `<button class="btn btn-emerald lecture-action lecture-action-primary" data-action="yt-complete" data-id="${lecture.id}"><span class="la-ic">✓</span> سجّل إني شاهدت المحاضرة</button>`}
        <a class="lecture-action lecture-action-secondary" href="https://www.youtube.com/watch?v=${esc(youtubeId0)}" target="_blank" rel="noopener"><span class="la-ic">▶</span> مشتغلش؟ افتحه على يوتيوب</a>
        <button class="btn btn-ghost lecture-action" data-action="reload-lecture">↻ إعادة تحميل المشغل</button>
      </div>`;
    return;
  }
  if (!lecture.objectKey) {
    $("player-area").innerHTML = `<div class="notice">🎬 هذه المحاضرة لم يُرفع ملفها بعد داخل المنصة.</div>`;
    return;
  }
  if (!mediaReady()) {
    $("player-area").innerHTML = `<div class="notice">${MEDIA_SETUP_MSG}</div>`;
    return;
  }
  const course = courseById(lecture.courseId);
  if (!hasLectureAccess(lecture, course)) {
    $("player-area").innerHTML = `<div class="notice">🔒 هذه المحاضرة غير مفعّلة عندك.
      اشترك فيها منفردة أو في فصلها أو في الكورس كاملاً.</div>
      <button class="btn btn-emerald" data-action="pay-subscribe" data-kind="lecture"
        data-id="${lecture.id}" data-course="${lecture.courseId}" style="width:100%;margin-top:10px">
        💳 اشترك في هذه المحاضرة${lecture.price ? ` — ${lecture.price} جنيه` : ""}</button>`;
    return;
  }
  try {
    if (isAdmin) await ensureAdminEnrollment(lecture.courseId);
    let url;
    try {
      url = await mintPlaybackUrl(lecture.courseId, lecture.objectKey, lecture);
    } catch (e) {
      // Backend said not-enrolled (e.g. enrollment was missing): create the
      // admin enrollment and retry once instead of showing a lock message.
      if (isAdmin && /not_enrolled/.test(e.message || "")) {
        await ensureAdminEnrollment(lecture.courseId);
        url = await mintPlaybackUrl(lecture.courseId, lecture.objectKey, lecture);
      } else throw e;
    }
    const isAudio = (lecture.mimeType || "").startsWith("audio/");
    const renditions = lecture.renditionKeys || {};
    const qualityOpts = `<option value="">الجودة الأصلية</option>` +
      Object.keys(renditions).sort((a, b) => Number(b) - Number(a))
        .map((q) => `<option value="${esc(q)}">${esc(q)}p</option>`).join("");
    $("player-area").innerHTML = `
      ${isAudio
        ? `<audio id="player-el" class="player" controls autoplay src="${esc(url)}"></audio>`
        : `<video id="player-el" class="player" controls autoplay playsinline
             preload="metadata" src="${esc(url)}"></video>`}
      <div class="player-bar">
        <label>السرعة <select id="player-speed">
          ${[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((s) =>
            `<option value="${s}" ${s === 1 ? "selected" : ""}>${s}x</option>`).join("")}
        </select></label>
        <label>الجودة <select id="player-quality">${qualityOpts}</select></label>
        <span class="badge teal" id="player-progress-badge"></span>
      </div>`;
    const video = $("player-el");
    const badge = $("player-progress-badge");
    const showBadge = () => {
      const p = progress.get(lecture.id);
      badge.textContent = p ? `تقدمك: ${p.percent || 0}%${p.completed ? " ✅ مكتملة" : ""}` : "";
    };
    showBadge();
    const lastPos = progress.get(lecture.id)?.positionSeconds || 0;
    if (lastPos > 5) {
      video.addEventListener("loadedmetadata", () => {
        if (lastPos < video.duration - 5) {
          video.currentTime = lastPos;
          toast(`▶️ أكملنا من حيث توقفت (${fmtClock(lastPos)})`);
        }
      }, { once: true });
    }
    $("player-speed").addEventListener("change", (e) => { video.playbackRate = Number(e.target.value); });
    $("player-quality").addEventListener("change", async (e) => {
      const key = e.target.value ? renditions[e.target.value] : lecture.objectKey;
      if (!key) return;
      const { currentTime, playbackRate, paused } = video;
      try {
        video.src = await mintPlaybackUrl(lecture.courseId, key, lecture);
        video.addEventListener("loadedmetadata", () => {
          video.currentTime = currentTime; video.playbackRate = playbackRate;
          if (!paused) video.play().catch(() => {});
        }, { once: true });
      } catch { toast("⚠️ تعذر تبديل الجودة"); }
    });
    if (!isAudio) video.play?.().catch(() => toast("▶️ اضغط زر التشغيل لبدء المحاضرة"));
    video.addEventListener("error", () => {
      const area = $("player-area"); if (!area) return;
      area.insertAdjacentHTML("beforeend",
        `<div class="notice red" style="margin-top:10px">⚠️ تعذر تحميل الفيديو — راجع اتصالك وحاول تاني.
         <button class="btn btn-ghost btn-sm" data-action="reload-lecture" style="margin-inline-start:8px">↻ إعادة المحاولة</button></div>`);
    }, { once: true });
    video.addEventListener("timeupdate", () => { saveProgress(lecture, video); showBadge(); });
    video.addEventListener("pause", () => saveProgress(lecture, video, true));
    video.addEventListener("ended", () => { saveProgress(lecture, video, true); showBadge(); });
  } catch (err) {
    $("player-area").innerHTML =
      `<div class="notice red">⚠️ تعذر تشغيل المحاضرة (${esc(err.message)}). تأكد أن الكورس مفعّل على حسابك.
      ${isAdmin ? `<br><small style="direction:ltr;display:block;text-align:left">تشخيص للأدمن — courseId: ${esc(lecture.courseId)} | key: ${esc(lecture.objectKey || "")}</small>` : ""}</div>`;
  }
}

/* ---------------- file viewer ---------------- */
// Record that this student opened a file, so the admin can follow up
// per student (files he opened, when). Admin previews are never recorded.
async function recordFileView(file) {
  if (!fb || !user || canManageContent() || !file?.id) return;
  const { doc, setDoc, serverTimestamp } = fb.api.fs;
  await setDoc(doc(fb.db, "fileViews", `${user.uid}_${file.id}`), {
    uid: user.uid, courseId: file.courseId || "", fileId: file.id,
    title: file.title || "", openedAt: serverTimestamp(),
  }, { merge: true }).catch(() => {});
}

async function openFile(file) {
  openModal(`
    <span class="badge teal">${esc(file.category || "ملف")}</span>
    <h2 style="margin:10px 0 4px">${esc(file.title)}</h2>
    <p style="color:var(--muted);margin-bottom:16px;line-height:1.9">${esc(file.description || "")}</p>
    <div id="file-area">${skeletonHTML("player")}</div>`, true);
  // Google Drive file: preview inside the platform, or open directly in Drive.
  if (file.driveId || file.driveUrl) {
    const course = courseById(file.courseId);
    if (!canManageContent() && !hasAccess(course)) {
      $("file-area").innerHTML = `<div class="notice">🔒 هذا الملف غير مفعّل عندك — اشترك في الكورس أولاً.</div>`;
      return;
    }
    const id = file.driveId || extractDriveId(file.driveUrl);
    recordFileView(file);
    $("file-area").innerHTML = `
      <iframe class="doc" src="https://drive.google.com/file/d/${esc(id)}/preview" title="${esc(file.title)}"></iframe>
      <div class="lecture-actions">
        <a class="btn btn-emerald lecture-action lecture-action-primary" href="https://drive.google.com/file/d/${esc(id)}/view" target="_blank" rel="noopener">📁 فتح على جوجل درايف</a>
        <a class="btn btn-gold lecture-action" href="https://drive.google.com/uc?export=download&id=${esc(id)}" target="_blank" rel="noopener">📥 تحميل PDF</a>
      </div>`;
    return;
  }
  if (!file.objectKey) {
    $("file-area").innerHTML = file.richContent
      ? `<div class="panel" style="white-space:pre-line;line-height:2">${esc(file.richContent)}</div>`
      : `<div class="notice">📁 هذا الملف لم يُرفع بعد داخل المنصة.</div>`;
    return;
  }
  if (!mediaReady()) {
    $("file-area").innerHTML = `<div class="notice">${MEDIA_SETUP_MSG}</div>`;
    return;
  }
  try {
    if (isAdmin) await ensureAdminEnrollment(file.courseId);
    let url;
    try {
      url = await mintPlaybackUrl(file.courseId, file.objectKey);
    } catch (e) {
      if (isAdmin && /not_enrolled/.test(e.message || "")) {
        await ensureAdminEnrollment(file.courseId);
        url = await mintPlaybackUrl(file.courseId, file.objectKey);
      } else throw e;
    }
    recordFileView(file);
    const mime = file.mimeType || "";
    const preview = mime === "application/pdf"
      ? `<iframe class="doc" src="${esc(url)}" title="${esc(file.title)}"></iframe>`
      : mime.startsWith("image/")
        ? `<img loading="lazy" decoding="async" src="${esc(url)}" alt="${esc(file.title)}" style="max-height:60vh;display:block;margin:0 auto;border-radius:14px">`
        : mime.startsWith("video/")
          ? `<video class="player" controls playsinline src="${esc(url)}"></video>`
          : mime.startsWith("audio/")
            ? `<audio class="player" controls src="${esc(url)}"></audio>`
            : `<p style="color:var(--muted);line-height:1.9">هذا النوع يُفتح بصيغته الأصلية من الزر التالي.</p>`;
    $("file-area").innerHTML = `${preview}
      <div class="lecture-actions">
        <a class="btn btn-emerald" href="${esc(url)}" download="${esc(file.fileName || "")}"
           target="_blank" rel="noopener">📥 تحميل الملف الأصلي ${fmtSize(file.sizeBytes)}</a>
      </div>`;
  } catch (err) {
    $("file-area").innerHTML = `<div class="notice red">⚠️ تعذر فتح الملف (${esc(err.message)})</div>`;
  }
}

/* ---------------- quizzes ---------------- */
/* Spark grading vs salted answerHashes (see ARCHITECTURE.md tradeoff).
 * Tightened (2026-12-11): shuffled questions + shuffled options per attempt,
 * max-attempts limit, tab-switch/blur detection with auto-submit, and
 * copy/right-click disabled while the quiz is open. This stops casual
 * cheating; a determined student can still not be fully stopped without
 * server-side grading (Blaze Functions), which Farag ruled out for now. */
const shuffleArray = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
let quizGuards = null;
function installQuizGuards() {
  removeQuizGuards();
  const onVisibility = () => {
    if (!quizRun || quizRun.submitted) return;
    if (document.visibilityState === "hidden") registerQuizViolation("tab");
  };
  const onBlur = () => {
    if (!quizRun || quizRun.submitted) return;
    registerQuizViolation("blur");
  };
  const block = (e) => { e.preventDefault(); };
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("blur", onBlur);
  document.addEventListener("contextmenu", block);
  document.addEventListener("copy", block);
  document.addEventListener("cut", block);
  document.addEventListener("paste", block);
  quizGuards = { onVisibility, onBlur, block };
}
function removeQuizGuards() {
  if (!quizGuards) return;
  document.removeEventListener("visibilitychange", quizGuards.onVisibility);
  window.removeEventListener("blur", quizGuards.onBlur);
  document.removeEventListener("contextmenu", quizGuards.block);
  document.removeEventListener("copy", quizGuards.block);
  document.removeEventListener("cut", quizGuards.block);
  document.removeEventListener("paste", quizGuards.block);
  quizGuards = null;
}
function registerQuizViolation(kind) {
  if (!quizRun || quizRun.submitted) return;
  quizRun.violations = (quizRun.violations || 0) + 1;
  const n = quizRun.violations;
  if (n >= 3) {
    toast("⚠️ تم رصد مغادرة صفحة الامتحان 3 مرات — سيتم تسليم الكويز تلقائياً");
    submitQuiz(true);
  } else {
    toast(`⚠️ تنبيه (${n}/3): مغادرة صفحة الامتحان أثناء الكويز قد تؤدي لتسليمه تلقائياً`);
  }
}
/* ---------------- external exams (Google Forms / any link) ----------------
 * Admin pastes a form link instead of building questions. Google Forms
 * (docs.google.com/forms/.../viewform) embeds inside the platform with
 * ?embedded=true; short links (forms.gle) and other sites may refuse
 * framing, so those open in a new tab. The result lives in the form
 * itself — the platform only records that the student finished. */
function normalizeExternalExamUrl(raw) {
  let text = String(raw || "").trim();
  const iframeSrc = text.match(/<iframe[^>]+src=["']([^"']+)["']/i);
  if (iframeSrc) text = iframeSrc[1].trim();
  if (!text) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) text = "https://" + text;
  let url;
  try { url = new URL(text); } catch { return null; }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.toLowerCase();
  const isGoogleForm = host === "forms.gle" ||
    (host === "docs.google.com" && url.pathname.startsWith("/forms/"));
  let embedUrl = "";
  if (host === "docs.google.com" && url.pathname.startsWith("/forms/")) {
    // An /edit link is the admin's editor — students need /viewform.
    url.pathname = url.pathname.replace(/\/(edit|viewform).*$/, "/viewform");
    embedUrl = url.origin + url.pathname + "?embedded=true";
    url.search = "";
  }
  return { url: url.href, embedUrl,
    provider: isGoogleForm ? "google_forms" : "external" };
}
const externalExamDone = (quiz) =>
  progress.get(`quiz_${quiz.id}`)?.completed === true;
function openExternalExam(quiz) {
  const info = normalizeExternalExamUrl(quiz.externalUrl || "");
  if (!info) { toast("⚠️ رابط الامتحان الخارجي غير صالح — تواصل مع الأدمن"); return; }
  const done = externalExamDone(quiz);
  const providerLabel = info.provider === "google_forms" ? "Google Forms" : "رابط خارجي";
  openModal(`<div class="quiz-shell external-exam">
    <div class="quiz-head"><h2>🔗 ${esc(quiz.title)}</h2>
      <span class="badge teal">${providerLabel}</span>
      ${done ? `<span class="badge teal">✅ تم تسجيله</span>` : ""}</div>
    ${quiz.description ? `<p class="quiz-meta">${esc(quiz.description)}</p>` : ""}
    <div class="notice">📝 ده امتحان خارجي — حلّه وسلّمه في النموذج نفسه،
      وبعد ما تخلص ارجع هنا واضغط «سجّل إني خلصت الامتحان» عشان تتسجل عندك ✅.
      نتيجتك بتظهر في النموذج/عند الأدمن، مش بتتحسب كنقاط داخل المنصة.</div>
    ${info.embedUrl
      ? `<iframe class="external-exam-frame" src="${esc(info.embedUrl)}"
           title="${esc(quiz.title)}" loading="lazy"
           referrerpolicy="no-referrer-when-downgrade"></iframe>
         <p class="quiz-meta">مش ظاهر النموذج؟ افتحه في تاب جديد من الزرار اللي تحت.</p>`
      : `<div class="empty"><span class="big">🔗</span>
           الامتحان ده بيفتح في تاب جديد (النوع ده من الروابط ما بيقبلش العرض جوه المنصة).</div>`}
    <div class="external-exam-actions">
      <a class="btn btn-ghost" href="${esc(info.url)}" target="_blank" rel="noopener noreferrer">
        ↗️ افتح الامتحان في تاب جديد</a>
      ${done
        ? `<button class="btn btn-emerald" disabled>✅ خلصت الامتحان — متسجل عندك</button>`
        : `<button class="btn btn-gold" data-action="external-exam-done"
             data-course="${quiz.courseId}" data-id="${quiz.id}">✅ سجّل إني خلصت الامتحان</button>`}
    </div></div>`, true);
}
async function markExternalExamDone(courseId, quizId, title = "") {
  if (canManageContent()) { toast("🛡️ معاينة فريق المنصة — الإنهاء لم يُحفظ"); return; }
  if (!user) { toast("⚠️ سجّل دخولك أولاً"); return; }
  const { doc, setDoc, serverTimestamp } = fb.api.fs;
  const lectureId = `quiz_${quizId}`;
  const docData = { uid: user.uid, courseId, lectureId, kind: "external_exam",
    quizId, quizTitle: title, positionSeconds: 0, percent: 100, completed: true };
  try {
    await setDoc(doc(fb.db, "progress", `${user.uid}_${courseId}_${lectureId}`),
      { ...docData, updatedAt: serverTimestamp() }, { merge: true });
    progress.set(lectureId, { ...docData, updatedAt: Date.now() });
    closeModal();
    toast("✅ تم تسجيل إنهاء الامتحان الخارجي");
    render();
  } catch (err) {
    toast(`⚠️ تعذر تسجيل الإنهاء (${err.message || "راجع الاتصال واشتراكك في الكورس"})`);
  }
}
async function openQuiz(quiz) {
  const questions = quiz.questions || [];
  if (!questions.length) {
    if (quiz.externalUrl) { openExternalExam(quiz); return; }
    toast("⚠️ هذا الكويز بدون أسئلة بعد"); return;
  }
  if (isAdmin) await ensureAdminEnrollment(quiz.courseId);
  // Max attempts: new quizzes default to 1 (set in the admin form); old
  // quizzes without the field stay unlimited so nothing already published breaks.
  const maxAttempts = quiz.maxAttempts ?? 0;
  if (!canManageContent() && maxAttempts > 0) {
    const used = attempts.filter((a) => a.quizId === quiz.id).length;
    if (used >= maxAttempts) {
      toast(`⚠️ استنفدت محاولات هذا الكويز (${used}/${maxAttempts}) — تواصل مع الأدمن`);
      return;
    }
  }
  // Shuffle question order and option order per attempt; grading maps back
  // through the saved order so the salted hashes still match.
  const order = shuffleArray(questions.map((_, i) => i));
  const optionOrder = questions.map((q) => shuffleArray((q.options || []).map((_, i) => i)));
  quizRun = { quiz, answers: Array(questions.length).fill(-1), timerId: null,
    endsAt: quiz.duration ? Date.now() + quiz.duration * 60000 : 0,
    order, optionOrder, violations: 0, startedAt: Date.now(), submitted: false };
  installQuizGuards();
  renderQuizRunner();
  if (quizRun.endsAt) {
    quizRun.timerId = setInterval(() => {
      const left = Math.max(0, Math.round((quizRun.endsAt - Date.now()) / 1000));
      const el = $("quiz-timer");
      if (el) el.textContent = `⏱️ ${fmtClock(left)}`;
      if (left <= 0) { clearInterval(quizRun.timerId); submitQuiz(true); }
    }, 1000);
  }
}
function renderQuizRunner(review = null) {
  const { quiz, answers } = quizRun;
  const questions = quiz.questions || [];
  // Display order is shuffled per attempt; data-q/data-opt always carry the
  // ORIGINAL indexes so grading against answerHashes stays correct.
  const order = quizRun.order || questions.map((_, i) => i);
  const optionOrder = quizRun.optionOrder || questions.map((q) => (q.options || []).map((_, i) => i));
  const maxAttempts = quiz.maxAttempts ?? 0;
  const answered = answers.filter((a) => a >= 0).length;
  openModal(`<div class="quiz-shell">
    <div class="quiz-head">
      <h2>⚡ ${esc(quiz.title)}</h2>
      ${quizRun.endsAt && !review ? `<span class="timer" id="quiz-timer">⏱️ ${fmtClock((quizRun.endsAt - Date.now()) / 1000)}</span>` : ""}
    </div>
    <p class="quiz-meta">${esc(quiz.description || "")}
      ${quiz.duration ? `• المدة ${quiz.duration} دقيقة` : ""} • ${questions.length} سؤال
      ${quiz.passScore ? `• النجاح من ${quiz.passScore}%` : ""}
      ${maxAttempts > 0 ? `• المحاولات المسموحة: ${maxAttempts}` : ""}</p>
    ${!review ? `<div class="quiz-progress" aria-live="polite"><div><b>تقدم إجاباتك</b><span id="quiz-answered">${answered} من ${questions.length} سؤال</span></div><div class="progressbar"><i id="quiz-answered-bar" style="width:${questions.length ? Math.round(answered / questions.length * 100) : 0}%"></i></div></div>
    <div class="notice quiz-guard">🛡️ نظام الامتحان مشدد: الأسئلة والاختيارات بترتيب عشوائي،
      والنسخ والكليك اليمين متعطلين، ومغادرة صفحة الامتحان 3 مرات بتسلّم الكويز تلقائياً.
      ${quizRun.violations ? `تنبيهاتك حتى الآن: ${quizRun.violations}/3` : ""}</div>` : ""}
    ${review ? `<div class="notice ${review.percent >= (quiz.passScore || 60) ? "teal" : "red"}" style="text-align:center">
      <b style="font-size:1.6rem">${review.score} / ${review.total} (${review.percent}%)</b><br>
      ${review.percent >= (quiz.passScore || 60) ? "🎉 أحسنت! اجتزت الكويز" : "💪 حاول مرة أخرى — راجع إجاباتك بالأسفل"}
      <br>تم حفظ نتيجتك وتظهر لك وللأدمن على كل الأجهزة.
      ${review.finalOnly ? "<br>🏆 هذا امتحان نهائي: الإجابات الصحيحة لا تظهر للطالب، والنتيجة فقط هي الظاهرة." : ""}</div>` : ""}
    ${review?.finalOnly ? `<div class="notice">🏆 الامتحان النهائي انتهى — نتيجتك محفوظة وستظهر للأدمن. لا يمكن مراجعة الأسئلة والإجابات في الامتحان النهائي.</div>`
    : order.map((i, d) => {
      const q = questions[i];
      return `
      <div class="qblock quiz-question">
        <h4><span class="q-num">${d + 1}</span><span>${esc(q.q)}</span></h4>
        ${optionOrder[i].map((j, k) => {
          const opt = (q.options || [])[j];
          let cls = answers[i] === j ? "sel" : "";
          // After submit (never during the exam) the student sees the
          // correct answer too — his choice marked ✅/❌, the right answer
          // marked "الإجابة الصحيحة".
          const correctIdx = (quiz.correctAnswers || [])[i];
          if (review) {
            if (answers[i] === j) cls = review.correct[i] ? "right" : "wrong";
            else if (j === correctIdx) cls = "right";
          }
          return `<div class="opt ${cls}" ${review ? "" : `data-action="quiz-opt" data-q="${i}" data-opt="${j}"`}>
            <span class="opt-letter">${"أبجد"[k] || k + 1}</span><span class="opt-text">${esc(opt)}</span>
            ${review && answers[i] === j ? `<span>${review.correct[i] ? "✅" : "❌"}</span>`
              : review && j === correctIdx ? `<span>✅ الإجابة الصحيحة</span>` : ""}
          </div>`;
        }).join("")}
        ${review && review.explanations?.[i]
          ? `<p style="color:var(--teal);line-height:1.9;margin-top:8px">💡 ${esc(review.explanations[i])}</p>` : ""}
      </div>`;}).join("")}
    <div class="quiz-submitbar">${review
      ? `<button class="btn btn-gold" data-action="close-modal">إغلاق</button>`
      : `<span id="quiz-remaining">${answered === questions.length ? "أجبت عن كل الأسئلة — جاهز للتسليم" : `باقي ${questions.length - answered} سؤال بدون إجابة`}</span><button class="btn btn-gold" data-action="quiz-submit">تسليم الكويز وتصحيحه</button>`}</div></div>`,
  true);
}
async function submitQuiz(auto = false) {
  if (!quizRun || quizRun.submitted) return;
  const { quiz, answers } = quizRun;
  if (quizRun.timerId) clearInterval(quizRun.timerId);
  if (!auto && answers.includes(-1) &&
      !confirm("فيه أسئلة بدون إجابة — تسليم الكويز على كده؟")) {
    if (quizRun.endsAt) openQuizKeepTimer();
    return;
  }
  quizRun.submitted = true;
  removeQuizGuards();
  try {
    const correct = [];
    let score = 0;
    for (let i = 0; i < answers.length; i++) {
      const hash = await sha256Hex(`${quiz.answerSalt}:${quiz.id}:${i}:${answers[i]}`);
      const ok = hash === (quiz.answerHashes || [])[i];
      correct.push(ok);
      if (ok) score++;
    }
    const total = answers.length;
    const percent = total ? Math.round((score / total) * 100) : 0;
    // Staff preview: show the result locally only. Never save an attempt
    // or points for an admin/moderator — they are not students here.
    if (canManageContent()) {
      renderQuizRunner({ score, total, percent, correct, explanations: [],
        finalOnly: quiz.isFinal });
      toast("🛡️ معاينة فريق المنصة — النتيجة لم تُحفظ");
      return;
    }
    const { collection, addDoc, serverTimestamp } = fb.api.fs;
    await addDoc(collection(fb.db, "quizAttempts"), {
      uid: user.uid, quizId: quiz.id, courseId: quiz.courseId, quizTitle: quiz.title,
      score, total, percent, answers, correct,
      // Snapshot of questions + correct answers at submit time, so the admin
      // can review/re-grade this attempt even if the quiz is later edited.
      qSnapshot: (quiz.questions || []).map((q, i) => ({
        q: q.q, options: q.options || [],
        correct: (quiz.correctAnswers || [])[i] ?? -1,
      })),
      gradedBy: "spark_hash",
      violations: quizRun.violations || 0, autoSubmitted: auto,
      durationSeconds: Math.round((Date.now() - (quizRun.startedAt || Date.now())) / 1000),
      createdAt: serverTimestamp(),
    });
    attempts.unshift({ quizId: quiz.id, quizTitle: quiz.title, score, total, percent,
      courseId: quiz.courseId, createdAt: Date.now() });
    await syncLeaderboard().catch(() => {});
    if (quiz.isFinal) {
      renderQuizRunner({ score, total, percent, correct, explanations: [], finalOnly: true });
    } else {
      renderQuizRunner({ score, total, percent, correct, explanations: [] });
    }
    toast(auto ? "⏱️ انتهى الوقت — تم تسليم الكويز وتصحيحه" : "⚡ تم تصحيح الكويز وحفظ نتيجتك");
  } catch (err) { toast(`⚠️ ${err.message || "تعذر تسليم الكويز"}`); }
}
function openQuizKeepTimer() { /* timer continues via existing interval */ }

/* ---------------- views ---------------- */
function renderNav() {
  const items = [["home", "🏠 الرئيسية", "#/"]];
  if (user) {
    items.push(["courses", "📚 الكورسات", "#/courses"],
      ["dashboard", "🎓 لوحتي", "#/dashboard"],
      ["leaderboard", "🏆 ترتيب المتفوقين", "#/leaderboard"],
      ["notifications", `🔔 الإشعارات${notifications.length ? ` (${notifications.length})` : ""}`, "#/notifications"]);
    if (isAdmin || isModerator) items.push(["admin", isAdmin ? "👑 لوحة الأدمن" : "🛡️ لوحة الإشراف", "#/admin"]);
    items.push(["logout", "🚪 خروج", ""]);
  } else {
    items.push(["login", "🔐 تسجيل الدخول", ""], ["register", "🎓 حساب طالب جديد", ""]);
  }
  $("main-nav").innerHTML = items.map(([name, label, hash]) =>
    `<button data-action="nav" data-nav="${name}" data-hash="${hash}"
       class="${route.name === name || (name === "home" && route.name === "home") ? "active" : ""}">${label}</button>`
  ).join("");
  const ha = $("header-auth");
  if (ha) ha.innerHTML = user
    ? `<button class="btn btn-ghost btn-sm" data-action="nav" data-nav="dashboard" data-hash="#/dashboard">لوحتي</button>
       <button class="btn btn-gold btn-sm" data-action="nav" data-nav="logout" data-hash="">خروج</button>`
    : `<button class="btn btn-ghost btn-sm" data-action="auth" data-tab="login">تسجيل الدخول</button>
       <button class="btn btn-gold btn-sm" data-action="auth" data-tab="register">حساب جديد</button>`;
}

function courseCard(course) {
  const access = hasAccess(course);
  const enrolled = enrollments.has(course.id);
  return `<article class="card">
    <div class="course-cover">
      ${course.coverImage
        ? `<img loading="lazy" decoding="async" class="cover-img" src="${course.coverImage}" alt="${esc(course.title)}">`
        : `<img src="./assets/teryaq-logo-320.jpg" width="172" height="172" loading="lazy" decoding="async" alt="منصة ترياق">`}
      <span class="cover-badge badge">${esc(course.badge || "ترياق")}</span>
      ${course.price
        ? `<span class="cover-price">${course.price} <small>جنيه</small></span>`
        : `<span class="cover-price free">مجاني</span>`}
    </div>
    <div class="cbody">
    ${course.accessType === "open"
      ? `<span class="badge open">مفتوح للجميع</span>`
      : enrolled || canManageContent()
        ? `<span class="badge teal">${isModerator ? "🛡️ صلاحية مشرف" : "✅ مفعّل على حسابك"}</span>`
        : `<span class="badge lock">🔒 بكود تفعيل</span>`}
    ${canManageContent() && course.published !== true ? `<span class="badge lock">غير منشور</span>` : ""}
    <h3>${esc(course.title)}</h3>
    <p class="clamp">${esc(course.description || "")}</p>
    <div class="card-meta">
      <span>🎬 محاضرات وملفات</span><span>⚡ كويزات</span>
      <span>📈 تقدم محفوظ</span>
    </div>
    <div class="price-row">
      ${course.price ? `<span class="course-price">${course.price} <small>جنيه</small></span>`
        : `<span class="badge teal">كورس مجاني</span>`}
      <span class="price-arrow" aria-hidden="true">←</span>
    </div>
    <div class="foot">
      ${access
        ? `<button class="btn btn-gold btn-sm" data-action="open-course" data-id="${course.id}">دخول الكورس ←</button>`
        : `${course.price
            ? `<button class="btn btn-emerald btn-sm" data-action="pay-subscribe" data-kind="course"
                 data-id="${course.id}" data-course="${course.id}">اشترك الآن — ${course.price} جنيه</button>`
            : ""}
           <button class="btn btn-ghost btn-sm" data-action="redeem" data-id="${course.id}">🔑 تفعيل بكود</button>
           <button class="btn btn-ghost btn-sm" data-action="open-course" data-id="${course.id}">معاينة</button>`}
    </div>
    </div>
  </article>`;
}

const LANDING_CATEGORIES = [
  ["🩺", "الصيدلة السريرية", "حالات عملية وتعامل مع المرضى"],
  ["💊", "علم الأدوية", "Pharmacology بفهم وربط"],
  ["⚗️", "الكيمياء الدوائية", "تركيب وتصميم الأدوية"],
  ["🧪", "الصيدلة التطبيقية", "تحضير وتركيبات صيدلانية"],
  ["🛡️", "السموم", "Toxicology والتعامل مع الحالات"],
  ["📋", "الامتحانات", "مراجعات وكويزات قبل الامتحان"],
];

function viewHome() {
  const loadingStats = sessionLoading && !coreReady;
  const myCount = enrollments.size;
  const doneCount = completedLectures([...progress.values()]);
  const featured = courses.slice(0, 8);
  return `
  <section class="hero hero-split">
    <div class="hero-copy">
      <span class="hero-eyebrow">🎓 منصة عربية متخصصة في التعليم الصيدلاني</span>
      <h1>طوّر مستقبلك في<br><span class="hl-keyword">الصيدلة</span></h1>
      <p>منصة ترياق بتساعدك تذاكر صح، تختار كورساتك، وتوصل لأعلى درجاتك في كلية الصيدلة بمحاضرات وملفات وكويزات وتقدم محفوظ على كل أجهزتك.</p>
      <div class="cta">
        ${user
          ? `<button class="btn btn-gold hero-cta" data-action="nav" data-nav="courses" data-hash="#/courses">📚 استكشف الكورسات ←</button>`
          : `<button class="btn btn-gold hero-cta" data-action="auth" data-tab="register">🎓 ابدأ مجانًا ←</button>`}
        <button class="btn btn-ghost hero-cta share-hero-btn" type="button" data-action="share-platform"><span class="ui-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg></span>مشاركة المنصة</button>
      </div>
      <div class="stats hero-stats">
        <div class="stat"><b>${user && !loadingStats ? courses.length : "—"}</b><span>كورس متاح</span></div>
        ${isAdmin
          ? `<div class="stat"><b>${loadingStats ? "—" : courses.length}</b><span>كورس في المنصة</span></div>`
          : `<div class="stat"><b>${user && !loadingStats ? myCount : "—"}</b><span>كورس مفعّل عندك</span></div>
             <div class="stat"><b>${user && !loadingStats ? doneCount : "—"}</b><span>محاضرة مكتملة</span></div>
             <div class="stat"><b>${user && !loadingStats ? attempts.length : "—"}</b><span>كويز تم حله</span></div>`}
      </div>
    </div>
    <div class="hero-visual" aria-hidden="true">
      <div class="logo-orbit">
        <span class="orbit-ring r1"></span><span class="orbit-ring r2"></span>
        <span class="spark s1"></span><span class="spark s2"></span>
        <span class="spark s3"></span><span class="spark s4"></span>
        <img class="logo" src="./assets/teryaq-logo-320.jpg" srcset="./assets/teryaq-logo-320.jpg 320w, ./assets/teryaq-logo.jpg 640w" sizes="(max-width:640px) 210px, 240px" width="320" height="320" decoding="async" alt="">
      </div>
      <div class="hero-chip chip-a"><span class="chip-ic">📈</span><span><b>متابعة تقدمك</b><small>محفوظ على كل أجهزتك</small></span></div>
      <div class="hero-chip chip-b"><span class="chip-ic">💊</span><span><b>محتوى عملي وتطبيقي</b><small>محاضرات وملفات وكويزات</small></span></div>
      <div class="hero-chip chip-c"><span class="chip-ic">🏆</span><span><b>ترتيب المتفوقين</b><small>نافس واجمع النقاط</small></span></div>
    </div>
  </section>
  ${user && user.email === ADMIN_EMAIL && !user.emailVerified
    ? `<div class="notice" style="margin-top:26px">👑 <b>حساب الأدمن:</b> أكّد بريدك الإلكتروني من رابط التأكيد
       الذي أرسلناه إلى ${esc(ADMIN_EMAIL)}، ثم سجّل خروج ودخول لفتح لوحة الأدمن وصلاحيات الرفع والإدارة.
       <button class="btn btn-gold btn-sm" data-action="resend-verify" style="margin-inline-start:10px">إعادة إرسال رابط التأكيد</button></div>` : ""}
  <section class="section band band-white landing-cats">
    <div class="section-head"><div>
      <span class="badge">المواد</span>
      <h2>تصفح حسب <span class="accent">المادة</span></h2>
    </div></div>
    <div class="carousel-wrap">
      <button class="car-btn prev" data-action="car-scroll" data-target="subjects-carousel" data-dir="1" aria-label="السابق">›</button>
      <div class="carousel subject-carousel" id="subjects-carousel">
      ${LANDING_CATEGORIES.map(([ic, name, desc], i) => `
        <button class="subject-card tone-${i % 3}" data-action="nav" data-nav="courses" data-hash="#/courses">
          <span class="subject-ic">${ic}</span>
          <b>${esc(name)}</b><small>${esc(desc)}</small>
          <span class="subject-go">تصفح الكورسات ←</span>
        </button>`).join("")}
      </div>
      <button class="car-btn next" data-action="car-scroll" data-target="subjects-carousel" data-dir="-1" aria-label="التالي">‹</button>
    </div>
  </section>
  <section class="section band band-blue">
    <div class="section-head">
      <div>
        <span class="badge">كورسات مميزة</span>
        <h2>تصفح أفضل <span class="accent">الكورسات</span></h2>
        <p class="sub">اختر من مجموعة كورسات مصممة بعناية لتغطي جميع جوانب الصيدلة.</p>
      </div>
      <button class="btn btn-ghost btn-sm" data-action="nav" data-nav="courses" data-hash="#/courses">عرض الكل ←</button>
    </div>
    ${featured.length
      ? `<div class="carousel-wrap">
      <button class="car-btn prev" data-action="car-scroll" data-target="courses-carousel" data-dir="1" aria-label="السابق">›</button>
      <div class="carousel course-carousel" id="courses-carousel">${featured.map(courseCard).join("")}</div>
      <button class="car-btn next" data-action="car-scroll" data-target="courses-carousel" data-dir="-1" aria-label="التالي">‹</button>
    </div>`
      : `<div class="carousel-wrap">
      <button class="car-btn prev" data-action="car-scroll" data-target="courses-carousel" data-dir="1" aria-label="السابق">›</button>
      <div class="carousel course-carousel" id="courses-carousel">
          ${LANDING_CATEGORIES.slice(0, 4).map(([ic, name, desc], i) => `
          <article class="card showcase-card">
            <div class="course-cover showcase-cover">
              <span class="showcase-ic">${ic}</span>
              ${i === 0 ? `<span class="cover-badge badge">الأكثر طلبًا</span>` : ""}
            </div>
            <div class="cbody">
              <span class="badge teal">${esc(name)}</span>
              <h3>${esc(name)}</h3>
              <p class="clamp">${esc(desc)} — محاضرات وملفات وكويزات داخل المنصة.</p>
              <div class="card-meta"><span>🎬 محاضرات</span><span>⚡ كويزات</span><span>📈 تقدم محفوظ</span></div>
              <div class="price-row"><span class="badge">الأسعار داخل المنصة</span><span class="price-arrow" aria-hidden="true">←</span></div>
              <div class="foot">
                ${user
                  ? `<button class="btn btn-gold btn-sm" data-action="nav" data-nav="courses" data-hash="#/courses">تصفح الكورسات ←</button>`
                  : `<button class="btn btn-gold btn-sm" data-action="auth" data-tab="register">سجّل وابدأ ←</button>`}
              </div>
            </div>
          </article>`).join("")}
      </div>
      <button class="car-btn next" data-action="car-scroll" data-target="courses-carousel" data-dir="-1" aria-label="التالي">‹</button>
    </div>
        <p class="sub" style="margin-top:14px">${user
          ? "لا توجد كورسات منشورة بعد — قريباً بإذن الله."
          : "سجّل حسابك عشان تشوف الكورسات المتاحة وأسعارها وتفعّل اشتراكك."}</p>`}
  </section>
  ${user ? `
  <section class="section band band-white">
    <h2>🔑 تفعيل كورس <span class="accent">بكود الاشتراك</span></h2>
    <p class="sub">استلمت كود تفعيل؟ فعّله هنا وسيُفتح الكورس على حسابك في كل أجهزتك.</p>
    <div class="panel toolbar" style="margin:0">
      <div class="grow"><input id="home-redeem-code" class="searchbox"
        placeholder="PH-XXXXX-XXXXX-XXXXX-XXXXX" style="font-family:monospace"></div>
      <button class="btn btn-gold" data-action="home-redeem">تفعيل الكورس</button>
    </div>
  </section>
  <section class="section band band-blue">
    <div class="section-head">
      <div><span class="badge">باقات</span>
      <h2>باقات <span class="accent">المحاضرات</span></h2>
      <p class="sub">اشترك في اللي يناسبك: محاضرة واحدة أو مجموعة محاضرات.</p></div>
    </div>
    ${homePackages.length ? `<div class="cards featured-grid">${homePackages.slice(0, 6).map((p) => {
      const cover = p.coverImage || "";
      return `<article class="card">
      <div class="course-cover">
        ${cover ? `<img loading="lazy" decoding="async" class="cover-img" src="${cover}" alt="${esc(p.title)}">`
          : `<img src="./assets/teryaq-logo-320.jpg" width="172" height="172" loading="lazy" decoding="async" alt="منصة ترياق">`}
        <span class="cover-badge badge">📦 باقة</span>
      </div>
      <div class="cbody">
      <span class="badge teal">باقة محاضرات</span>
      <h3>${esc(p.title)}</h3>
      <div class="card-meta"><span>🎬 ${(p.lectureIds || []).length} محاضرة</span><span>📈 تقدم محفوظ</span></div>
      <div class="price-row">
        ${p.price ? `<span class="course-price">${p.price} <small>جنيه</small></span>` : `<span class="badge teal">مجانية</span>`}
        <span class="price-arrow" aria-hidden="true">←</span>
      </div>
      <div class="foot">
        ${p.price
          ? `<button class="btn btn-emerald btn-sm" data-action="pay-subscribe" data-kind="package"
              data-id="${p.id}" data-course="${p.courseId}">💳 اشترك — ${p.price} جنيه</button>`
          : `<button class="btn btn-emerald btn-sm" data-action="free-package"
              data-id="${p.id}" data-course="${p.courseId}">✅ فعّل الباقة مجاناً</button>`}
        <button class="btn btn-ghost btn-sm" data-action="open-course" data-id="${p.courseId}">معاينة الكورس</button>
      </div>
      </div>
    </article>`;}).join("")}</div>`
      : `<div class="empty"><span class="big">📦</span>لا يوجد باقات حاليا.</div>`}
  </section>` : ""}
  <section class="section band band-deep steps-band">
    <div class="section-head"><div>
      <span class="badge">إزاي بنشتغل</span>
      <h2>إزاي <span class="accent">منصة ترياق</span> بتشتغل؟</h2>
      <p class="sub">خمس خطوات بس تفصلك عن التفوق.</p>
    </div></div>
    <div class="steps">
      <div class="step"><div class="num">1</div><b>اختار كورسك</b><p>تصفح كورسات المنصة واختار اللي محتاجه.</p></div>
      <div class="step"><div class="num">2</div><b>فعّل اشتراكك</b><p>بكود تفعيل أو بالدفع — إنستا باي أو فودافون كاش.</p></div>
      <div class="step"><div class="num">3</div><b>ذاكر واتمرّن</b><p>شاهد المحاضرات داخل المنصة وحل الكويزات.</p></div>
      <div class="step"><div class="num">4</div><b>تابع تقدمك</b><p>تقدمك محفوظ ومتزامن على كل أجهزتك.</p></div>
      <div class="step"><div class="num">5</div><b>اسأل ونافس</b><p>اسأل تحت كل محاضرة ونافس في ترتيب المتفوقين.</p></div>
    </div>
  </section>
  <section class="section band band-white pro-pricing">
    <div class="section-head"><div>
      <span class="badge">خطط الاشتراك</span>
      <h2>خطط مرنة <span class="accent">تناسب الجميع</span></h2>
      <p class="sub">ادفع على قد احتياجك — محاضرة، باقة، أو الكورس كامل. الأسعار ظاهرة على كل كورس وباقة داخل المنصة.</p>
    </div></div>
    <div class="cards pricing-grid">
      <article class="card pro-plan"><span class="badge">الأساسية</span><h3>اشتراك محاضرة</h3>
        <p>محتاج محاضرة بعينها قبل الامتحان؟ فعّلها لوحدها من غير ما تشتري الكورس كله.</p>
        <ul class="plan-feats"><li>محاضرة واحدة من اختيارك</li><li>ملفات المحاضرة</li><li>تقدم محفوظ على حسابك</li></ul>
        <div class="foot"><button class="btn btn-ghost btn-sm" data-action="nav" data-nav="courses" data-hash="#/courses">تصفح المحاضرات</button></div></article>
      <article class="card pro-plan pro-plan-hot"><span class="badge">الأكثر اختيارًا</span><h3>باقة محاضرات</h3>
        <p>مجموعة محاضرات مترابطة بسعر أوفر من شراء كل محاضرة لوحدها، مع ملفاتها وكويزاتها.</p>
        <ul class="plan-feats"><li>مجموعة محاضرات مترابطة</li><li>ملفات وكويزات الباقة</li><li>سعر أوفر من المحاضرة الواحدة</li></ul>
        <div class="foot"><button class="btn btn-gold btn-sm" data-action="nav" data-nav="courses" data-hash="#/courses">شوف الباقات</button></div></article>
      <article class="card pro-plan"><span class="badge teal">القيمة الكاملة</span><h3>الكورس كامل</h3>
        <p>كل المحاضرات والملفات والكويزات والامتحانات، وتقدمك محفوظ ومتزامن على كل أجهزتك.</p>
        <ul class="plan-feats"><li>كل محاضرات الكورس</li><li>ملفات وكويزات وامتحانات</li><li>أسئلة تحت كل محاضرة</li></ul>
        <div class="foot"><button class="btn btn-emerald btn-sm" data-action="nav" data-nav="courses" data-hash="#/courses">تصفح الكورسات</button></div></article>
    </div>
    <p class="sub" style="margin-top:14px">الدفع إنستا باي أو فودافون كاش على رقم <b dir="ltr">${CONTACT_PHONE}</b>
      <button class="btn btn-ghost btn-sm" data-action="copy-payment-number" data-number="${CONTACT_PHONE}">📋 نسخ الرقم</button>،
      أو فعّل بكود اشتراك — والتفعيل بيوصلك على حسابك مباشرة.</p>
  </section>
  <section class="section band band-blue pro-faq">
    <div class="section-head"><div>
      <span class="badge">الأسئلة الشائعة</span>
      <h2>أسئلة <span class="accent">شائعة</span></h2>
    </div></div>
    <details><summary>المحاضرات بتشتغل فين؟</summary><p>جوه المنصة مباشرة، سواء كانت مرفوعة عليها أو برابط يوتيوب خاص أو جوجل درايف — من غير ما تخرج لتطبيق تاني.</p></details>
    <details><summary>تقدمي بيتحفظ؟</summary><p>أيوه، تقدمك في المحاضرات ونتائج الكويزات محفوظة على حسابك ومتزامنة على كل أجهزتك.</p></details>
    <details><summary>أفعّل اشتراكي إزاي؟</summary><p>بكود تفعيل من خانة التفعيل في الرئيسية، أو بالدفع إنستا باي / فودافون كاش من صفحة الكورس.</p></details>
    <details><summary>أقدر أجرب قبل ما أشتري؟</summary><p>الكورسات المفتوحة متاحة مباشرة، وأي كورس مقفول تقدر تشوف محتواه وعناوين محاضراته قبل الاشتراك.</p></details>
  </section>
  <section class="section band band-white" id="contact">
    <div class="section-head"><div>
      <span class="badge">تواصل معنا</span>
      <h2>تواصل <span class="accent">معنا</span></h2>
    </div></div>
    <div class="panel contact-panel">
      <div>
        <h3>محتاج مساعدة في الاشتراك أو التفعيل؟</h3>
        <p>كلمنا أو ابعتلنا واتساب على <b dir="ltr">${CONTACT_PHONE}</b>،
           وهو نفس رقم الدفع فودافون كاش وInstaPay.</p>
      </div>
      <div class="contact-actions">
        <a class="btn btn-gold" href="tel:+${CONTACT_PHONE_INTL}">📞 اتصال ${CONTACT_PHONE}</a>
        <a class="btn btn-emerald" href="https://wa.me/${CONTACT_PHONE_INTL}" target="_blank" rel="noopener">💬 واتساب</a>
        <button class="btn btn-ghost" data-action="copy-payment-number" data-number="${CONTACT_PHONE}">📋 نسخ الرقم</button>
      </div>
    </div>
    <div class="cta-banner">
      <div><h3>جاهز تبدأ رحلتك في الصيدلة؟</h3>
      <p>انضم لطلاب ترياق وطوّر مهاراتك من النهاردة.</p></div>
      ${user
        ? `<button class="btn btn-gold" data-action="nav" data-nav="courses" data-hash="#/courses">استكشف الكورسات ←</button>`
        : `<button class="btn btn-gold" data-action="auth" data-tab="register">سجّل الآن مجانًا ←</button>`}
    </div>
  </section>`;
}

function viewCourses() {
  const q = catalogFilter.q.trim().toLowerCase();
  let list = courses.filter((c) =>
    (!q || (c.title + " " + (c.description || "") + " " + (c.badge || "")).toLowerCase().includes(q)) &&
    (catalogFilter.mode === "all" ||
      (catalogFilter.mode === "mine" && enrollments.has(c.id)) ||
      (catalogFilter.mode === "open" && c.accessType === "open") ||
      (catalogFilter.mode === "locked" && c.accessType !== "open" && !enrollments.has(c.id))));
  return `
  <section class="section" style="margin-top:26px">
    <h2>📚 كل <span class="accent">الكورسات</span></h2>
    <p class="sub">ابحث وفلتر، وفعّل كورسك بكود الاشتراك.</p>
    <div class="toolbar">
      <div class="grow"><input id="catalog-search" class="searchbox" placeholder="ابحث عن كورس..."
        value="${esc(catalogFilter.q)}"></div>
      <button class="btn btn-gold" data-action="redeem" data-id="">🔑 تفعيل بكود</button>
    </div>
    <div class="tabs">
      ${[["all", "الكل"], ["mine", "كورساتي المفعّلة"], ["open", "المفتوحة"], ["locked", "بكود تفعيل"]]
        .map(([m, label]) => `<button data-action="catalog-filter" data-mode="${m}"
          class="${catalogFilter.mode === m ? "active" : ""}">${label}</button>`).join("")}
    </div>
    ${list.length ? `<div class="cards">${list.map(courseCard).join("")}</div>`
      : `<div class="empty"><span class="big">🔍</span>لا توجد كورسات مطابقة.</div>`}
  </section>`;
}

function dashboardShellHTML() {
  const name = profile?.name || user?.displayName || user?.email || "طالب";
  return `
  <section class="section student-shell student-welcome" style="margin-top:26px">
    <h2>🎓 أهلاً، <span class="accent">${esc(name)}</span></h2>
    <p class="sub">${esc(user?.email || "")} • جارٍ تحميل كورساتك وتقدمك…</p>
  </section>
  ${skeletonHTML("page")}`;
}
/* Warm course contents (for progress %) behind the already-open dashboard,
 * a few at a time, then repaint once. Never blocks first paint. */
function warmDashboardContent(myCourses) {
  const missing = myCourses.filter((c) => !contentCache.has(c.id));
  if (!missing.length) return;
  const key = `${user?.uid || ""}:${missing.map((c) => c.id).join(",")}`;
  if (dashboardWarmKey === key) return;
  dashboardWarmKey = key;
  const seq = sessionSeq;
  (async () => {
    let i = 0;
    const worker = async () => {
      while (i < missing.length && seq === sessionSeq)
        await loadCourseContent(missing[i++].id).catch(() => {});
    };
    await Promise.all([worker(), worker(), worker()]);
    if (seq === sessionSeq && route.name === "dashboard" &&
        !$("modal").classList.contains("open"))
      render({ preserveScroll: true });
  })().catch(() => {});
}
async function viewDashboard() {
  if (sessionLoading && !coreReady) return dashboardShellHTML();
  const myCourses = courses.filter((c) => enrollments.has(c.id) || canManageContent());
  const continueRows = [...progress.values()]
    .filter((p) => !p.completed && p.positionSeconds > 5)
    .sort((a, b) => tsMs(b.updatedAt) - tsMs(a.updatedAt)).slice(0, 5);
  // Only the courses the student actually stopped in are needed for the
  // "continue" rows — load those in parallel. Previously EVERY course's
  // lectures/files/quizzes loaded one course after another before the
  // dashboard could paint (worst for the admin, who "has" all courses).
  const continueCourseIds = [...new Set(continueRows.map((p) => p.courseId).filter(Boolean))];
  const lectureTitle = new Map();
  await Promise.all(continueCourseIds.map(async (courseId) => {
    const course = courseById(courseId);
    if (!course) return;
    const content = await loadCourseContent(courseId).catch(() => ({ lectures: [] }));
    for (const l of content.lectures) lectureTitle.set(l.id, { lecture: l, course });
  }));
  warmDashboardContent(myCourses);
  const doneCount = completedLectures([...progress.values()]);
  const avgQuiz = attempts.length
    ? Math.round(attempts.reduce((s, a) => s + (a.percent || 0), 0) / attempts.length) : 0;
  return `
  <section class="section student-shell student-welcome" style="margin-top:26px">
    <h2>🎓 أهلاً، <span class="accent">${esc(profile?.name || user.email)}</span></h2>
    <p class="sub">${esc(user.email)}${profile?.acuId ? ` • الرقم الجامعي: ${esc(profile.acuId)}` : ""}
      ${isAdmin ? " • 👑 أدمن المنصة" : isModerator ? " • 🛡️ مشرف محتوى" : ""}</p>
    <p style="margin:6px 0 14px">${pushButton()}</p>
    ${canManageContent()
      ? `<div class="stats student-stats">
          <div class="stat"><b>${courses.length}</b><span>كورس في المنصة</span></div>
          <div class="stat"><b>${isAdmin ? "👑" : "🛡️"}</b><span>${isAdmin ? "أدمن المنصة" : "مشرف محتوى"} — تقدر تضيف وتعدّل محتوى الكورسات والامتحانات</span></div>
        </div>
        <p class="sub">افتح أي كورس أو محاضرة أو كويز للمعاينة في أي وقت،
          ومعاينتك لا تُحفظ كتقدم ولا تظهر في ترتيب المتفوقين.</p>`
      : `<div class="stats student-stats">
          <div class="stat"><b>${myCourses.length}</b><span>كورس مفعّل</span></div>
          <div class="stat"><b>${doneCount}</b><span>محاضرة مكتملة</span></div>
          <div class="stat"><b>${attempts.length}</b><span>محاولة كويز</span></div>
          <div class="stat"><b>${avgQuiz}%</b><span>متوسط درجاتك</span></div>
        </div>`}
  </section>
  ${continueRows.length ? `
  <section class="section student-shell">
    <h2>▶️ أكمل <span class="accent">من حيث توقفت</span></h2>
    <div class="list" style="margin-top:14px">
      ${continueRows.map((p) => {
        const hit = lectureTitle.get(p.lectureId);
        if (!hit) return "";
        return `<div class="row continue-row"><div class="ic">🎬</div>
          <div class="meta"><b>${esc(hit.lecture.title)}</b>
            <span>${esc(hit.course.title)} • توقفت عند ${fmtClock(p.positionSeconds)} • ${p.percent || 0}%</span>
            <div class="progressbar"><i style="width:${p.percent || 0}%"></i></div></div>
          <button class="btn btn-gold btn-sm" data-action="play-lecture"
            data-course="${hit.course.id}" data-id="${hit.lecture.id}">▶️ استكمال</button></div>`;
      }).join("")}
    </div>
  </section>` : ""}
  <section class="section student-shell">
    <h2>📚 كورساتي</h2>
    ${myCourses.length ? `<div class="cards" style="margin-top:14px">${myCourses.map((c) => {
        const content = contentCache.get(c.id);
        const pct = courseProgressPct(c.id, content?.lectures);
        const pctLabel = content ? `${pct}%` : "…";
        return `<article class="card my-course-card">
          <div class="my-course-top"><span class="badge">${esc(c.badge || "ترياق")}</span><span class="progress-pct">${pctLabel}</span></div>
          <h3>${esc(c.title)}</h3><p class="clamp">${esc(c.description || "")}</p>
          <div class="progressbar"><i style="width:${content ? pct : 0}%"></i></div>
          <p class="progress-label">إنجاز المحاضرات: ${pctLabel}</p>
          <div class="foot"><button class="btn btn-gold btn-sm" data-action="open-course"
            data-id="${c.id}">دخول الكورس ←</button></div></article>`;
      }).join("")}</div>`
      : `<div class="empty"><span class="big">🎓</span>لسه ما فعّلتش أي كورس.
         <br><button class="btn btn-gold" data-action="redeem" data-id="" style="margin-top:12px">🔑 تفعيل بكود</button></div>`}
  </section>
  <section class="section student-shell">
    <h2>⚡ نتائج <span class="accent">الكويزات</span></h2>
    ${attempts.length ? `<div class="panel tablewrap attempts-table" style="margin-top:14px"><table>
      <tr><th>الكويز</th><th>الدرجة</th><th>النسبة</th><th>التاريخ</th></tr>
      ${attempts.slice(0, 50).map((a) => `<tr><td>${esc(a.quizTitle || "كويز")}</td>
        <td>${a.score} / ${a.total}</td><td>${a.percent}%</td><td>${fmtDate(a.createdAt)}</td></tr>`).join("")}
      </table></div>`
      : `<div class="empty"><span class="big">⚡</span>لم تحل أي كويز بعد.</div>`}
  </section>`;
}

async function viewCourse(courseId) {
  const course = courseById(courseId);
  if (!course) return `<div class="empty"><span class="big">📚</span>الكورس غير موجود.
    <br><a href="#/courses">عودة للكورسات</a></div>`;
  const access = hasAccess(course);
  let content = { lectures: [], files: [], quizzes: [] };  const packagesPromise = queryDocs("packages", [fb.api.fs.where("courseId", "==", course.id)]).catch(() => []);
  if (access) {
    if (isAdmin) await ensureAdminEnrollment(course.id);
    if (course.accessType === "open" && !enrollments.has(course.id) && !canManageContent()) {
      await enrollOpenCourse(course).catch(() => {});
    }
    content = await loadCourseContent(course.id).catch(() => content);
  } else {
    // Locked course = preview mode: show ALL content titles (lectures,
    // files, quizzes) with locks so the student can see what's inside,
    // but nothing opens until he subscribes.
    content = await loadCourseContent(course.id).catch(() => content);
  }
  const summaries = content.files.filter((f) => (f.category || "") === "ملخص");
  const regularFiles = content.files.filter((f) => (f.category || "") !== "ملخص");
  const pct = courseProgressPct(course.id, content.lectures);
  const packages = await packagesPromise; if(false) await queryDocs("packages",
    [fb.api.fs.where("courseId", "==", course.id)]).catch(() => []);
  const tabBtn = (id, label, count) => `<button data-action="course-tab" data-tab="${id}"
    class="${courseTab === id ? "active" : ""}">${label}<span class="tab-count">${count}</span></button>`;
  const packagesHtml = packages.length && !access ? `<div class="panel" style="margin-bottom:18px">
    <h3 style="margin-bottom:10px">📦 باقات المحاضرات — اشترك في اللي يناسبك</h3>
    ${packages.map((p) => {
      const owned = (p.lectureIds || []).every((id) => lectureEnrollments.has(id));
      return `<div class="row"><div class="ic">📦</div>
        <div class="meta"><b>${esc(p.title)}</b>
          <span>${(p.lectureIds || []).length} محاضرة • ${p.price || 0} جنيه
          ${owned ? " • ✅ مفعّلة عندك" : ""}</span></div>
        ${owned ? "" : `<button class="btn btn-emerald btn-sm" data-action="pay-subscribe"
          data-kind="package" data-id="${p.id}" data-course="${course.id}">
          💳 اشترك — ${p.price || 0} جنيه</button>`}
      </div>`;}).join("")}</div>` : "";
  let body = "";
  if (!access && courseTab !== "lectures") {
    body = `<div class="empty"><span class="big">🔒</span>
      هذا الكورس مغلق — فعّله بكود الاشتراك أو اشترك بالدفع ليُفتح على حسابك.
      <br><button class="btn btn-gold" data-action="redeem" data-id="${course.id}"
        style="margin-top:14px">🔑 تفعيل بكود</button>
      <button class="btn btn-emerald" data-action="pay-subscribe" data-kind="course"
        data-id="${course.id}" data-course="${course.id}" style="margin-top:14px">💳 اشترك بالدفع${course.price ? ` — ${course.price} جنيه` : ""}</button></div>`;
  } else if (courseTab === "lectures") {
    body = content.lectures.length ? `<div class="list lecture-list">${content.lectures.map((l, lectureIndex) => {
      const p = progress.get(l.id);
      const ok = hasLectureAccess(l, course);
      const chapterOk = l.chapter && chapterEnrollments.has(`${course.id}::${l.chapter}`);
      return `<div class="row lecture-row ${p?.completed ? "is-done" : ok ? "" : "is-locked"}"><div class="ic lecture-index">${p?.completed ? "✅" : lectureIndex + 1}</div>
        <div class="meta"><b>${esc(l.title)}</b>
          <span>${esc(l.chapter || "")}${l.duration ? ` • ⏱️ ${esc(l.duration)}` : ""}
          ${p?.completed ? " • ✅ مكتملة" : p ? ` • تقدمك ${p.percent || 0}%` : ""}
          ${ok ? "" : " • 🔒"}</span>
          ${p ? `<div class="progressbar"><i style="width:${p.percent || 0}%"></i></div>` : ""}</div>
        ${ok
          ? `<button class="btn btn-gold btn-sm" data-action="play-lecture"
              data-course="${course.id}" data-id="${l.id}">▶️ مشاهدة</button>`
          : `<button class="btn btn-emerald btn-sm" data-action="pay-subscribe" data-kind="lecture"
              data-id="${l.id}" data-course="${course.id}">💳 اشترك في المحاضرة${l.price ? ` — ${l.price} جنيه` : ""}</button>
             ${l.chapter && !chapterOk ? `<button class="btn btn-ghost btn-sm" data-action="pay-subscribe"
              data-kind="chapter" data-id="${esc(l.chapter)}" data-course="${course.id}">💳 اشترك في ${esc(l.chapter)}</button>` : ""}`}
        <button class="btn btn-ghost btn-sm" data-action="lecture-questions"
          data-course="${course.id}" data-id="${l.id}">💬 أسئلة</button></div>`;
    }).join("")}</div>`
      : `<div class="empty"><span class="big">🎬</span>لا توجد محاضرات منشورة بعد في هذا الكورس.</div>`;
  } else if (courseTab === "files") {
    if (!access) {
      body = `<div class="empty"><span class="big">🔒</span>
        ملفات الكورس مقفولة في المعاينة — اشترك عشان تفتحها.
        <br><button class="btn btn-gold" data-action="redeem" data-id="${course.id}"
          style="margin-top:14px">🔑 تفعيل بكود</button>
        <button class="btn btn-emerald" data-action="pay-subscribe" data-kind="course"
          data-id="${course.id}" data-course="${course.id}" style="margin-top:14px">💳 اشترك</button></div>`;
    } else body = regularFiles.length ? `<div class="list file-list">${regularFiles.map((f) => `
      <div class="row file-row"><div class="ic">📁</div>
        <div class="meta"><b>${esc(f.title)}</b>
          <span>${esc(f.category || "")}${f.fileName ? ` • ${esc(f.fileName)}` : ""} ${fmtSize(f.sizeBytes)}</span></div>
        <button class="btn btn-emerald btn-sm" data-action="open-file"
          data-course="${course.id}" data-id="${f.id}">فتح الملف</button></div>`).join("")}</div>`
      : `<div class="empty"><span class="big">📁</span>لا توجد ملفات منشورة بعد في هذا الكورس.</div>`;
  } else if (courseTab === "summaries" && !access) { body = lockedBody("الملخصات"); } else if (courseTab === "summaries") {
    body = summaries.length ? `<div class="list file-list">${summaries.map((f) => `
      <div class="row file-row"><div class="ic">📝</div>
        <div class="meta"><b>${esc(f.title)}</b>
          <span>ملخص PDF${f.description ? ` • ${esc(f.description)}` : ""}</span></div>
        <button class="btn btn-emerald btn-sm" data-action="open-file"
          data-course="${course.id}" data-id="${f.id}">عرض الملخص</button></div>`).join("")}</div>`
      : `<div class="empty"><span class="big">📝</span>لا توجد ملخصات منشورة بعد في هذا الكورس.</div>`;
  } else {
    if (!access) {
      body = `<div class="empty"><span class="big">🔒</span>
        كويزات الكورس مقفولة في المعاينة — اشترك عشان تحلها.
        <br><button class="btn btn-gold" data-action="redeem" data-id="${course.id}"
          style="margin-top:14px">🔑 تفعيل بكود</button>
        <button class="btn btn-emerald" data-action="pay-subscribe" data-kind="course"
          data-id="${course.id}" data-course="${course.id}" style="margin-top:14px">💳 اشترك</button></div>`;
    } else body = content.quizzes.length ? `<div class="list quiz-list">${content.quizzes.map((q) => {
      const mine = attempts.filter((a) => a.quizId === q.id);
      const best = mine.length ? Math.max(...mine.map((a) => a.percent || 0)) : null;
      const maxAttempts = q.maxAttempts ?? 0;
      const exhausted = !canManageContent() && maxAttempts > 0 && mine.length >= maxAttempts;
      const hasQuestions = (q.questions || []).length > 0;
      const extDone = q.externalUrl ? externalExamDone(q) : false;
      const extLabel = q.externalProvider === "google_forms" ? "امتحان Google Forms" : "امتحان خارجي";
      return `<div class="row quiz-row ${best !== null || extDone ? "has-result" : ""}"><div class="ic">${hasQuestions ? "⚡" : "🔗"}</div>
        <div class="meta"><b>${esc(q.title)} ${q.isFinal ? `<span class="badge">🏆 امتحان نهائي</span>` : ""}
          ${q.externalUrl ? `<span class="badge teal">🔗 ${extLabel}</span>` : ""}
          ${extDone ? `<span class="badge teal">✅ تم</span>` : ""}</b>
          <span>${hasQuestions ? `${q.questions.length} سؤال${q.duration ? ` • ⏱️ ${q.duration} دقيقة` : ""}` : extLabel}
          ${best !== null ? ` • أفضل نتيجة: ${best}%` : ""}
          ${maxAttempts > 0 && hasQuestions ? ` • محاولاتك: ${mine.length}/${maxAttempts}` : ""}</span></div>
        ${hasQuestions ? (exhausted
          ? `<span class="badge lock">⛔ استنفدت المحاولات</span>`
          : `<button class="btn btn-gold btn-sm" data-action="open-quiz"
          data-course="${course.id}" data-id="${q.id}">ابدأ الكويز</button>`) : ""}
        ${q.externalUrl ? `<button class="btn ${hasQuestions ? "btn-ghost" : "btn-gold"} btn-sm"
          data-action="open-external-exam" data-course="${course.id}" data-id="${q.id}">
          ${extDone ? "🔗 افتح الامتحان تاني" : "🔗 افتح الامتحان الخارجي"}</button>` : ""}</div>`;
    }).join("")}</div>`
      : `<div class="empty"><span class="big">⚡</span>لا توجد كويزات منشورة بعد في هذا الكورس.</div>`;
  }
  return `
  <section class="section course-shell" style="margin-top:26px">
    <a class="course-back" href="#/courses">← كل الكورسات</a>
    <div style="margin-top:12px">
      <span class="badge">${esc(course.badge || "ترياق")}</span>
      ${course.accessType === "open" ? `<span class="badge open">مفتوح للجميع</span>`
        : access ? `<span class="badge teal">✅ مفعّل على حسابك</span>`
        : `<span class="badge lock">🔒 بكود تفعيل</span>`}
    </div>
    <h2 style="margin-top:10px">${esc(course.title)}</h2>
    <p class="sub">${esc(course.description || "")}</p>
    ${access ? `<div class="panel course-progress-panel" style="margin-bottom:18px">
      <div class="course-progress-head"><b>تقدمك في الكورس</b><span class="progress-pct">${pct}%</span></div>
      <div class="progressbar"><i style="width:${pct}%"></i></div>
      <p style="color:var(--muted);margin-top:8px">${content.lectures.length} محاضرة •
        ${regularFiles.length} ملف • ${summaries.length} ملخص • ${content.quizzes.length} كويز</p></div>
    <div class="tabs course-tabs">${tabBtn("lectures", "🎬 المحاضرات", content.lectures.length)}${tabBtn("files", "📁 الملفات", regularFiles.length)}${tabBtn("summaries", "📝 ملخصات", summaries.length)}${tabBtn("quizzes", "⚡ الكويزات", content.quizzes.length)}</div>`
    : `<div class="panel course-progress-panel course-preview-panel" style="margin-bottom:18px">
      <b>👁️ معاينة الكورس</b>
      <p style="color:var(--muted);margin-top:8px;line-height:1.9">
        دي معاينة بس — شوف محتوى الكورس، وكل حاجة مقفولة 🔒 لحد ما تشترك.</p>
      <p style="margin-top:8px">${content.lectures.length} محاضرة • الملفات والكويزات تظهر بعد الاشتراك</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button class="btn btn-gold" data-action="redeem" data-id="${course.id}">🔑 تفعيل بكود</button>
        <button class="btn btn-emerald" data-action="pay-subscribe" data-kind="course"
          data-id="${course.id}" data-course="${course.id}">💳 اشترك${course.price ? ` — ${course.price} جنيه` : ""}</button>
      </div></div>
    <div class="tabs course-tabs">${tabBtn("lectures", "🎬 المحاضرات", content.lectures.length)}${tabBtn("files", "📁 الملفات", regularFiles.length)}${tabBtn("summaries", "📝 ملخصات", summaries.length)}${tabBtn("quizzes", "⚡ الكويزات", content.quizzes.length)}</div>`}
    ${packagesHtml}
    ${body}
  </section>`;
}

async function viewLeaderboard() {
  await loadLeaderboard().catch(() => {});
  const { points } = calcPoints();
  const myRank = leaderboardRows.findIndex((r) => r.uid === user.uid) + 1;
  const medals = [1,2,3].map((n) => `<span class="medal medal-${n}">🥇</span>`);
  return `
  <section class="section" style="margin-top:26px">
    <h2>🏆 ترتيب <span class="accent">المتفوقين</span></h2>
    <p class="sub">النقاط: 10 نقاط لكل محاضرة مكتملة + أفضل نسبة في كل كويز.
      نقاطك: <b style="color:var(--gold2)">${points}</b>
      ${myRank ? `• ترتيبك: <b style="color:var(--gold2)">#${myRank}</b>` : ""}</p>
    ${leaderboardRows.length ? `<div class="list">${leaderboardRows.map((r, i) => `
      <div class="row" ${r.uid === user.uid ? 'style="border-color:var(--gold)"' : ""}>
        <div class="ic">${medals[i] || `#${i + 1}`}</div>
        <div class="meta"><b>${esc(r.displayName || "طالب")}${r.uid === user.uid ? " (أنت)" : ""}</b>
          <span>${r.completed || 0} محاضرة مكتملة</span></div>
        <b style="color:var(--gold2);font-size:1.2rem">${r.points || 0} نقطة</b>
      </div>`).join("")}</div>`
      : `<div class="empty"><span class="big">🏆</span>لا يوجد متفوقون بعد — أكمل محاضرة أو حل كويز لتكون الأول.</div>`}
  </section>`;
}

function viewNotifications() {
  return `
  <section class="section" style="margin-top:26px">
    <h2>🔔 <span class="accent">الإشعارات</span></h2>
    <p class="sub">إعلانات المنصة وكورساتك المفعّلة.</p>
    ${notifications.length ? `<div class="list">${notifications.map((n) => `
      <div class="row"><div class="ic">🔔</div>
        <div class="meta"><b>${esc(n.title || "إشعار")}</b>
          <span>${esc(n.body || "")}<br>${fmtDate(n.createdAt)}
          ${n.targetUid ? "• إشعار خاص بيك" : n.courseId && courseById(n.courseId) ? `• ${esc(courseById(n.courseId).title)}` : "• كل الطلاب"}</span></div>
      </div>`).join("")}</div>`
      : `<div class="empty"><span class="big">🔔</span>لا توجد إشعارات بعد.</div>`}
  </section>`;
}

/* ---------------- admin ---------------- */
const courseOptions = (selected = "") => courses.map((c) =>
  `<option value="${c.id}" ${c.id === selected ? "selected" : ""}>${esc(c.title)}</option>`).join("");

async function loadPlatformCounts() {
  try {
    const { collection, query, where, getCountFromServer } = fb.api.fs;
    const count = async (name, ...c) =>
      (await getCountFromServer(query(collection(fb.db, name), ...c))).data().count;
    const [cStudents,cCourses,cEnroll,cCompleted,cAttempts,cCodes]=await Promise.all([count("users"),count("courses"),count("enrollments",where("status","==","active")),count("progress",where("completed","==",true)),count("quizAttempts"),count("activationCodes")]); platformCounts = {
      students: cStudents,
      courses: cCourses,
      activeEnrollments: cEnroll,
      completedLectures: cCompleted,
      quizAttempts: cAttempts,
      codes: cCodes,
    };
    platformCountsAt = Date.now();
  } catch { platformCounts = null; }
}

let studentsWatchUnsub = null, studentsWatchTimer = null; function watchStudentsLive() {   if (studentsWatchUnsub || !fb || !canManageContent()) return;   const { collection, query, limit, onSnapshot } = fb.api.fs;   let first = true;   studentsWatchUnsub = onSnapshot(query(collection(fb.db, "users"), limit(1000)), () => {     if (first) { first = false; return; }     clearTimeout(studentsWatchTimer);     studentsWatchTimer = setTimeout(async () => {       studentsPage.loadedAt = 0;       if (route.name === "admin" && adminTab === "students" && !$("modal").classList.contains("open")) {         await loadStudentsPage(true).catch(() => {});         render({ preserveScroll: true });       }     }, 800);   }, () => {}); } async function loadStudentsPage(reset = false) {   watchStudentsLive();
  // Fetch-then-sort/filter locally: orderBy("createdAt") hides every doc
  // missing createdAt, and prefix search missed partial Arabic names —
  // new students "appeared with difficulty". At current scale (<=1000)
  // one bounded fetch is cheaper and always complete, newest first.
  const { limit } = fb.api.fs;
  const q = studentsPage.search.trim().toLowerCase();
  let users = await queryDocs("users", [limit(1000)]);
  users = users.filter((u) => (u.email || "").toLowerCase() !== ADMIN_EMAIL.toLowerCase());
  if (q) {
    users = users.filter((u) => [u.name, u.email, u.acuId, u.phone]
      .some((v) => String(v || "").toLowerCase().includes(q)));
  }
  users.sort((a, b) => tsMs(b.createdAt) - tsMs(a.createdAt));
  const uids = users.map((u) => u.id);
  const [enr, prog, att] = await Promise.all([
    rowsForUids("enrollments", uids), rowsForUids("progress", uids),
    rowsForUids("quizAttempts", uids),
  ]);
  const group = (rows) => { const m = new Map();
    for (const r of rows) { if (!m.has(r.uid)) m.set(r.uid, []); m.get(r.uid).push(r); } return m; };
  const enrM = group(enr), progM = group(prog), attM = group(att);
  studentsPage.rows = users.map((u) => ({
    ...u,
    enrolled: (enrM.get(u.id) || []).filter((e) => e.status === "active"),
    completed: completedLectures(progM.get(u.id) || []),
    attempts: attM.get(u.id) || [],
  }));
  studentsPage.cursor = null;
  studentsPage.exhausted = true;
  studentsPage.loadedAt = Date.now();
}

function adminShell(body) {
  const tab = (id, icon, label, desc) => `<button data-action="admin-tab" data-tab="${id}"
    class="admin-nav-card ${adminTab === id ? "active" : ""}" aria-pressed="${adminTab === id}">
    <span class="admin-nav-ic">${icon}</span>
    <span class="admin-nav-meta"><b>${label}</b><small>${desc}</small></span></button>`;
  // Moderators manage course content/exams + Q&A and view students/payments.
  // No stats, courses/settings, codes, packages or notifications tabs.
  const contentTabs = `${tab("lectures", "🎬", "رفع محاضرة", "فيديو أو يوتيوب أو درايف")}
      ${tab("files", "📁", "رفع ملف", "ملفات ومذكرات")}
      ${tab("summaries", "📝", "ملخصات", "ملخصات PDF من درايف")}
      ${tab("quizzes", "⚡", "كويز جديد", "امتحانات وكويزات")}
      ${tab("content", "🗂️", "إدارة المحتوى", "تعديل وحذف المحتوى")}`;
  const modTabs = `${contentTabs}
    ${tab("students", "🎓", "الطلاب", "عرض ومتابعة الطلاب")}
    ${tab("questions", "💬", "أسئلة الطلاب", "الرد على الأسئلة")}
    ${tab("payments", "💳", "طلبات الدفع", "عرض فقط — الموافقة للأدمن")}`;
  const allTabs = `${tab("stats", "📊", "إحصائيات", "نظرة عامة على المنصة")}
      ${tab("courses", "📚", "الكورسات", "إنشاء وإدارة الكورسات")}
      ${contentTabs}
      ${tab("codes", "🎟️", "أكواد التفعيل", "توليد أكواد الاشتراك")}
      ${tab("packages", "📦", "باقات المحاضرات", "باقات بسعر موحد")}
      ${tab("students", "🎓", "الطلاب", "عرض ومتابعة الطلاب")}
      ${tab("questions", "💬", "أسئلة الطلاب", "الرد على الأسئلة")}
      ${tab("payments", "💳", "طلبات الدفع", "مراجعة التحويلات")}
      ${tab("notifications", "🔔", "إشعار جديد", "إعلانات للطلاب")}`;
  return `
  <section class="section admin-shell" style="margin-top:26px">
    <div class="admin-head">
      <span class="admin-head-ic">${isAdmin ? "👑" : "🛡️"}</span>
      <div>
        <h2>${isAdmin ? "لوحة" : "لوحة"} <span class="accent">${isAdmin ? "الأدمن" : "الإشراف"}</span></h2>
        <p class="sub">${isAdmin
          ? "تحكم كامل: كورسات، رفع محاضرات وملفات داخل المنصة، كويزات، أكواد تفعيل، طلاب وإشعارات."
          : "صلاحياتك كمشرف: إضافة وتعديل محاضرات وملخصات وملفات وكويزات وامتحانات الكورسات، والرد على الأسئلة وعرض الطلاب والمدفوعات. تغيير الأدوار والإعدادات والأكواد والموافقة على الدفع للأدمن فقط."}</p>
      </div>
      <div class="admin-head-actions">${pushButton()}</div>
    </div>
    ${canManageContent() && !mediaReady() ? `<div class="notice">🎬 <b>رفع الفيديو والملفات:</b> ارفع مباشرة إلى Google Drive من داخل نموذج المحاضرة أو الملف، أو الصق رابط YouTube (غير مدرج) / Google Drive وسيعمل فورًا داخل المنصة.
      إضافة المحاضرات بروابط يوتيوب/درايف والملخصات والكويزات شغالة دلوقتي عادي.</div>` : ""}
    <nav class="admin-nav-grid" aria-label="أقسام لوحة التحكم">
      ${isAdmin ? allTabs : modTabs}
    </nav>
    <div class="admin-body">${body}</div>
  </section>`;
}

async function viewAdmin() {
  if (!isAdmin && !isModerator) {
    return `<div class="empty"><span class="big">👑</span>
      لوحة الأدمن تظهر فقط لحساب الأدمن بعد تأكيد الإيميل.
      ${user?.email === ADMIN_EMAIL && !user.emailVerified
        ? `<br>أكّد بريدك من رابط التأكيد ثم سجّل خروج ودخول.
           <br><button class="btn btn-gold" data-action="resend-verify" style="margin-top:12px">إعادة إرسال رابط التأكيد</button>`
        : ""}</div>`;
  }
  // Moderators: content/exams + students/questions/payments only. Direct
  // tab manipulation cannot reach stats/courses/codes/packages/notifications.
  if (isModerator && !["lectures", "files", "summaries", "quizzes", "content",
      "students", "questions", "payments"].includes(adminTab)) adminTab = "lectures";
  if (adminTab === "stats") {
    if (!platformCounts || Date.now() - platformCountsAt > 10000) await loadPlatformCounts();
    const c = platformCounts || {};
    const statCards = [
      ["🎓", c.students, "طالب مسجل"],
      ["📚", c.courses ?? courses.length, "كورس"],
      ["✅", c.activeEnrollments, "اشتراك مفعّل"],
      ["🎬", c.completedLectures, "محاضرة مكتملة"],
      ["📝", c.quizAttempts, "محاولة كويز"],
      ["🎟️", c.codes, "كود تفعيل"],
    ];
    const chartMax = Math.max(1, ...statCards.map(([, v]) => Number(v) || 0));
    const enrollPct = c.students && c.activeEnrollments != null
      ? Math.min(100, Math.round((c.activeEnrollments / Math.max(1, c.students)) * 100)) : null;
    return adminShell(`
      <div class="admin-stat-grid">
        ${statCards.map(([icon, v, label]) => `
          <div class="admin-stat-card">
            <span class="admin-stat-ic">${icon}</span>
            <b>${v ?? "—"}</b><span>${label}</span>
          </div>`).join("")}
      </div>
      <div class="admin-chart-grid">
        <div class="panel admin-chart">
          <h3>📊 نشاط المنصة</h3>
          ${statCards.map(([, v, label]) => `
            <div class="admin-bar-row">
              <span class="admin-bar-label">${label}</span>
              <span class="admin-bar-track"><i style="width:${Math.round(((Number(v) || 0) / chartMax) * 100)}%"></i></span>
              <b>${v ?? "—"}</b>
            </div>`).join("")}
        </div>
        <div class="panel admin-chart admin-donut-panel">
          <h3>🎓 نسبة الاشتراكات المفعّلة</h3>
          <div class="admin-donut" style="--pct:${enrollPct ?? 0}">
            <b>${enrollPct == null ? "—" : enrollPct + "%"}</b>
          </div>
          <p>${c.activeEnrollments ?? "—"} اشتراك مفعّل من ${c.students ?? "—"} طالب مسجل</p>
        </div>
      </div>
      <div class="panel" style="margin-top:18px;line-height:2">
        <b style="color:var(--gold2)">ابدأ من هنا:</b>
        أنشئ كورس من تبويب «الكورسات»، ولّد أكواد تفعيل للطلاب،
        وارفع المحاضرات والملفات مباشرة من تبويبات الرفع — كل حاجة جوه المنصة.</div>`);
  }
  if (adminTab === "courses") {
    return adminShell(`
      <div class="panel">
        <h3 style="margin-bottom:16px">📚 إنشاء كورس جديد</h3>
        <form id="admin-course-form">
          <div class="grid2">
            <div class="field"><label>عنوان الكورس</label>
              <input id="ac-title" required placeholder="مثال: Analytical Chemistry — Level 1"></div>
            <div class="field"><label>شارة / تصنيف</label>
              <input id="ac-badge" placeholder="مثال: Level 1-ACU"></div>
          </div>
          <div class="field"><label>وصف الكورس</label>
            <textarea id="ac-desc" rows="3" placeholder="محتوى الكورس وما سيتعلمه الطالب"></textarea></div>
          <div class="grid2">
            <div class="field"><label>نوع الوصول</label>
              <select id="ac-access">
                <option value="locked">بكود تفعيل (مدفوع)</option>
                <option value="open">مفتوح لكل الطلاب</option>
              </select></div>
            <div class="field"><label>الحالة</label>
              <select id="ac-published">
                <option value="true">منشور — يظهر للطلاب</option>
                <option value="false">مسودة — مخفي</option>
              </select></div>
            <div class="field"><label>سعر الكورس كاملاً (جنيه — 0 = مجاني)</label>
              <input id="ac-price" type="number" value="0" min="0"></div>
          </div>
          <div class="field"><label>🖼️ صورة غلاف الكورس (اختيارية — لو سبتها فاضية يظهر اللوجو)</label>
            <input id="ac-cover" type="file" accept="image/*">
            <label style="margin-top:10px">أو غلاف من جوجل درايف (ارفع من هنا أو الصق رابط — لو مليته هو اللي هيتستخدم)</label>
            <input id="ac-cover-drive" type="url" placeholder="مثال: https://drive.google.com/file/d/XXXX/view" style="direction:ltr;text-align:left">
            ${driveButtons({ target: "ac-cover-drive", title: "", status: "ac-cover-drive-status",
              accept: "image/*", mimeTypes: "image/*", progress: "" })}</div>
          <button class="btn btn-gold" type="submit">إنشاء الكورس</button>
        </form>
      </div>
      <div class="list" style="margin-top:18px">
        ${courses.map((c) => `<div class="row"><div class="ic">📚</div>
          <div class="meta"><b>${esc(c.title)}</b>
            <span>${esc(c.badge || "")} • ${c.accessType === "open" ? "مفتوح" : "بكود تفعيل"}
            • ${c.published ? "منشور" : "مسودة"}</span></div>
          <button class="btn btn-gold btn-sm" data-action="manage-course" data-id="${c.id}">⚙️ إدارة الكورس</button>
          <button class="btn btn-ghost btn-sm" data-action="open-course" data-id="${c.id}">فتح</button>
          <button class="btn btn-danger btn-sm" data-action="delete-course" data-id="${c.id}">حذف</button>
        </div>`).join("") || `<div class="empty">لا توجد كورسات بعد.</div>`}
      </div>`);
  }
  if (adminTab === "lectures") {
    return adminShell(`
      <div class="panel">
        <h3 style="margin-bottom:8px">🎬 رفع محاضرة مباشرة داخل المنصة</h3>
        <p style="color:var(--muted);line-height:1.9;margin-bottom:16px">
          ارفع المحاضرة إلى Google Drive من هنا أو الصق رابط YouTube (غير مدرج) / Google Drive، وستُشغَّل داخل المنصة المنصة
          بسرعات 0.5x–2x. لاختيار الجودة ارفع نسخاً إضافية (720p/360p) —
          بدونها تعمل الجودة الأصلية.</p>
        <form id="admin-lecture-form">
          <div class="grid2">
            <div class="field"><label>الكورس</label>
              <select id="al-course" required>${courseOptions()}</select></div>
            <div class="field"><label>عنوان المحاضرة</label>
              <input id="al-title" required placeholder="مثال: Lecture 1 — Introduction"></div>
          </div>
          <div class="grid2">
            <div class="field"><label>الفصل / الشابتر</label>
              <input id="al-chapter" placeholder="مثال: Chapter 1"></div>
            <div class="field"><label>المدة (نص للعرض)</label>
              <input id="al-duration" placeholder="مثال: 45 دقيقة"></div>
          </div>
          <div class="grid2">
            <div class="field"><label>سعر هذه المحاضرة منفردة (جنيه — 0 = بدون اشتراك منفرد)</label>
              <input id="al-price" type="number" value="0" min="0"></div>
            <div class="field"><label>سعر الفصل كاملاً (جنيه — 0 = بدون اشتراك بالفصل)</label>
              <input id="al-chapter-price" type="number" value="0" min="0"></div>
          </div>
          <div class="field"><label>وصف المحاضرة</label>
            <textarea id="al-desc" rows="2"></textarea></div>
          <div class="field"><label>مصدر الفيديو</label>
            <select id="al-source">
              <option value="drive" selected>☁️ جوجل درايف — ارفع من هنا أو الصق رابط (يشتغل جوه المنصة)</option><option value="upload" ${mediaReady() ? "" : "disabled"}>رفع فيديو للمنصة (تخزين المنصة${mediaReady() ? "" : " — غير متصل حاليًا"})</option>
              <option value="upload" ${mediaReady() ? "" : "disabled"}>🎬 رفع فيديو للمنصة (تخزين المنصة)${mediaReady() ? "" : " — غير مربوط حالياً"}</option><option value="youtube">▶رابط يوتيوب خاص (غير مدرج) — يشتغل جوه المنصة</option>
               
            </select></div>
          <div class="field" id="al-youtube-wrap" style="display:none"><label>رابط فيديو يوتيوب (غير مدرج)</label>
            <input id="al-youtube" type="url" placeholder="مثال: https://youtu.be/xxxxxxxxxxx" style="direction:ltr;text-align:left"></div>
          <div class="field" id="al-drive-wrap"><label>رابط محاضرة جوجل درايف</label>
            <input id="al-drive" type="url" placeholder="مثال: https://drive.google.com/file/d/XXXX/view" style="direction:ltr;text-align:left">
            ${driveButtons({ target: "al-drive", title: "al-title", status: "al-drive-status",
              accept: "video/*,audio/*", mimeTypes: "video/*,audio/*", progress: "al" })}</div>
          <div class="field" style="display:none"><label>ملف المحاضرة (فيديو/صوت) — الجودة الأصلية</label>
            <input id="al-file" type="file" accept="video/*,audio/*"></div>
          <div class="grid2">
            <div class="field" style="display:none"><label>نسخة 720p (اختياري)</label>
              <input id="al-file-720" type="file" accept="video/*"></div>
            <div class="field" style="display:none"><label>نسخة 360p (اختياري)</label>
              <input id="al-file-360" type="file" accept="video/*"></div>
          </div>
          <div id="al-progress" class="hidden">
            <b id="al-progress-label">⏳ جاري الرفع...</b>
            <div class="uploadbar"><i id="al-progress-bar"></i></div>
          </div>
          <button class="btn btn-gold" type="submit" style="margin-top:14px">🎬 رفع ونشر المحاضرة</button>
        </form>
      </div>`);
  }
  if (adminTab === "files") {
    return adminShell(`
      <div class="panel">
        <h3 style="margin-bottom:8px">📁 رفع ملف مباشرة داخل المنصة</h3>
        <p style="color:var(--muted);line-height:1.9;margin-bottom:16px">
          ارفع الملف إلى Google Drive من هنا أو الصق رابط Google Drive، وسيفتحه الطالب داخل المنصة. أو اكتب محتوى نصيًا بدل ملف.</p>
        <form id="admin-file-form">
          <div class="grid2">
            <div class="field"><label>الكورس</label>
              <select id="af-course" required>${courseOptions()}</select></div>
            <div class="field"><label>عنوان الملف</label>
              <input id="af-title" required placeholder="مثال: ملخص الشابتر الأول"></div>
          </div>
          <div class="grid2">
            <div class="field"><label>التصنيف</label>
              <select id="af-category">
                <option>ملخص</option><option>محاضرة مكتوبة</option><option>أسئلة</option>
                <option>جداول</option><option>أخرى</option>
              </select></div>
            <div class="field" ${mediaReady() ? "" : 'style="display:none"'}><label>الملف (تخزين المنصة)</label>
              <input id="af-file" type="file"></div>
          </div>
          <div class="field"><label>أو جوجل درايف (ارفع من هنا أو الصق رابط — الطالب يفتح الملف من المنصة)</label>
            <input id="af-drive" type="url" placeholder="مثال: https://drive.google.com/file/d/XXXX/view" style="direction:ltr;text-align:left">
            ${driveButtons({ target: "af-drive", title: "af-title", status: "af-drive-status",
              accept: "", mimeTypes: "", progress: "af" })}</div>
          <div class="field"><label>وصف</label><textarea id="af-desc" rows="2"></textarea></div>
          <div class="field"><label>أو محتوى نصي بدل ملف (اختياري)</label>
            <textarea id="af-rich" rows="4" placeholder="اكتب المحتوى هنا لو مفيش ملف"></textarea></div>
          <div id="af-progress" class="hidden">
            <b id="af-progress-label">⏳ جاري الرفع...</b>
            <div class="uploadbar"><i id="af-progress-bar"></i></div>
          </div>
          <button class="btn btn-emerald" type="submit" style="margin-top:14px">📁 رفع ونشر الملف</button>
        </form>
      </div>`);
  }
  if (adminTab === "summaries") {
    return adminShell(`
      <div class="panel">
        <h3 style="margin-bottom:8px">📝 إضافة ملخص للكورس</h3>
        <p style="color:var(--muted);line-height:1.9;margin-bottom:16px">
          دوس «ارفع على درايف من هنا» واختار الـPDF من جهازك — هيترفع على درايف
          واللينك هيتملى لوحده. أو الصق رابط درايف جاهز.
          الطالب هيشوف الملخص ويحمّله من جوه المنصة في تبويب «ملخصات».</p>
        <form id="admin-summary-form">
          <div class="grid2">
            <div class="field"><label>الكورس</label>
              <select id="as-course" required>${courseOptions()}</select></div>
            <div class="field"><label>عنوان الملخص</label>
              <input id="as-title" required placeholder="مثال: ملخص الشابتر الأول"></div>
          </div>
          <div class="field"><label>رابط PDF على جوجل درايف</label>
            <input id="as-drive" type="url" required placeholder="مثال: https://drive.google.com/file/d/XXXX/view" style="direction:ltr;text-align:left">
            ${driveButtons({ target: "as-drive", title: "as-title", status: "as-drive-status",
              accept: "application/pdf,.pdf", mimeTypes: "application/pdf", progress: "as" })}</div>
          <div class="field"><label>وصف (اختياري)</label><textarea id="as-desc" rows="2"></textarea></div>
          <div id="as-progress" class="hidden">
            <b id="as-progress-label">⏳ جاري الرفع...</b>
            <div class="uploadbar"><i id="as-progress-bar"></i></div>
          </div>
          <button class="btn btn-emerald" type="submit" style="margin-top:14px">📝 نشر الملخص</button>
        </form>
      </div>`);
  }
  if (adminTab === "quizzes") {
    return adminShell(`
      <div class="panel">
        <h3 style="margin-bottom:16px">⚡ إنشاء كويز جديد</h3>
        <form id="admin-quiz-form">
          <div class="grid2">
            <div class="field"><label>الكورس</label>
              <select id="aq-course" required>${courseOptions()}</select></div>
            <div class="field"><label>عنوان الكويز</label>
              <input id="aq-title" required placeholder="مثال: Quiz 1 — Chapter 1"></div>
          </div>
          <div class="field"><label>نوع الكويز</label>
            <select id="aq-type">
              <option value="internal">⚡ كويز داخل المنصة (أسئلة وتصحيح فوري)</option>
              <option value="external">🔗 امتحان خارجي برابط (Google Forms أو غيره)</option>
            </select></div>
          <div class="field hidden" id="aq-external-field">
            <label>رابط الامتحان الخارجي (Google Forms)</label>
            <input id="aq-external-url" type="url" dir="ltr" style="text-align:left"
              placeholder="https://docs.google.com/forms/d/e/.../viewform">
            <p style="color:var(--muted);line-height:1.9;margin-top:6px">
              الصق رابط النموذج (مش رابط التعديل /edit). روابط Google Forms الكاملة
              بتظهر جوه المنصة، والروابط المختصرة forms.gle أو أي موقع تاني بتفتح
              في تاب جديد. الطالب بيحل ويسلّم في النموذج، وبعدين يضغط
              «سجّل إني خلصت» فتتسجل عنده ✅ — النتيجة نفسها عندك في النموذج.</p></div>
          <div class="grid2">
            <div class="field"><label>المدة بالدقائق (0 = بدون مؤقت)</label>
              <input id="aq-duration" type="number" value="15" min="0" max="600"></div>
            <div class="field"><label>نسبة النجاح %</label>
              <input id="aq-pass" type="number" value="60" min="1" max="100"></div>
          </div>
          <div class="field"><label>عدد المحاولات المسموحة لكل طالب (1 = محاولة واحدة فقط، 0 = غير محدود)</label>
            <input id="aq-max-attempts" type="number" value="1" min="0" max="10"></div>
          <div class="field"><label style="display:flex;gap:10px;align-items:center">
            <input id="aq-final" type="checkbox" style="width:auto">
            🏆 امتحان نهائي — محاولة واحدة فقط، والإجابات الصحيحة لا تظهر للطالب بعد التسليم</label></div>
          <div class="field"><label>وصف الكويز</label><textarea id="aq-desc" rows="2"></textarea></div>
          <div id="aq-questions"></div>
          <button class="btn btn-ghost" type="button" id="aq-add-q" data-action="quiz-add-q">➕ إضافة سؤال</button>
          <button class="btn btn-gold" type="submit" id="aq-submit" style="margin-inline-start:10px">⚡ نشر الكويز</button>
        </form>
      </div>`);
  }
  if (adminTab === "codes") {
    return adminShell(`
      <div class="panel">
        <h3 style="margin-bottom:8px">🎟️ توليد أكواد تفعيل الكورسات</h3>
        <p style="color:var(--muted);line-height:1.9;margin-bottom:16px">
          الأكواد تُحفظ بصورة مشفرة (hash) وتظهر هنا مرة واحدة فقط — انسخها أو حمّلها فوراً.</p>
        <form id="admin-codes-form">
          <div class="grid2">
            <div class="field"><label>الكورس</label>
              <select id="acd-course" required>${courseOptions()}</select></div>
            <div class="field"><label>عدد الأكواد (حتى 500)</label>
              <input id="acd-count" type="number" value="10" min="1" max="500"></div>
          </div>
          <div class="grid2">
            <div class="field"><label>مرات الاستخدام لكل كود</label>
              <input id="acd-uses" type="number" value="1" min="1" max="1000"></div>
            <div class="field"><label>الصلاحية بالأيام</label>
              <input id="acd-days" type="number" value="365" min="1" max="3650"></div>
          </div>
          <button class="btn btn-gold" type="submit">🎟️ توليد الأكواد</button>
        </form>
        <textarea id="acd-output" class="codes hidden" readonly
          placeholder="ستظهر الأكواد هنا مرة واحدة"></textarea>
        <div id="acd-actions" class="hidden" style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn btn-emerald btn-sm" data-action="codes-copy">📋 نسخ الأكواد</button>
          <button class="btn btn-ghost btn-sm" data-action="codes-download">📥 تحميل ملف نصي</button>
        </div>
      </div>`);
  }
  if (adminTab === "packages") {
    const pkgs = await queryDocs("packages", []).catch(() => []);
    return adminShell(`
      <div class="panel">
        <h3 style="margin-bottom:8px">📦 إنشاء باقة محاضرات</h3>
        <p style="color:var(--muted);line-height:1.9;margin-bottom:16px">
          الباقة = مجموعة محاضرات من كورس واحد بسعر واحد. مثال: باقة "5 محاضرات"
          أو باقة "محاضرة واحدة". الطالب يشترك في الباقة بالدفع (InstaPay / فودافون كاش)
          أو بكود، وتتفعّل له المحاضرات اللي في الباقة بس.</p>
        <form id="package-form">
          <div class="grid2">
            <div class="field"><label>الكورس</label>
              <select id="pk-course" required>${courseOptions()}</select></div>
            <div class="field"><label>اسم الباقة</label>
              <input id="pk-title" required placeholder="مثال: باقة 5 محاضرات"></div>
          </div>
          <div class="field"><label>سعر الباقة (جنيه)</label>
            <input id="pk-price" type="number" value="0" min="0"></div>
          <div class="field"><label>🖼️ صورة غلاف الباقة (اختيارية — خاصة بالباقة دي بس، ولو سبتها فاضية يظهر اللوجو)</label>
            <input id="pk-cover" type="file" accept="image/*">
            <label style="margin-top:10px">أو غلاف من جوجل درايف (ارفع من هنا أو الصق رابط — لو مليته هو اللي هيتستخدم)</label>
            <input id="pk-cover-drive" type="url" placeholder="مثال: https://drive.google.com/file/d/XXXX/view" style="direction:ltr;text-align:left">
            ${driveButtons({ target: "pk-cover-drive", title: "", status: "pk-cover-drive-status",
              accept: "image/*", mimeTypes: "image/*", progress: "" })}</div>
          <div class="field"><label>اختار المحاضرات اللي في الباقة</label>
            <div id="pk-lectures" class="list" style="max-height:300px;overflow:auto">
              <p style="color:var(--muted)">اختار الكورس الأول لعرض محاضراته.</p></div></div>
          <button class="btn btn-gold" type="submit">إنشاء الباقة</button>
        </form>
      </div>
      <div class="list" style="margin-top:18px">
        ${pkgs.map((p) => `<div class="row"><div class="ic">📦</div>
          <div class="meta"><b>${esc(p.title)}</b>
            <span>${esc(courseById(p.courseId)?.title || "")} • ${(p.lectureIds || []).length} محاضرة
            • ${p.price || 0} جنيه</span></div>
          <button class="btn btn-danger btn-sm" data-action="delete-package" data-id="${p.id}">حذف</button>
        </div>`).join("") || `<div class="empty">لا توجد باقات بعد.</div>`}
      </div>`);
  }
  if (adminTab === "students") {
    if (!studentsPage.loadedAt || Date.now() - studentsPage.loadedAt > 10000) {
      await loadStudentsPage(true).catch(() => {});
    }
    return adminShell(`
      <div class="toolbar">
        <div class="grow"><input id="students-search" class="searchbox"
          placeholder="ابحث بالاسم أو الإيميل أو الرقم الجامعي..."
          value="${esc(studentsPage.search)}"></div>
        <button class="btn btn-gold" data-action="students-search-btn">بحث</button>
        <button class="btn btn-ghost" data-action="students-reset">عرض الكل</button>
        <button class="btn btn-ghost" data-action="students-refresh">🔄 تحديث القائمة</button>
        ${isAdmin ? `<button class="btn btn-emerald" data-action="students-export">📥 تقرير Excel (CSV)</button>` : ""}
      </div>
      ${/* Cards instead of a wide table: on phones the table scrolled
        sideways and the ID/phone/enroll button were cut off the screen. */""}
      <div class="cards">
        ${studentsPage.rows.map((s) => `<article class="card">
          <h3>${esc(s.name || "—")} ${s.disabled ? (s.deletedAt ? `<span class="badge lock">⛔ محذوف</span>` : `<span class="badge lock">⏸️ موقوف</span>`)
            : s.role === "admin" ? `<span class="badge">👑 أدمن</span>`
            : s.role === "moderator" ? `<span class="badge teal">🛡️ مشرف</span>` : ""}</h3>
          <p>📧 ${esc(s.email || "—")}<br>
            🆔 الرقم الجامعي: <b style="color:var(--gold2)">${esc(s.acuId || "—")}</b><br>
            📱 الهاتف: ${esc(s.phone || "—")}<br>
            📅 تاريخ التسجيل: ${fmtDate(s.createdAt)}</p>
          <p>📚 الكورسات المفعّلة: <b style="color:var(--gold2)">${s.enrolled.map((e) => esc(courseById(e.courseId)?.title || e.courseId)).join("، ") || "—"}</b><br>
            🎬 محاضرات مكتملة: ${s.completed}<br>
            ⚡ الكويزات: ${s.attempts.length
              ? s.attempts.slice(0, 5).map((a) =>
                  `${esc(a.quizTitle || "كويز")}: ${a.score}/${a.total} (${a.percent}%)`).join("، ")
              : "—"}</p>
          ${canManageContent() ? `<div class="foot">
            ${isAdmin ? `<button class="btn btn-gold" data-action="admin-enroll"
              data-uid="${esc(s.id)}" data-name="${esc(s.name || s.email || "")}">🎓 تفعيل كورس لهذا الطالب</button>` : ""}
            <button class="btn btn-emerald" data-action="student-progress"
              data-uid="${esc(s.id)}" data-name="${esc(s.name || s.email || "")}">📊 متابعة كاملة</button>
            <button class="btn btn-ghost" data-action="student-exams"
              data-uid="${esc(s.id)}" data-name="${esc(s.name || s.email || "")}">📝 امتحاناته وإجاباته</button>
          </div>
          ${isAdmin ? `<div class="foot" style="margin-top:8px">
            ${s.disabled
              ? (isOwner ? `<button class="btn btn-emerald btn-sm" data-action="restore-user" data-uid="${esc(s.id)}">✅ إعادة تفعيل الحساب</button>` : "")
              : `${isOwner ? `${s.role !== "admin" ? `<button class="btn btn-gold btn-sm" data-action="set-role" data-uid="${esc(s.id)}" data-role="admin">👑 اجعله أدمن</button>` : ""}
                 ${s.role !== "moderator" ? `<button class="btn btn-emerald btn-sm" data-action="set-role" data-uid="${esc(s.id)}" data-role="moderator">🛡️ اجعله مشرف</button>` : ""}
                 ${s.role !== "student" ? `<button class="btn btn-ghost btn-sm" data-action="set-role" data-uid="${esc(s.id)}" data-role="student">🎓 ارجعه طالب</button>` : ""}` : ""}
                 ${(isOwner || s.role === "student") ? `<button class="btn btn-ghost btn-sm" data-action="suspend-user" data-uid="${esc(s.id)}" data-name="${esc(s.name || s.email || "")}">⏸️ تعطيل الحساب</button>
                 <button class="btn btn-danger btn-sm" data-action="delete-user" data-uid="${esc(s.id)}" data-name="${esc(s.name || s.email || "")}">🗑️ حذف الحساب</button>` : ""}`}
          </div>` : ""}` : ""}
        </article>`).join("")
          || `<div class="empty"><span class="big">🎓</span>لا يوجد طلاب مطابقون.</div>`}
      </div>
      ${!studentsPage.exhausted
        ? `<button class="btn btn-ghost" data-action="students-more" style="margin-top:14px">
             تحميل المزيد من الطلاب</button>` : ""}`);
  }
  if (adminTab === "questions") {
    const { limit } = fb.api.fs;
    const qs = (await queryDocs("lectureQuestions", [limit(200)]).catch(() => []))
      .sort((a, b) => tsMs(b.createdAt) - tsMs(a.createdAt));
    const pending = qs.filter((q) => q.status !== "answered");
    const answered = qs.filter((q) => q.status === "answered");
    const lectureTitle = (id) => {
      for (const c of courses) {
        const hit = contentCache.get(c.id)?.lectures?.find((l) => l.id === id);
        if (hit) return hit.title;
      }
      return id;
    };
    const qCard = (q) => `<div class="qblock">
      <h4>👤 ${ANON_LABEL} <span style="color:var(--muted);font-weight:400">• ${esc(lectureTitle(q.lectureId))} • ${fmtDate(q.createdAt)}</span></h4>
      <p style="line-height:1.9">${esc(q.question)}</p>
      ${q.status === "answered"
        ? `<p style="color:var(--teal);line-height:1.9;margin-top:10px">👑 ردك: ${esc(q.answer || "")}</p>`
        : `<form class="admin-answer-form" data-id="${q.id}" style="margin-top:12px">
            <div class="field"><label>ردك (سيظهر للطلاب مع السؤال)</label>
              <textarea class="aa-text" rows="2" required></textarea></div>
            <button class="btn btn-gold btn-sm" type="submit">📩 نشر الرد — والسؤال يظهر للطلاب</button>
          </form>`}
    </div>`;
    return adminShell(`
      <div class="notice">💬 أسئلة الطلاب تظهر هنا بأسماء مجهولة (${ANON_LABEL} فقط).
        السؤال لا يظهر لباقي الطلاب إلا بعد ردك عليه.</div>
      <h3 style="margin:18px 0 10px">⏳ بانتظار ردك (${pending.length})</h3>
      ${pending.map(qCard).join("") || `<div class="empty">لا توجد أسئلة بانتظار الرد.</div>`}
      <h3 style="margin:18px 0 10px">✅ تم الرد عليها (${answered.length})</h3>
      ${answered.slice(0, 20).map(qCard).join("")}`);
  }
  if (adminTab === "payments") {
    const settings = await loadPaymentSettings();
    const { limit } = fb.api.fs;
    const reqs = (await queryDocs("paymentRequests", [limit(200)]).catch(() => []))
      .sort((a, b) => tsMs(b.createdAt) - tsMs(a.createdAt));
    const pending = reqs.filter((r) => r.status === "pending");
    const done = reqs.filter((r) => r.status !== "pending");
    const methodLabel = (m) => m === "instapay" ? "📱 InstaPay" : "📞 فودافون كاش";
    const rCard = (r) => `<div class="qblock">
      <h4>${esc(r.studentName || r.studentEmail || "طالب")} <span style="color:var(--muted);font-weight:400">• ${fmtDate(r.createdAt)}</span></h4>
      <p style="line-height:1.9">
        <b>${esc(r.title || "")}</b> — ${r.kind === "course" ? "كورس كامل" : r.kind === "chapter" ? "فصل" : "محاضرة"}<br>
        ${methodLabel(r.method)} • المبلغ: <b style="color:var(--gold2)">${r.amount} جنيه</b><br>
        مرجع التحويل: <b style="direction:ltr;display:inline-block">${esc(r.reference || "")}</b><br>
        رقم الموبايل اللي حوّل منه: <b style="direction:ltr;display:inline-block">${esc(r.senderPhone || "")}</b>
        ${r.note ? `<br>ملاحظة: ${esc(r.note)}` : ""}<br>
        ${r.proofImage ? (r.proofDriveUrl
          ? `<a href="${esc(r.proofDriveUrl)}" target="_blank" rel="noopener">
            <img loading="lazy" decoding="async" src="${esc(r.proofImage)}" alt="سكرين شوت التحويل"
              style="max-width:100%;border-radius:10px;margin-top:10px;border:1px solid var(--line)"></a>
            <br><small style="color:var(--muted)">📸 سكرين شوت التحويل — محفوظ على جوجل درايف، اضغط عليه لفتحه كاملاً</small><br>`
          : `<a href="${r.proofImage}" target="_blank" rel="noopener">
            <img loading="lazy" decoding="async" src="${r.proofImage}" alt="سكرين شوت التحويل"
              style="max-width:100%;border-radius:10px;margin-top:10px;border:1px solid var(--line)"></a>
            <br><small style="color:var(--muted)">📸 سكرين شوت التحويل — اضغط عليها للتكبير (بيتنقل لدرايف تلقائياً)</small><br>`)
          : r.proofDeletedAt ? "🗑️ تم حذف صورة إثبات الدفع لتوفير مساحة Firebase — سجل الدفع محفوظ<br>"
          : r.proofDriveUrl ? `📸 <a href="${esc(r.proofDriveUrl)}" target="_blank" rel="noopener">صورة إثبات الدفع على جوجل درايف</a><br>`
          : "⚠️ لا توجد صورة تحويل مرفقة<br>"}
        الحالة: ${r.status === "pending" ? "⏳ بانتظار مراجعتك" : r.status === "paid" ? "✅ تم التأكيد والتفعيل" : "❌ مرفوض"}</p>
      ${r.status === "pending" && isAdmin ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
        <button class="btn btn-gold btn-sm" data-action="payment-approve" data-id="${r.id}">
          ✅ تأكيد وصول الفلوس وتفعيل الاشتراك</button>
        <button class="btn btn-danger btn-sm" data-action="payment-reject" data-id="${r.id}">❌ رفض الطلب</button>
      </div>` : r.status === "pending" ? `<p style="color:var(--muted);margin-top:10px">👁️ عرض فقط — الموافقة على الطلبات للأدمن.</p>`
      : r.proofImage && isAdmin ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
        <button class="btn btn-danger btn-sm" data-action="payment-delete-proof" data-id="${r.id}">🗑️ حذف إثبات الدفع</button>
      </div>` : ""}
    </div>`;
    return adminShell(`
      ${isAdmin ? `<div class="panel">
        <h3 style="margin-bottom:16px">💳 أرقام الدفع (تظهر للطلاب عند الاشتراك)</h3>
        <form id="payment-settings-form">
          <div class="grid2">
            <div class="field"><label>رقم InstaPay</label>
              <input id="ps-instapay" value="${esc(settings.instapay || "")}" placeholder="01xxxxxxxxx"></div>
            <div class="field"><label>رقم فودافون كاش</label>
              <input id="ps-vodafone" value="${esc(settings.vodafone || "")}" placeholder="01xxxxxxxxx"></div>
          </div>
          <button class="btn btn-gold" type="submit">حفظ أرقام الدفع</button>
        </form>
      </div>` : ""}
      <h3 style="margin:18px 0 10px">⏳ طلبات بانتظار مراجعتك (${pending.length})</h3>
      <p style="color:var(--muted);line-height:1.9">راجع التحويل بنفسك في تطبيق البنك/فودافون كاش،
        وبعد التأكد من وصول الفلوس اضغط "تأكيد" فيتفعّل الاشتراك للطالب فوراً.</p>
      ${pending.map(rCard).join("") || `<div class="empty">لا توجد طلبات بانتظار المراجعة.</div>`}
      <h3 style="margin:18px 0 10px">📋 طلبات سابقة (${done.length})</h3>
      ${done.slice(0, 20).map(rCard).join("")}`);
  }
  if (adminTab === "notifications") {
    const { limit } = fb.api.fs;
    const notifStudents = (await queryDocs("users", [limit(1000)]).catch(() => []))
      .filter((u) => (u.email || "").toLowerCase() !== ADMIN_EMAIL.toLowerCase())
      .sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "ar"));
    const bcs = (await queryDocs("broadcasts", [limit(20)]).catch(() => []))
      .sort((a, b) => tsMs(b.createdAt) - tsMs(a.createdAt)).slice(0, 5);
    return adminShell(`
      <div class="panel">
        <h3 style="margin-bottom:16px">🔔 إرسال إشعار / إعلان</h3>
        <form id="admin-notif-form">
          <div class="field"><label>لمن؟</label>
            <select id="an-audience">
              <option value="all">كل الطلاب</option>
              <option value="course">طلاب كورس معين</option>
              <option value="student">طالب معين بالاسم</option>
            </select></div>
          <div class="field hidden" id="an-course-wrap"><label>الكورس</label>
            <select id="an-course">${courseOptions()}</select></div>
          <div class="field hidden" id="an-student-wrap"><label>ابحث واختر الطالب</label>
            <input id="an-student-search" placeholder="اكتب اسم الطالب أو إيميله أو رقمه الجامعي">
            <select id="an-student" size="6" style="margin-top:8px">
              ${notifStudents.map((u) => `<option value="${u.id}"
                data-search="${esc([u.name, u.email, u.acuId, u.phone].join(" ").toLowerCase())}">${esc(u.name || "بدون اسم")} — ${esc(u.email || "")}</option>`).join("")}
            </select>
            <small style="color:var(--muted)">الإشعار ده هيشوفه الطالب ده بس.</small></div>
          <div class="field"><label>عنوان الإشعار</label>
            <input id="an-title" required placeholder="مثال: محاضرة جديدة نزلت "></div>
          <div class="field"><label>نص الإشعار</label>
            <textarea id="an-body" rows="3" required></textarea></div>
          <label class="check" style="margin:4px 0 12px"><input type="checkbox" id="an-push" checked>
            📱 ابعت كمان كإشعار موبايل لكل الطلاب اللي فعّلوا الإشعارات (بيوصل خلال 10 دقايق)</label>
          <button class="btn btn-gold" type="submit">🔔 نشر الإشعار</button>
        </form>
      </div>
      ${bcs.length ? `<div class="panel" style="margin-top:18px">
        <h3 style="margin-bottom:12px">📱 إشعارات الموبايل الأخيرة</h3>
        <div class="list">
          ${bcs.map((b) => `<div class="row"><div class="ic">📱</div>
            <div class="meta"><b>${esc(b.title || "")}</b>
              <span>${esc(b.body || "")}<br>${fmtDate(b.createdAt)} — ${b.sentAt
                ? `✅ وصل لـ ${b.sentCount || 0} جهاز`
                : "⏳ بيتبعت خلال 10 دقايق"}</span></div>
          </div>`).join("")}
        </div></div>` : ""}
      <div class="list" style="margin-top:18px">
        ${notifications.map((n) => `<div class="row"><div class="ic">🔔</div>
          <div class="meta"><b>${esc(n.title || "")}</b>
            <span>${esc(n.body || "")}<br>${fmtDate(n.createdAt)}${n.targetUid ? " • 👤 طالب معين" : ""}</span></div>
          <button class="btn btn-danger btn-sm" data-action="delete-notif" data-id="${n.id}">حذف</button>
        </div>`).join("")}
      </div>`);
  }
  if (adminTab === "content") {
    const blocks = [];
    for (const c of courses) {
      const content = await loadCourseContent(c.id).catch(() =>
        ({ lectures: [], files: [], quizzes: [] }));
      const row = (icon, item, kind) => `<div class="row"><div class="ic">${icon}</div>
        <div class="meta"><b>${esc(item.title)}</b>
          <span>${esc(c.title)}${item.published ? " • منشور" : " • مسودة"}${item.objectKey ? " • مرفوع داخل المنصة" : ""}</span></div>
        <button class="btn btn-gold btn-sm" data-action="edit-content"
          data-kind="${kind}" data-id="${item.id}" data-course="${c.id}">✏️ تعديل</button>
        <button class="btn btn-danger btn-sm" data-action="delete-content"
          data-kind="${kind}" data-id="${item.id}" data-course="${c.id}"
          data-key="${esc(item.objectKey || "")}">حذف</button></div>`;
      blocks.push(`<h3 style="margin:20px 0 10px">📚 ${esc(c.title)}</h3>
        <div class="list">
          ${content.lectures.map((l) => row("🎬", l, "lectures")).join("")}
          ${content.files.map((f) => row("📁", f, "files")).join("")}
          ${content.quizzes.map((q) => `<div class="row"><div class="ic">${(q.questions || []).length ? "⚡" : "🔗"}</div>
            <div class="meta"><b>${esc(q.title)}</b><span>${esc(c.title)}${q.published ? " • منشور" : " • مسودة"}${q.externalUrl ? " • 🔗 امتحان خارجي" : ""}</span></div>
            <button class="btn btn-gold btn-sm" data-action="edit-content"
              data-kind="quizzes" data-id="${q.id}" data-course="${c.id}">✏️ تعديل</button>
            ${(q.questions || []).length ? `<button class="btn btn-gold btn-sm" data-action="edit-quiz-answers"
              data-id="${q.id}" data-course="${c.id}">✏️ الإجابات</button>` : ""}
            <button class="btn btn-ghost btn-sm" data-action="edit-quiz-external"
              data-id="${q.id}" data-course="${c.id}">🔗 رابط خارجي</button>
            <button class="btn btn-danger btn-sm" data-action="delete-content"
              data-kind="quizzes" data-id="${q.id}" data-course="${c.id}" data-key="">حذف</button></div>`).join("")}
          ${!content.lectures.length && !content.files.length && !content.quizzes.length
            ? `<div class="empty">لا يوجد محتوى بعد.</div>` : ""}
        </div>`);
    }
    return adminShell(blocks.join("") || `<div class="empty">${isAdmin ? "أنشئ كورس أولاً." : "لا توجد كورسات بعد — الأدمن ينشئ الكورس أولاً."}</div>`);
  }
  return adminShell("");
}

/* Direct admin enrollment: from the students list, pick a student and
 * activate any course for him — no activation code needed. Codes stay
 * available as the other way to enroll. */
function openAdminEnroll(studentUid, studentName) {
  if (!isAdmin) { toast("⛔ تفعيل الكورسات للطلاب للأدمن فقط"); return; }
  if (!courses.length) { toast("⚠️ أنشئ كورساً أولاً"); return; }
  const enrolledIds = new Set(
    (studentsPage.rows.find((s) => s.id === studentUid)?.enrolled || []).map((e) => e.courseId));
  openModal(`
    <h2>🎓 تفعيل كورس للطالب</h2>
    <p style="color:var(--muted);margin:8px 0 18px;line-height:1.9">
      الطالب: <b style="color:var(--gold2)">${esc(studentName || "")}</b><br>
      اختر الكورس وسيُفعَّل على حسابه فوراً في كل أجهزته — بدون كود تفعيل.</p>
    <div class="list">
      ${courses.map((c) => {
        const already = enrolledIds.has(c.id);
        return `<div class="row"><div class="ic">📚</div>
          <div class="meta"><b>${esc(c.title)}</b>
            <span>${esc(c.badge || "")} • ${c.accessType === "open" ? "مفتوح" : "بكود تفعيل"}</span></div>
          ${already
            ? `<span class="badge teal">✅ مفعّل بالفعل</span>`
            : `<button class="btn btn-gold btn-sm" data-action="admin-enroll-course"
                data-uid="${esc(studentUid)}" data-course="${esc(c.id)}"
                data-name="${esc(studentName || "")}">تفعيل هذا الكورس</button>`}
        </div>`;
      }).join("")}
    </div>`);
}


/* Edit existing course content (admin + moderator). Course settings,
 * prices/access of the course itself, roles and platform settings stay
 * admin-only; this only edits a lecture/file/summary/quiz document. */
async function openEditContent(kind, id) {
  if (!canManageContent()) { toast("⛔ تعديل المحتوى للأدمن أو المشرف فقط"); return; }
  if (!["lectures", "files", "quizzes"].includes(kind)) return;
  const { doc, getDoc, updateDoc, serverTimestamp } = fb.api.fs;
  const snap = await getDoc(doc(fb.db, kind, id)).catch(() => null);
  if (!snap?.exists()) { toast("⚠️ العنصر غير موجود"); return; }
  const item = { id: snap.id, ...snap.data() };
  const label = kind === "lectures" ? "محاضرة" : kind === "files"
    ? (item.category === "ملخص" ? "ملخص" : "ملف") : "كويز / امتحان";
  const extra = kind === "lectures" ? `
      <div class="grid2">
        <div class="field"><label>الفصل / الشابتر</label>
          <input id="ec-chapter" value="${esc(item.chapter || "")}"></div>
        <div class="field"><label>المدة (نص للعرض)</label>
          <input id="ec-duration" value="${esc(item.duration || "")}"></div>
      </div>
      <div class="grid2">
        <div class="field"><label>سعر المحاضرة منفردة (جنيه)</label>
          <input id="ec-price" type="number" min="0" value="${item.price || 0}"></div>
        <div class="field"><label>سعر الفصل كاملاً (جنيه)</label>
          <input id="ec-chapter-price" type="number" min="0" value="${item.chapterPrice || 0}"></div>
      </div>
      ${item.provider === "youtube" ? `<div class="field"><label>رابط يوتيوب</label>
        <input id="ec-youtube" type="url" dir="ltr" style="text-align:left"
          value="https://youtu.be/${esc(item.youtubeId || "")}"></div>` : ""}
      <div class="field"><label>رابط جوجل درايف (ارفع من هنا أو اختر من درايف أو الصق رابط — لو مليته المحاضرة هتشتغل من درايف)</label>
        <input id="ec-drive" type="url" dir="ltr" style="text-align:left"
          value="${esc(item.driveUrl || "")}" placeholder="مثال: https://drive.google.com/file/d/XXXX/view">
        ${driveButtons({ target: "ec-drive", title: "ec-title", status: "ec-drive-status",
          accept: "video/*,audio/*", mimeTypes: "video/*,audio/*", progress: "" })}</div>`
    : kind === "files" ? `
      <div class="field"><label>التصنيف</label>
        <select id="ec-category">${["ملخص", "محاضرة مكتوبة", "أسئلة", "جداول", "أخرى"]
          .map((c) => `<option ${item.category === c ? "selected" : ""}>${c}</option>`).join("")}</select></div>
      <div class="field"><label>رابط جوجل درايف (ارفع من هنا أو اختر من درايف أو الصق رابط — لو مليته الملف هيتفتح من درايف)</label>
        <input id="ec-drive" type="url" dir="ltr" style="text-align:left"
          value="${esc(item.driveUrl || "")}" placeholder="مثال: https://drive.google.com/file/d/XXXX/view">
        ${driveButtons({ target: "ec-drive", title: "ec-title", status: "ec-drive-status",
          accept: item.category === "ملخص" ? "application/pdf,.pdf" : "",
          mimeTypes: item.category === "ملخص" ? "application/pdf" : "", progress: "" })}</div>
      <div class="field"><label>محتوى نصي (اختياري)</label>
        <textarea id="ec-rich" rows="4">${esc(item.richContent || "")}</textarea></div>`
    : `
      <div class="grid2">
        <div class="field"><label>المدة بالدقائق (0 = بدون مؤقت)</label>
          <input id="ec-duration" type="number" min="0" max="600" value="${item.duration || 0}"></div>
        <div class="field"><label>نسبة النجاح %</label>
          <input id="ec-pass" type="number" min="1" max="100" value="${item.passScore || 60}"></div>
      </div>
      <div class="field"><label>عدد المحاولات (0 = غير محدود)</label>
        <input id="ec-max-attempts" type="number" min="0" max="10" value="${item.maxAttempts ?? 0}"></div>
      <div class="field"><label style="display:flex;gap:10px;align-items:center">
        <input id="ec-final" type="checkbox" style="width:auto" ${item.isFinal ? "checked" : ""}>
        🏆 امتحان نهائي</label></div>`;
  openModal(`
    <h2>✏️ تعديل ${label} — ${esc(item.title || "")}</h2>
    <form id="edit-content-form" style="margin-top:16px">
      <div class="field"><label>العنوان</label>
        <input id="ec-title" required value="${esc(item.title || "")}"></div>
      <div class="field"><label>الوصف</label>
        <textarea id="ec-desc" rows="3">${esc(item.description || "")}</textarea></div>
      ${extra}
      <div class="field"><label>الحالة</label>
        <select id="ec-published">
          <option value="true" ${item.published ? "selected" : ""}>منشور — يظهر للطلاب</option>
          <option value="false" ${!item.published ? "selected" : ""}>مسودة — مخفي</option>
        </select></div>
      <button class="btn btn-gold" type="submit" style="width:100%">💾 حفظ التعديلات</button>
    </form>`, true);
  bindDriveButtons();
  $("edit-content-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const patch = {
      title: $("ec-title").value.trim(),
      description: $("ec-desc").value.trim(),
      published: $("ec-published").value === "true",
      updatedAt: serverTimestamp(),
    };
    if (!patch.title) { toast("⚠️ اكتب العنوان"); return; }
    if (kind === "lectures") {
      patch.chapter = $("ec-chapter").value.trim();
      patch.duration = $("ec-duration").value.trim();
      patch.price = Math.max(0, parseInt($("ec-price").value, 10) || 0);
      patch.chapterPrice = Math.max(0, parseInt($("ec-chapter-price").value, 10) || 0);
      if ($("ec-youtube")) {
        const youtubeId = extractYoutubeId($("ec-youtube").value);
        if (!youtubeId) { toast("⚠️ رابط يوتيوب غير صحيح"); return; }
        patch.youtubeId = youtubeId;
      }
      if ($("ec-drive")?.value.trim()) {
        const driveUrl = $("ec-drive").value.trim();
        const driveId = extractDriveId(driveUrl);
        if (!driveId) { toast("⚠️ رابط درايف غير صحيح"); return; }
        patch.driveUrl = driveUrl; patch.driveId = driveId;
        patch.provider = "drive"; patch.youtubeId = "";
      }
    } else if (kind === "files") {
      patch.category = $("ec-category").value;
      patch.richContent = $("ec-rich").value.trim();
      if ($("ec-drive")?.value.trim()) {
        const driveUrl = $("ec-drive").value.trim();
        const driveId = extractDriveId(driveUrl);
        if (!driveId) { toast("⚠️ رابط درايف غير صحيح"); return; }
        patch.driveUrl = driveUrl; patch.driveId = driveId;
        patch.provider = "drive";
      }
    } else {
      patch.duration = Math.max(0, parseInt($("ec-duration").value, 10) || 0);
      patch.passScore = Math.min(100, Math.max(1, parseInt($("ec-pass").value, 10) || 60));
      patch.isFinal = $("ec-final").checked === true;
      patch.maxAttempts = patch.isFinal ? 1
        : Math.max(0, parseInt($("ec-max-attempts").value, 10) || 0);
    }
    try {
      await updateDoc(doc(fb.db, kind, id), patch);
      await audit("content_updated", { kind, id, courseId: item.courseId });
      contentCache.delete(item.courseId);
      closeModal();
      toast("✅ تم حفظ تعديلات المحتوى");
      await refreshAll(); render();
    } catch (err) { toast(`⚠️ ${err.message || "تعذر حفظ التعديلات"}`); }
  });
}

/* ---------------- per-course control panel ---------------- */
async function openCourseManage(courseId) {
  if (!isAdmin) { toast("⛔ إعدادات الكورس والأكواد للأدمن فقط — عدّل المحتوى من إدارة المحتوى"); return; }
  const c = courseById(courseId);
  if (!c) return;
  const content = await loadCourseContent(courseId).catch(() => ({ lectures: [], files: [], quizzes: [] }));
  const contentRow = (kind, items, label) => items.length ? `
    <h3 style="margin:16px 0 8px">${label} (${items.length})</h3>
    <div class="list">${items.map((it) => `<div class="row"><div class="ic">${kind === "lectures" ? "🎬" : kind === "files" ? "📁" : "📝"}</div>
      <div class="meta"><b>${esc(it.title)}</b>
        <span>${it.chapter ? esc(it.chapter) + " • " : ""}${it.published ? "منشور" : "مسودة"}</span></div>
      <button class="btn btn-danger btn-sm" data-action="delete-content" data-kind="${kind}"
        data-id="${it.id}" data-course="${courseId}" ${it.objectKey ? `data-key="${esc(it.objectKey)}"` : ""}>حذف</button>
    </div>`).join("")}</div>` : "";
  openModal(`
    <h2>⚙️ إدارة الكورس — ${esc(c.title)}</h2>
    <p style="color:var(--muted);margin:8px 0 18px;line-height:1.9">لوحة تحكم كاملة بهذا الكورس: عدّل بياناته، غيّر نوع الوصول والسعر والغلاف، أو احذف أي محاضرة/ملف/كويز من جواه — من غير ما تمسح الكورس وتبدأ من جديد.</p>
    <form id="manage-course-form">
      <div class="field"><label>عنوان الكورس</label>
        <input id="mc-title" required value="${esc(c.title)}"></div>
      <div class="field"><label>شارة / تصنيف</label>
        <input id="mc-badge" value="${esc(c.badge || "")}"></div>
      <div class="field"><label>وصف الكورس</label>
        <textarea id="mc-desc" rows="3">${esc(c.description || "")}</textarea></div>
      <div class="grid2">
        <div class="field"><label>نوع الوصول</label>
          <select id="mc-access">
            <option value="locked" ${c.accessType !== "open" ? "selected" : ""}>بكود تفعيل (مدفوع)</option>
            <option value="open" ${c.accessType === "open" ? "selected" : ""}>مفتوح لكل الطلاب</option>
          </select></div>
        <div class="field"><label>الحالة</label>
          <select id="mc-published">
            <option value="true" ${c.published ? "selected" : ""}>منشور — يظهر للطلاب</option>
            <option value="false" ${!c.published ? "selected" : ""}>مسودة — مخفي</option>
          </select></div>
        <div class="field"><label>سعر الكورس كاملاً (جنيه — 0 = مجاني)</label>
          <input id="mc-price" type="number" value="${c.price || 0}" min="0"></div>
        <div class="field"><label>🖼️ تغيير صورة الغلاف (اختياري)</label>
          <input id="mc-cover" type="file" accept="image/*"></div>
      </div>
      <div class="field"><label>أو غلاف من جوجل درايف (ارفع من هنا أو الصق رابط — لو مليته هو اللي هيتستخدم)</label>
        <input id="mc-cover-drive" type="url" placeholder="مثال: https://drive.google.com/file/d/XXXX/view" style="direction:ltr;text-align:left">
        ${driveButtons({ target: "mc-cover-drive", title: "", status: "mc-cover-drive-status",
          accept: "image/*", mimeTypes: "image/*", progress: "" })}</div>
      ${c.coverImage ? `<div style="margin-bottom:10px"><img loading="lazy" decoding="async" src="${c.coverImage}" alt="الغلاف الحالي" style="width:100%;max-height:160px;object-fit:cover;border-radius:12px;border:1px solid var(--line)"><div style="color:var(--muted);font-size:.82rem;margin-top:4px">الغلاف الحالي — اختار صورة جديدة فوق لتغييره.</div></div>` : ""}
      <button class="btn btn-gold" type="submit">💾 حفظ التعديلات</button>
    </form>
    <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap">
      <button class="btn btn-ghost btn-sm" data-action="manage-codes" data-id="${courseId}">🔑 توليد أكواد تفعيل لهذا الكورس</button>
      <button class="btn btn-ghost btn-sm" data-action="open-course" data-id="${courseId}">👁️ معاينة الكورس</button>
    </div>
    ${contentRow("lectures", content.lectures, "🎬 المحاضرات")}
    ${contentRow("files", content.files, "📁 الملفات")}
    ${contentRow("quizzes", content.quizzes, "📝 الكويزات")}
    ${!content.lectures.length && !content.files.length && !content.quizzes.length
      ? `<div class="empty">لا يوجد محتوى في هذا الكورس بعد.</div>` : ""}`,
    true);
  bindDriveButtons();
  $("manage-course-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const { doc, updateDoc, serverTimestamp } = fb.api.fs;
    try {
      const coverImage = driveCoverImage("mc-cover-drive")
        || await readImageDataUrl("mc-cover", 900, 0.8);
      if (coverImage && coverImage.length > 700000) { toast("⚠️ صورة الغلاف كبيرة — اختار صورة أصغر أو أوضح"); return; }
      const patch = {
        title: $("mc-title").value.trim(), badge: $("mc-badge").value.trim(),
        description: $("mc-desc").value.trim(),
        accessType: $("mc-access").value === "open" ? "open" : "locked",
        published: $("mc-published").value === "true",
        price: Math.max(0, parseInt($("mc-price").value, 10) || 0),
        updatedAt: serverTimestamp(),
      };
      if (coverImage) patch.coverImage = coverImage;
      await updateDoc(doc(fb.db, "courses", courseId), patch);
      await audit("course_updated", { courseId });
      contentCache.delete(courseId);
      closeModal();
      toast("✅ تم حفظ تعديلات الكورس");
      await refreshAll(); render();
    } catch (err) { toast(`⚠️ ${err.message || "تعذر حفظ التعديلات"}`); }
  });
}

/* Animated hero counters: count up from 0 to the target number. */
function animateCounters() {
  if (window.innerWidth < 760 || uxReducedMotion()) return;
  document.querySelectorAll(".count[data-count]").forEach((el) => {
    if (el.textContent.trim() === "—") return; // guests: keep the dash
    const target = parseInt(el.dataset.count, 10) || 0;
    const start = performance.now(), dur = 900;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / dur);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

/* ---------------- admin actions ---------------- */
async function audit(action, details = {}) {
  const { collection, addDoc, serverTimestamp } = fb.api.fs;
  await addDoc(collection(fb.db, "auditLog"),
    { action, details, by: user.uid, createdAt: serverTimestamp() }).catch(() => {});
}
function showUpload(prefix, pct, label) {
  const box = $(`${prefix}-progress`);
  if (box) box.classList.remove("hidden");
  if ($(`${prefix}-progress-bar`)) $(`${prefix}-progress-bar`).style.width = `${pct}%`;
  if (label && $(`${prefix}-progress-label`)) {
    $(`${prefix}-progress-label`).textContent = `${label} ${pct}%`;
  }
}

/* Google Drive direct upload / Picker buttons (assets/drive-upload.js).
   Uploads go straight to the admin's Drive; the link auto-fills. */
function driveButtons({ target, title = "", status, accept = "", mimeTypes = "", progress = "" }) {
  return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
      <button class="btn btn-emerald btn-sm" type="button" data-drive-upload
        data-drive-target="${target}" data-title-target="${title}"
        data-status-target="${status}" data-accept="${accept}"
        data-progress-prefix="${progress}">📤 ارفع على درايف من هنا</button>
      <button class="btn btn-ghost btn-sm" type="button" data-drive-pick
        data-drive-target="${target}" data-title-target="${title}"
        data-status-target="${status}" data-mime-types="${mimeTypes}">📁 اختر من درايف</button>
    </div>
    <small id="${status}" style="color:var(--muted);display:block;margin-top:6px;line-height:1.8">
      دوس «ارفع على درايف من هنا» واختار الملف من جهازك — هيترفع على درايف بتاعك
      واللينك هيتملى لوحده. أو «اختر من درايف» لملف موجود أصلًا.</small>`;
}

/* Idempotent (drive-upload.js marks bound buttons): safe to call again
 * when a modal with Drive buttons opens after the admin page rendered. */
function bindDriveButtons() {
  initDriveUpload({
    config: googleDriveConfig, toast, canManageContent, showUpload,
    getLoginHint: () => user?.email || "",
  });
}
function bindAdminForms() {
  bindDriveButtons();
  document.querySelectorAll(".admin-answer-form").forEach((f) => {
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const text = f.querySelector(".aa-text").value.trim();
      if (!text) return;
      const { doc, updateDoc, serverTimestamp } = fb.api.fs;
      try {
        await updateDoc(doc(fb.db, "lectureQuestions", f.dataset.id), {
          answer: text, status: "answered", answeredBy: user.uid,
          updatedAt: serverTimestamp(),
        });
        toast("📩 تم نشر ردك — السؤال ظهر الآن لكل طلاب الكورس");
        render();
      } catch (err) { toast(`⚠️ ${err.message || "تعذر نشر الرد"}`); }
    });
  });
  const packageForm = $("package-form");
  if (packageForm) {
    const loadPkLectures = async () => {
      const cid = $("pk-course").value;
      if (!cid) return;
      const content = await loadCourseContent(cid).catch(() => ({ lectures: [] }));
      $("pk-lectures").innerHTML = content.lectures.length
        ? content.lectures.map((l) => `<label class="row" style="cursor:pointer">
            <input type="checkbox" class="pk-lecture" value="${l.id}" style="width:auto">
            <span style="margin-inline-start:8px">${esc(l.title)}${l.chapter ? ` — ${esc(l.chapter)}` : ""}</span>
          </label>`).join("")
        : `<p style="color:var(--muted)">لا توجد محاضرات في هذا الكورس بعد.</p>`;
    };
    $("pk-course").addEventListener("change", loadPkLectures);
    loadPkLectures();
    packageForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!isAdmin) { toast("⛔ الباقات للأدمن فقط"); return; }
      const lectureIds = [...document.querySelectorAll(".pk-lecture:checked")].map((c) => c.value);
      if (!lectureIds.length) { toast("⚠️ اختار محاضرة واحدة على الأقل للباقة"); return; }
      const { collection, addDoc, serverTimestamp } = fb.api.fs;
      try {
        const coverImage = driveCoverImage("pk-cover-drive")
          || await readImageDataUrl("pk-cover", 900, 0.8);
        if (coverImage && coverImage.length > 700000) { toast("⚠️ صورة الغلاف كبيرة — اختار صورة أصغر أو أوضح"); return; }
        await addDoc(collection(fb.db, "packages"), {
          courseId: $("pk-course").value, title: $("pk-title").value.trim(),
          price: Math.max(0, parseInt($("pk-price").value, 10) || 0),
          lectureIds, published: true, coverImage,
          createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        });
        toast(`📦 تم إنشاء الباقة — ${lectureIds.length} محاضرة`);
        render();
      } catch (err) { toast(`⚠️ ${err.message || "تعذر إنشاء الباقة"}`); }
    });
  }
  const paySettingsForm = $("payment-settings-form");
  if (paySettingsForm) paySettingsForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdmin) { toast("⛔ إعدادات الدفع للأدمن فقط"); return; }
    const { doc, setDoc, serverTimestamp } = fb.api.fs;
    try {
      await setDoc(doc(fb.db, "settings", "payment"), {
        instapay: $("ps-instapay").value.trim(),
        vodafone: $("ps-vodafone").value.trim(),
        updatedAt: serverTimestamp(),
      }, { merge: true });
      paymentSettings = { instapay: $("ps-instapay").value.trim(),
        vodafone: $("ps-vodafone").value.trim() };
      toast("💳 تم حفظ أرقام الدفع — ستظهر للطلاب عند الاشتراك");
    } catch (err) { toast(`⚠️ ${err.message || "تعذر حفظ الأرقام"}`); }
  });
  const courseForm = $("admin-course-form");
  if (courseForm) courseForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdmin) { toast("⛔ إنشاء الكورسات وإعداداتها للأدمن فقط"); return; }
    const { doc, setDoc, serverTimestamp, collection } = fb.api.fs;
    try {
      const coverImage = driveCoverImage("ac-cover-drive")
        || await readImageDataUrl("ac-cover", 900, 0.8);
      if (coverImage && coverImage.length > 700000) { toast("⚠️ صورة الغلاف كبيرة — اختار صورة أصغر أو أوضح"); return; }
      const ref = doc(collection(fb.db, "courses"));
      await setDoc(ref, {
        title: $("ac-title").value.trim(), badge: $("ac-badge").value.trim(),
        description: $("ac-desc").value.trim(),
        accessType: $("ac-access").value === "open" ? "open" : "locked",
        published: $("ac-published").value === "true",
        price: Math.max(0, parseInt($("ac-price").value, 10) || 0),
        coverImage,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      });
      await audit("course_created", { courseId: ref.id });
      // Admin owns the course: enroll him immediately so he can preview
      // lectures/files/quizzes without any activation code.
      await ensureAdminEnrollment(ref.id);
      toast("🏛️ تم إنشاء الكورس — ولّد أكواد تفعيل للطلاب من تبويب الأكواد");
      await refreshAll(); render();
    } catch (err) { toast(`⚠️ ${err.message || "تعذر إنشاء الكورس"}`); }
  });

  const lectureForm = $("admin-lecture-form");
  const alSource = $("al-source");
  if (alSource) alSource.addEventListener("change", () => {
    const yt = alSource.value === "youtube";
    const dr = alSource.value === "drive";
    $("al-youtube-wrap").style.display = yt ? "" : "none";
    $("al-drive-wrap").style.display = dr ? "" : "none";
    $("al-file").required = !(yt || dr); [$("al-file"), $("al-file-720"), $("al-file-360")].forEach((el) => { if (el) el.closest(".field").style.display = (yt || dr) ? "none" : ""; });
  });
  if (lectureForm) lectureForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!canManageContent()) { toast("⛔ إضافة المحاضرات للأدمن أو المشرف فقط"); return; }
    const courseId = $("al-course").value;
    const source = $("al-source")?.value || "drive";
    const { doc, setDoc, serverTimestamp, collection } = fb.api.fs;
    const ref = doc(collection(fb.db, "lectures"));
    const btn = lectureForm.querySelector("[type=submit]");
    btn.disabled = true;
    try {
      // YouTube (unlisted) lecture: no upload, no storage used. The video
      // plays embedded inside the platform (rel=0, modest branding).
      if (source === "youtube") {
        const youtubeId = extractYoutubeId($("al-youtube").value);
        if (!youtubeId) { toast("⚠️ حط رابط يوتيوب صحيح وخلي الفيديو غير مدرج (Unlisted) مش خاص"); btn.disabled = false; return; }
        await setDoc(ref, {
          courseId, title: $("al-title").value.trim(),
          chapter: $("al-chapter").value.trim(), duration: $("al-duration").value.trim(),
          description: $("al-desc").value.trim(), published: true,
          price: Math.max(0, parseInt($("al-price").value, 10) || 0),
          chapterPrice: Math.max(0, parseInt($("al-chapter-price").value, 10) || 0),
          provider: "youtube", youtubeId, objectKey: "", renditionKeys: {},
          fileName: "", mimeType: "video/youtube", sizeBytes: 0,
          processingStatus: "ready_original",
          createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        });
        await audit("lecture_youtube", { courseId, lectureId: ref.id });
        toast("▶️ تم نشر المحاضرة من يوتيوب — تشتغل جوه المنصة");
        contentCache.delete(courseId);
        await refreshAll(); render();
        return;
      }
      if (source === "drive") {
        const driveUrl = $("al-drive").value.trim();
        const driveId = extractDriveId(driveUrl);
        if (!driveId) { toast("⚠️ حط رابط ملف فيديو على جوجل درايف (مش فولدر) وخليه مشاركًا: أي شخص لديه الرابط"); btn.disabled = false; return; }
        await setDoc(ref, {
          courseId, title: $("al-title").value.trim(),
          chapter: $("al-chapter").value.trim(), duration: $("al-duration").value.trim(),
          description: $("al-desc").value.trim(), published: true,
          price: Math.max(0, parseInt($("al-price").value, 10) || 0),
          chapterPrice: Math.max(0, parseInt($("al-chapter-price").value, 10) || 0),
          provider: "drive", driveId, driveUrl, objectKey: "", renditionKeys: {},
          fileName: "", mimeType: "video/drive", sizeBytes: 0,
          processingStatus: "ready_original",
          createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        });
        await audit("lecture_drive", { courseId, lectureId: ref.id });
        toast("📁 تم نشر المحاضرة من جوجل درايف — تشتغل جوه المنصة");
        contentCache.delete(courseId);
        await refreshAll(); render();
        return;
      }
      if (!mediaReady()) { toast(MEDIA_SETUP_MSG); btn.disabled = false; return; }
      const file = $("al-file").files[0];
      if (!file) { toast("⚠️ اختر ملف المحاضرة"); btn.disabled = false; return; }
      const objectKey = await directUpload(file,
        { courseId, kind: "lecture", ownerId: ref.id },
        (pct) => showUpload("al", pct, "⏳ جاري رفع المحاضرة داخل المنصة..."));
      const renditionKeys = {};
      for (const q of ["720", "360"]) {
        const rf = $(`al-file-${q}`).files[0];
        if (rf) {
          renditionKeys[q] = await directUpload(rf,
            { courseId, kind: "lecture", ownerId: ref.id, rendition: q },
            (pct) => showUpload("al", pct, `⏳ جاري رفع نسخة ${q}p...`));
        }
      }
      await setDoc(ref, {
        courseId, title: $("al-title").value.trim(),
        chapter: $("al-chapter").value.trim(), duration: $("al-duration").value.trim(),
        description: $("al-desc").value.trim(), published: true,
        price: Math.max(0, parseInt($("al-price").value, 10) || 0),
        chapterPrice: Math.max(0, parseInt($("al-chapter-price").value, 10) || 0),
        provider: "direct_upload", objectKey, renditionKeys,
        fileName: file.name, mimeType: file.type, sizeBytes: file.size,
        processingStatus: Object.keys(renditionKeys).length
          ? "ready_with_renditions" : "ready_original",
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      });
      await audit("lecture_uploaded", { courseId, lectureId: ref.id });
      toast("🎬 تم رفع المحاضرة داخل المنصة ونشرها للطلاب المشتركين");
      contentCache.delete(courseId);
      await refreshAll(); render();
    } catch (err) { toast(`⚠️ ${err.message || "تعذر رفع المحاضرة"}`); btn.disabled = false; }
  });

  const fileForm = $("admin-file-form");
  if (fileForm) fileForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!canManageContent()) { toast("⛔ إضافة الملفات للأدمن أو المشرف فقط"); return; }
    const courseId = $("af-course").value;
    const file = $("af-file").files[0];
    const richContent = $("af-rich").value.trim();
    const driveUrl = $("af-drive").value.trim();
    const { doc, setDoc, serverTimestamp, collection } = fb.api.fs;
    const ref = doc(collection(fb.db, "files"));
    const btn = fileForm.querySelector("[type=submit]");
    btn.disabled = true;
    try {
      // Google Drive file: no upload, no storage used. The student opens
      // the Drive file directly from the platform.
      if (driveUrl) {
        const driveId = extractDriveId(driveUrl);
        if (!driveId) { toast("⚠️ حط رابط ملف فيديو على جوجل درايف (مش فولدر) وخليه مشاركًا: أي شخص لديه الرابط"); btn.disabled = false; return; }
        await setDoc(ref, {
          courseId, title: $("af-title").value.trim(), category: $("af-category").value,
          description: $("af-desc").value.trim(), richContent, published: true,
          provider: "drive", driveUrl, driveId, objectKey: "",
          fileName: "", mimeType: "", sizeBytes: 0,
          createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        });
        await audit("file_drive", { courseId, fileId: ref.id });
        toast("📁 تم ربط الملف من جوجل درايف ونشره");
        contentCache.delete(courseId);
        await refreshAll(); render();
        return;
      }
      if (!file && !richContent) { toast("⚠️ اختر ملفاً أو اكتب محتوى نصياً"); btn.disabled = false; return; }
      if (file && !mediaReady()) { toast(MEDIA_SETUP_MSG); btn.disabled = false; return; }
      const objectKey = file ? await directUpload(file,
        { courseId, kind: "file", ownerId: ref.id },
        (pct) => showUpload("af", pct, "⏳ جاري رفع الملف داخل المنصة...")) : "";
      await setDoc(ref, {
        courseId, title: $("af-title").value.trim(), category: $("af-category").value,
        description: $("af-desc").value.trim(), richContent, published: true,
        provider: file ? "direct_upload" : "rich_text", objectKey,
        fileName: file ? file.name : "", mimeType: file ? file.type : "",
        sizeBytes: file ? file.size : 0,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      });
      await audit("file_uploaded", { courseId, fileId: ref.id });
      toast("📁 تم رفع الملف بصيغته الأصلية ونشره داخل المنصة");
      contentCache.delete(courseId);
      await refreshAll(); render();
    } catch (err) { toast(`⚠️ ${err.message || "تعذر رفع الملف"}`); btn.disabled = false; }
  });

  const summaryForm = $("admin-summary-form");
  if (summaryForm) summaryForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!canManageContent()) { toast("⛔ إضافة الملخصات للأدمن أو المشرف فقط"); return; }
    const courseId = $("as-course").value;
    const driveUrl = $("as-drive").value.trim();
    const driveId = extractDriveId(driveUrl);
    const btn = summaryForm.querySelector("[type=submit]");
    if (!driveId) { toast("⚠️ حط رابط ملف PDF على جوجل درايف (مش فولدر) وخليه مشاركًا: أي شخص لديه الرابط"); return; }
    btn.disabled = true;
    try {
      const { doc, setDoc, serverTimestamp, collection } = fb.api.fs;
      const ref = doc(collection(fb.db, "files"));
      await setDoc(ref, {
        courseId, title: $("as-title").value.trim(), category: "ملخص",
        description: $("as-desc").value.trim(), richContent: "", published: true,
        provider: "drive", driveUrl, driveId, objectKey: "",
        fileName: "", mimeType: "application/pdf", sizeBytes: 0,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      });
      await audit("summary_drive", { courseId, fileId: ref.id });
      toast("📝 تم نشر الملخص في تبويب ملخصات الكورس");
      contentCache.delete(courseId);
      await refreshAll(); render();
    } catch (err) { toast(`⚠️ ${err.message || "تعذر نشر الملخص"}`); btn.disabled = false; }
  });

  const quizForm = $("admin-quiz-form");
  if (quizForm) {
    addQuizQuestionBlock();
    const syncQuizType = () => {
      const external = $("aq-type")?.value === "external";
      $("aq-external-field")?.classList.toggle("hidden", !external);
      $("aq-questions")?.classList.toggle("hidden", external);
      $("aq-add-q")?.classList.toggle("hidden", external);
      for (const id of ["aq-duration", "aq-pass", "aq-max-attempts", "aq-final"])
        $(id)?.closest(".field")?.classList.toggle("hidden", external);
      const submitBtn = $("aq-submit");
      if (submitBtn) submitBtn.textContent = external
        ? "🔗 نشر الامتحان الخارجي" : "⚡ نشر الكويز";
    };
    $("aq-type")?.addEventListener("change", syncQuizType);
    syncQuizType();
    quizForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!canManageContent()) { toast("⛔ إضافة الكويزات والامتحانات للأدمن أو المشرف فقط"); return; }
      if ($("aq-type")?.value === "external") {
        const info = normalizeExternalExamUrl($("aq-external-url").value);
        if (!info) { toast("⚠️ الصق رابط امتحان خارجي صحيح (https) — مثال: رابط Google Forms"); return; }
        const { doc, setDoc, serverTimestamp, collection } = fb.api.fs;
        const ref = doc(collection(fb.db, "quizzes"));
        const courseId = $("aq-course").value;
        try {
          await setDoc(ref, {
            courseId, title: $("aq-title").value.trim(),
            type: "external", externalUrl: info.url,
            externalProvider: info.provider, embedUrl: info.embedUrl,
            duration: 0, passScore: 0, maxAttempts: 0, isFinal: false,
            description: $("aq-desc").value.trim(), published: true,
            questions: [], answerSalt: "", answerHashes: [],
            gradingMode: "external_link",
            createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
          });
          await audit("quiz_created", { courseId, quizId: ref.id, external: true });
          toast(info.embedUrl
            ? "🔗 تم نشر الامتحان الخارجي — هيظهر جوه المنصة للطلاب"
            : "🔗 تم نشر الامتحان الخارجي — هيفتح للطلاب في تاب جديد");
          contentCache.delete(courseId);
          await refreshAll(); render();
        } catch (err) { toast(`⚠️ ${err.message || "تعذر نشر الامتحان الخارجي"}`); }
        return;
      }
      const blocks = [...document.querySelectorAll(".builder-q")];
      const questions = blocks.map((b) => ({
        q: b.querySelector(".bq-text").value.trim(),
        options: [0, 1, 2, 3].map((i) => b.querySelector(`.bq-opt${i}`).value.trim()),
        correct: parseInt(b.querySelector(".bq-correct").value, 10),
        explanation: b.querySelector(".bq-exp").value.trim(),
      })).filter((q) => q.q && q.options.every(Boolean));
      if (!questions.length) { toast("⚠️ أضف سؤالاً كاملاً واحداً على الأقل (نص + 4 اختيارات)"); return; }
      const { doc, setDoc, serverTimestamp, collection } = fb.api.fs;
      const ref = doc(collection(fb.db, "quizzes"));
      const answerSalt = [...crypto.getRandomValues(new Uint8Array(16))]
        .map((b) => b.toString(16).padStart(2, "0")).join("");
      try {
        const answerHashes = [];
        for (let i = 0; i < questions.length; i++) {
          answerHashes.push(await sha256Hex(
            `${answerSalt}:${ref.id}:${i}:${questions[i].correct}`));
        }
        const courseId = $("aq-course").value;
        const isFinal = $("aq-final")?.checked === true;
        await setDoc(ref, {
          courseId, title: $("aq-title").value.trim(),
          duration: parseInt($("aq-duration").value, 10) || (isFinal ? 60 : 0),
          passScore: parseInt($("aq-pass").value, 10) || 60,
          maxAttempts: isFinal ? 1 : (parseInt($("aq-max-attempts").value, 10) || 0),
          isFinal,
          description: $("aq-desc").value.trim(), published: true,
          type: "internal", externalUrl: "", externalProvider: "", embedUrl: "",
          questions: questions.map(({ q, options }) => ({ q, options })),
          answerSalt, answerHashes, gradingMode: "spark_hash",
          createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        });
        // Private keys for the optional future server-grading path + bank.
        await setDoc(doc(fb.db, "quizAnswerKeys", ref.id), {
          correctAnswers: questions.map((q) => q.correct),
          explanations: questions.map((q) => q.explanation),
          updatedAt: serverTimestamp(),
        });
        for (const q of questions) {
          const qRef = doc(collection(fb.db, "questionBank"));
          await setDoc(qRef, {
            courseId, q: q.q, options: q.options, published: true,
            quizId: ref.id, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
        await audit("quiz_created", { courseId, quizId: ref.id });
        toast("⚡ تم نشر الكويز — تصحيح فوري وحفظ نتيجة على كل الأجهزة");
        contentCache.delete(courseId);
        await refreshAll(); render();
      } catch (err) { toast(`⚠️ ${err.message || "تعذر نشر الكويز"}`); }
    });
  }

  const codesForm = $("admin-codes-form");
  if (codesForm) codesForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdmin) { toast("⛔ أكواد التفعيل للأدمن فقط"); return; }
    const { doc, writeBatch, serverTimestamp, Timestamp } = fb.api.fs;
    const courseId = $("acd-course").value;
    const count = Math.max(1, Math.min(500, Number($("acd-count").value) || 1));
    const maxUses = Math.max(1, Math.min(100000, Number($("acd-uses").value) || 1));
    const days = Math.max(1, Number($("acd-days").value) || 365);
    try {
      const codes = [];
      const batch = writeBatch(fb.db);
      const expiresAt = Timestamp.fromMillis(Date.now() + days * 86400000);
      for (let i = 0; i < count; i++) {
        const code = randomActivationCode();
        codes.push(code);
        batch.set(doc(fb.db, "activationCodes", await codeHashOf(code)), {
          courseId, maxUses, usedCount: 0, active: true, expiresAt,
          createdBy: user.uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      await audit("codes_generated", { courseId, count });
      const out = $("acd-output");
      out.value = codes.join("\n");
      out.classList.remove("hidden");
      $("acd-actions").classList.remove("hidden");
      toast("🎟️ تم توليد الأكواد — انسخها الآن، لن تظهر مرة أخرى");
    } catch (err) { toast(`⚠️ ${err.message || "تعذر توليد الأكواد"}`); }
  });

  const notifForm = $("admin-notif-form");
  if (notifForm) {
    const aud = $("an-audience");
    const syncAud = () => {
      $("an-course-wrap")?.classList.toggle("hidden", aud.value !== "course");
      $("an-student-wrap")?.classList.toggle("hidden", aud.value !== "student");
    };
    aud?.addEventListener("change", syncAud); syncAud();
    $("an-student-search")?.addEventListener("input", (e) => {
      const q = e.target.value.trim().toLowerCase();
      [...$("an-student").options].forEach((o) =>
        o.hidden = !!q && !o.dataset.search.includes(q));
    });
  }
  if (notifForm) notifForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdmin) { toast("⛔ الإشعارات للأدمن فقط"); return; }
    const { collection, addDoc, serverTimestamp } = fb.api.fs;
    try {
      const title = $("an-title").value.trim(), body = $("an-body").value.trim();
      const audience = $("an-audience")?.value || "all";
      const targetUid = audience === "student" ? ($("an-student")?.value || null) : null;
      if (audience === "student" && !targetUid) {
        toast("⚠️ اختر الطالب الأول"); return;
      }
      const courseId = audience === "student" ? "__personal__"
        : audience === "course" ? ($("an-course").value || null) : null;
      await addDoc(collection(fb.db, "notifications"), {
        courseId, targetUid, title, body,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      });
      // Device push broadcast: picked up by the scheduled push job (≤10 min)
      // and sent to every subscribed device (course-scoped when a course
      // is chosen). Students who never enabled push get nothing — the
      // banner asks them to enable on their next visit.
      // No general push broadcast for a personal notification: the push
      // job would deliver it to everyone. The targeted student gets it
      // live in-app / on-device while the platform is open (watcher).
      if ($("an-push")?.checked && !targetUid) {
        await addDoc(collection(fb.db, "broadcasts"), {
          courseId, title, body, by: user.uid,
          createdAt: serverTimestamp(), sentAt: null, sentCount: 0,
        }).catch(() => {});
      }
      await loadNotifications().catch(() => {});
      startNotificationWatcher();
      toast(targetUid
        ? "🔔 تم إرسال الإشعار للطالب ده بس — هيشوفه فورًا داخل المنصة"
        : "🔔 تم نشر الإشعار — هيوصل فورًا داخل المنصة، وللأجهزة المفعّلة طول ما المنصة مفتوحة");
      await loadNotifications(); render();
    } catch (err) { toast(`⚠️ ${err.message || "تعذر نشر الإشعار"}`); }
  });
}

let quizBlockSeq = 0;
function addQuizQuestionBlock() {
  const host = $("aq-questions");
  if (!host) return;
  quizBlockSeq++;
  const div = document.createElement("div");
  div.className = "qblock builder-q";
  div.innerHTML = `
    <h4>سؤال ${quizBlockSeq}</h4>
    <div class="field"><label>نص السؤال</label><input class="bq-text" placeholder="اكتب السؤال"></div>
    <div class="grid2">
      ${[0, 1, 2, 3].map((i) => `<div class="field"><label>اختيار ${"أبجد"[i]}</label>
        <input class="bq-opt${i}" placeholder="الاختيار ${"أبجد"[i]}"></div>`).join("")}
    </div>
    <div class="grid2">
      <div class="field"><label>الإجابة الصحيحة</label>
        <select class="bq-correct">
          <option value="0">أ</option><option value="1">ب</option>
          <option value="2">ج</option><option value="3">د</option>
        </select></div>
      <div class="field"><label>شرح الإجابة (اختياري)</label>
        <input class="bq-exp" placeholder="شرح يظهر في المراجعة مستقبلاً"></div>
    </div>
    <button class="btn btn-danger btn-sm" type="button" data-action="quiz-remove-q">حذف السؤال</button>`;
  host.appendChild(div);
}

/* ---------------- render + global actions ---------------- */
async function render({ preserveScroll = false } = {}) {
  const myRender = ++renderSeq;
  const scrollY = window.scrollY;
  renderNav();
  const app = $("app");
  if (!isFirebaseConfigured) {
    app.innerHTML = `<div class="notice" style="margin-top:30px">
      ⚠️ Firebase غير مربوط بعد — ضع إعدادات المشروع في public/firebase-config.js</div>`;
    return;
  }
  if (!fb) { app.setAttribute("aria-busy","true"); app.innerHTML = skeletonHTML(route.name === "home" ? "home" : "page"); return; }
  const needsAuth = ["courses", "dashboard", "course", "notifications", "admin", "leaderboard"].includes(route.name);
  if (needsAuth && !user) {
    if (!authKnown) { // session may still be restoring; don't flash login
      app.setAttribute("aria-busy", "true");
      app.innerHTML = skeletonHTML("page");
      return;
    }
    app.removeAttribute("aria-busy");
    app.innerHTML = viewHome();
    initUX(app);
    openAuth("login");
    return;
  }
  // While core login data loads, home/dashboard paint their shell at once;
  // other pages keep the skeleton instead of flashing empty states.
  if (sessionLoading && !coreReady && !["home", "dashboard"].includes(route.name)) {
    app.setAttribute("aria-busy", "true");
    app.innerHTML = skeletonHTML("page");
    return;
  }
  app.setAttribute("aria-busy", "true");
  app.innerHTML = skeletonHTML(route.name === "home" ? "home" : "page");
  try {
    let html;
    switch (route.name) {
      case "courses": html = viewCourses(); break;
      case "dashboard": html = await viewDashboard(); break;
      case "leaderboard": html = await viewLeaderboard(); break;
      case "course": html = await viewCourse(route.param); break;
      case "notifications": html = viewNotifications(); break;
      case "admin": html = await viewAdmin(); break;
      default: html = viewHome();
    }
    if (myRender !== renderSeq) return; // a newer render owns the page now
    app.removeAttribute("aria-busy");
    app.classList.remove("ux-page"); void app.offsetWidth; app.classList.add("ux-page");
    app.innerHTML = (sessionLoading && !coreReady ? "" : pushBanner()) + html;
    initUX(app);
    animateCounters();
    bindAdminForms();
    const search = $("catalog-search");
    if (search) search.addEventListener("input", (e) => {
      catalogFilter.q = e.target.value;
      const pos = e.target.selectionStart;
      clearTimeout(window.__catalogSearchTimer);
      window.__catalogSearchTimer = setTimeout(() => render().then(() => {
        const s = $("catalog-search");
        if (s) { s.focus(); s.setSelectionRange(pos, pos); }
      }), 220);
    });
    const sSearch = $("students-search");
    if (sSearch) sSearch.addEventListener("keydown", (e) => {
      if (e.key === "Enter") document.querySelector("[data-action=students-search-btn]")?.click();
    });
  } catch (err) {
    if (myRender !== renderSeq) return;
    console.error(err);
    app.removeAttribute("aria-busy");
    app.innerHTML = `<div class="empty"><span class="big">⚠️</span>
      حدث خطأ أثناء التحميل. <a href="#/">عودة للرئيسية</a></div>`;
  }
  window.scrollTo({ top: preserveScroll ? scrollY : 0 });
}

document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action;
  if (action === "nav") {
    closeDrawer();
    if (el.dataset.nav === "logout") { logout(); return; }
    if (el.dataset.nav === "login") { openAuth("login"); return; }
    if (el.dataset.nav === "register") { openAuth("register"); return; }
    go(el.dataset.hash || "#/");
  }
  else if (action === "auth") openAuth(el.dataset.tab || "login");
  else if (action === "auth-tab") openAuth(el.dataset.tab);
  else if (action === "google-login") handleGoogleLogin(el);
  else if (action === "forgot") { e.preventDefault(); handleForgot(); }
  else if (action === "close-modal") closeModal();
  else if (action === "share-platform") sharePlatform();
  else if (action === "share-copy") {
    const input = $("share-link");
    const url = input?.value || platformShareData().url;
    if (await copyText(url)) toast("تم نسخ لينك المنصة");
    else { input?.focus(); input?.select(); toast("انسخ اللينك يدويًا من الخانة"); }
  }
  else if (action === "resend-verify") {
    await fb.api.auth.sendEmailVerification(user).catch(() => {});
    toast("📧 أرسلنا رابط تأكيد جديد إلى بريدك");
  }
  else if (action === "redeem") openRedeem(el.dataset.id || "");
  else if (action === "home-redeem") {
    const code = $("home-redeem-code").value.trim();
    if (!code) { toast("⚠️ أدخل كود التفعيل"); return; }
    try {
      const r = await redeemActivationCode(code);
      toast(r.alreadyEnrolled ? "✅ الكورس مفعّل على حسابك بالفعل" : "🎉 تم تفعيل الكورس");
      await refreshAll(); go(`#/course/${r.courseId}`);
    } catch (err) { toast(`⚠️ ${err.message || "تعذر تفعيل الكود"}`); }
  }
  else if (action === "open-course") { courseTab = "lectures"; go(`#/course/${el.dataset.id}`); }
  else if (action === "course-tab") { courseTab = el.dataset.tab; render(); }
  else if (action === "catalog-filter") { catalogFilter.mode = el.dataset.mode; render(); }
  else if (action === "play-lecture" || action === "open-file" || action === "open-quiz"
      || action === "open-external-exam") {
    const content = await loadCourseContent(el.dataset.course);
    if (action === "play-lecture") {
      const l = content.lectures.find((x) => x.id === el.dataset.id);
      if (l) openLecture(l);
    } else if (action === "open-file") {
      const f = content.files.find((x) => x.id === el.dataset.id);
      if (f) openFile(f);
    } else {
      const q = content.quizzes.find((x) => x.id === el.dataset.id);
      if (q && action === "open-external-exam") openExternalExam(q);
      else if (q) openQuiz(q);
    }
  }
  else if (action === "quiz-opt") {
    quizRun.answers[Number(el.dataset.q)] = Number(el.dataset.opt);
    el.parentElement.querySelectorAll(".opt").forEach((o) => o.classList.remove("sel"));
    el.classList.add("sel");
    const total = quizRun.answers.length;
    const done = quizRun.answers.filter((a) => a >= 0).length;
    const label = $("quiz-answered"), bar = $("quiz-answered-bar"), rem = $("quiz-remaining");
    if (label) label.textContent = `${done} من ${total} سؤال`;
    if (bar) bar.style.width = `${total ? Math.round(done / total * 100) : 0}%`;
    if (rem) rem.textContent = done === total ? "أجبت عن كل الأسئلة — جاهز للتسليم" : `باقي ${total - done} سؤال بدون إجابة`;
    el.closest(".qblock")?.classList.add("answered");
  }
  else if (action === "quiz-submit") submitQuiz(false);
  else if (action === "external-exam-done") {
    const content = await loadCourseContent(el.dataset.course).catch(() => ({ quizzes: [] }));
    const q = content.quizzes.find((x) => x.id === el.dataset.id);
    await markExternalExamDone(el.dataset.course, el.dataset.id, q?.title || "");
  }
  else if (action === "edit-content") openEditContent(el.dataset.kind, el.dataset.id);
  else if (action === "edit-quiz-external") openEditQuizExternal(el.dataset.id);
  else if (action === "admin-tab") { adminTab = el.dataset.tab; render(); }
  else if (action === "quiz-add-q") addQuizQuestionBlock();
  else if (action === "quiz-remove-q") el.closest(".builder-q")?.remove();
  else if (action === "copy-payment-number") {
    const number = el.dataset.number || CONTACT_PHONE;
    try { await navigator.clipboard.writeText(number); }
    catch (e) {
      const ta = document.createElement("textarea");
      ta.value = number; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      document.execCommand("copy"); ta.remove();
    }
    toast(`📋 تم نسخ رقم الدفع ${number}`);
  }
  else if (action === "codes-copy") {
    if (!isAdmin) { toast("⛔ أكواد التفعيل للأدمن فقط"); return; }
    await navigator.clipboard.writeText($("acd-output").value).catch(() => {});
    toast("📋 تم نسخ الأكواد");
  }
  else if (action === "codes-download") {
    if (!isAdmin) { toast("⛔ أكواد التفعيل للأدمن فقط"); return; }
    const blob = new Blob([$("acd-output").value], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "teryaq-codes.txt";
    a.click(); URL.revokeObjectURL(a.href);
  }
  else if (action === "students-search-btn") {
    studentsPage.search = $("students-search").value;
    studentsPage.rows = [];
    await loadStudentsPage(true).catch(() => {});
    render();
  }
  else if (action === "students-refresh") {
    studentsPage.loadedAt = 0;
    await loadStudentsPage(true).catch(() => {});
    render();
  }
  else if (action === "students-reset") {
    studentsPage = { rows: [], cursor: null, exhausted: false, search: "", loadedAt: 0 };
    await loadStudentsPage(true).catch(() => {});
    render();
  }
  else if (action === "students-more") {
    await loadStudentsPage(false).catch(() => {});
    render();
  }
  else if (action === "lecture-questions") {
    const content = await loadCourseContent(el.dataset.course);
    const l = content.lectures.find((x) => x.id === el.dataset.id);
    if (l) openLectureQuestions(l);
  }
  else if (action === "students-export") {
    if (!isAdmin) { toast("⛔ تصدير تقرير الطلاب للأدمن فقط"); return; }
    try {
      // Fetch all students (bounded, 1000) for the report, not just the page.
      const { limit } = fb.api.fs;
      const users = (await queryDocs("users", [limit(1000)]))
        .filter((u) => (u.email || "").toLowerCase() !== ADMIN_EMAIL.toLowerCase())
        .sort((a, b) => tsMs(b.createdAt) - tsMs(a.createdAt));
      const uids = users.map((u) => u.id);
      const [enr, prog, att] = await Promise.all([
        rowsForUids("enrollments", uids), rowsForUids("progress", uids),
        rowsForUids("quizAttempts", uids),
      ]);
      const byUid = (rows) => { const m = new Map();
        for (const r of rows) { if (!m.has(r.uid)) m.set(r.uid, []); m.get(r.uid).push(r); } return m; };
      const enrM = byUid(enr), progM = byUid(prog), attM = byUid(att);
      const escCsv = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const lines = [["الاسم", "الإيميل", "الرقم الجامعي", "الهاتف", "الكورسات المفعلة",
        "محاضرات مكتملة", "عدد الكويزات", "متوسط درجات الكويزات %", "تاريخ التسجيل"]
        .map(escCsv).join(",")];
      for (const u of users) {
        const enrolled = (enrM.get(u.id) || []).filter((e) => e.status === "active")
          .map((e) => courseById(e.courseId)?.title || e.courseId).join(" | ");
        const completed = completedLectures(progM.get(u.id) || []);
        const atts = attM.get(u.id) || [];
        const avg = atts.length
          ? Math.round(atts.reduce((s, a) => s + (a.percent || 0), 0) / atts.length) : "";
        lines.push([u.name, u.email, u.acuId, u.phone, enrolled, completed,
          atts.length, avg, fmtDate(u.createdAt)].map(escCsv).join(","));
      }
      const blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `teryaq-report-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click(); URL.revokeObjectURL(a.href);
      toast(`📥 تم تحميل تقرير Excel — ${users.length} طالب`);
    } catch (err) { toast(`⚠️ ${err.message || "تعذر تحميل التقرير"}`); }
  }
  else if (action === "delete-package") {
    if (!isAdmin) { toast("⛔ الباقات للأدمن فقط"); return; }
    if (!confirm("حذف هذه الباقة؟ الطلاب المشتركين فيها بالفعل يحتفظون بمحاضراتهم.")) return;
    const { doc, deleteDoc } = fb.api.fs;
    await deleteDoc(doc(fb.db, "packages", el.dataset.id));
    toast("🗑️ تم حذف الباقة"); render();
  }
  else if (action === "pay-subscribe") {
    openPaySubscribe(el.dataset.kind, el.dataset.id, el.dataset.course);
  }
  else if (action === "payment-approve" || action === "payment-reject") {
    if (!isAdmin) { toast("⛔ الموافقة على طلبات الدفع للأدمن فقط"); return; }
    const { doc, getDoc, updateDoc, setDoc, serverTimestamp } = fb.api.fs;
    const ref = doc(fb.db, "paymentRequests", el.dataset.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) { toast("⚠️ الطلب غير موجود"); return; }
    const r = snap.data();
    if (action === "payment-reject") {
      await updateDoc(ref, { status: "rejected", reviewedBy: user.uid, updatedAt: serverTimestamp() });
      toast("❌ تم رفض طلب الدفع");
      render(); return;
    }
    // Approve: create the matching enrollment(s), then mark the request paid.
    if (r.kind === "package") {
      const pkgSnap = await getDoc(doc(fb.db, "packages", r.targetId));
      const lectureIds = pkgSnap.exists() ? (pkgSnap.data().lectureIds || []) : [];
      for (const lid of lectureIds) {
        await setDoc(doc(fb.db, "enrollments", `${r.uid}_${lectureKey(lid)}`), {
          uid: r.uid, courseId: r.courseId, lectureId: lid, chapter: "",
          scope: "lecture", status: "active", source: "payment",
          paymentRequestId: el.dataset.id,
          createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        }, { merge: true });
      }
    } else {
      const enrId = r.kind === "lecture" ? `${r.uid}_${lectureKey(r.targetId)}`
        : r.kind === "chapter" ? `${r.uid}_${chapterKey(r.courseId, r.chapter)}`
        : `${r.uid}_${r.courseId}`;
      await setDoc(doc(fb.db, "enrollments", enrId), {
        uid: r.uid, courseId: r.courseId,
        lectureId: r.kind === "lecture" ? r.targetId : "",
        chapter: r.kind === "chapter" ? r.chapter : "",
        scope: r.kind, status: "active", source: "payment",
        paymentRequestId: el.dataset.id,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      }, { merge: true });
    }
    // Enrollment(s) exist now, so the proof screenshot is no longer needed:
    // clear its base64 from Firestore to save space, keep the payment record.
    await updateDoc(ref, {
      status: "paid", reviewedBy: user.uid, updatedAt: serverTimestamp(),
      proofImage: "", proofDeletedAt: serverTimestamp(), proofDeletedBy: user.uid,
    });
    await audit("payment_approved", { requestId: el.dataset.id, uid: r.uid });
    toast("✅ تم تأكيد الدفع وتفعيل الاشتراك وحذف صورة الإثبات لتوفير المساحة");
    render();
  }
  else if (action === "payment-delete-proof") {
    if (!isAdmin) { toast("⛔ حذف إثبات الدفع للأدمن فقط"); return; }
    if (!confirm("حذف صورة إثبات الدفع لتوفير مساحة Firebase؟ سجل الدفع نفسه هيفضل محفوظ.")) return;
    const { doc, getDoc, updateDoc, serverTimestamp } = fb.api.fs;
    const ref = doc(fb.db, "paymentRequests", el.dataset.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) { toast("⚠️ الطلب غير موجود"); return; }
    const r = snap.data();
    if (r.status === "pending") { toast("⚠️ راجع الطلب واقبله أو ارفضه الأول قبل حذف الإثبات"); return; }
    if (!r.proofImage) { toast("ℹ️ صورة الإثبات محذوفة بالفعل"); render(); return; }
    await updateDoc(ref, {
      proofImage: "", proofDeletedAt: serverTimestamp(),
      proofDeletedBy: user.uid, updatedAt: serverTimestamp(),
    });
    await audit("payment_proof_deleted", { requestId: el.dataset.id, uid: r.uid });
    toast("🗑️ تم حذف صورة إثبات الدفع وتوفير المساحة");
    render();
  }
  else if (action === "reload-lecture") { if (currentLecture) openLecture(currentLecture); }
  else if (action === "enable-push") enablePush();
  else if (action === "disable-push") disablePush();
  else if (action === "dismiss-push") {
    try { localStorage.setItem("ph-push-dismissed-until", String(Date.now() + 3 * 24 * 3600 * 1000)); } catch {}
    render();
  }
  else if (action === "admin-enroll") openAdminEnroll(el.dataset.uid, el.dataset.name);
  else if (action === "student-exams") openStudentExams(el.dataset.uid, el.dataset.name);
  else if (action === "student-progress") openStudentProgress(el.dataset.uid, el.dataset.name);
  else if (action === "review-attempt") openAttemptReview(el.dataset.id);
  else if (action === "toggle-answer") toggleAttemptAnswer(el.dataset.id, Number(el.dataset.q), el.dataset.cur === "1");
  else if (action === "edit-quiz-answers") openEditQuizAnswers(el.dataset.id);
  else if (action === "regrade-quiz") { closeModal(); await regradeQuiz(el.dataset.id); }
  else if (action === "set-role" || action === "delete-user" || action === "restore-user" || action === "suspend-user") {
    // Role management: promoting/demoting is the OWNER's power alone.
    // Deleting a STUDENT account is allowed for any admin; deleting staff
    // (admin/moderator) is owner-only. Firestore rules enforce this too.
    if (!isAdmin) { toast("⛔ تغيير الأدوار وحذف الحسابات للأدمن فقط"); return; }
    const uid = el.dataset.uid;
    const { doc, updateDoc, writeBatch, serverTimestamp } = fb.api.fs;
    if (action === "set-role") {
      if (!isOwner) { toast("⛔ ترقية الأدوار للمالك فقط — أنت الأدمن الأعلى"); return; }
      const role = el.dataset.role;
      if (!["admin", "moderator", "student"].includes(role)) return;
      await updateDoc(doc(fb.db, "users", uid), { role, updatedAt: serverTimestamp() });
      toast(role === "admin" ? "👑 تمت ترقيته لأدمن — يقدر يعمل كل حاجة"
        : role === "moderator" ? "🛡️ تمت ترقيته لمشرف — يضيف ويعدّل محتوى الكورسات والامتحانات ويرد على الأسئلة، من غير أدوار أو إعدادات"
        : "🎓 تم إرجاعه طالباً عادياً");
      studentsPage.rows = [];
      await loadStudentsPage(true).catch(() => {});
      render();
    } else if (action === "suspend-user") {
      // Suspend: account stays with all its data, but cannot enter the
      // platform until the owner re-enables it. No data is wiped.
      const row = studentsPage.rows.find((r) => r.id === uid);
      if (!isOwner && row?.role !== "student") { toast("⛔ تعطيل حسابات الأدمن والمشرفين للمالك فقط"); return; }
      await updateDoc(doc(fb.db, "users", uid), {
        disabled: true, suspendedAt: serverTimestamp(), updatedAt: serverTimestamp(),
      });
      toast("⏸️ تم تعطيل الحساب — مش هيقدر يدخل، وكل بياناته محفوظة زي ما هي");
      studentsPage.rows = [];
      await loadStudentsPage(true).catch(() => {});
      render();
    } else if (action === "delete-user") {
      const row = studentsPage.rows.find((r) => r.id === uid);
      if (!isOwner && row?.role !== "student") { toast("⛔ حذف حسابات الأدمن والمشرفين للمالك فقط"); return; }
      if (!confirm(`حذف حساب "${el.dataset.name || uid}" نهائياً؟\nسيتم مسح كورساته وتقدمه ونتائج الكويزات وطلبات الدفع، ومنعه من الدخول للمنصة.`)) return;
      const batch = writeBatch(fb.db);
      for (const name of ["enrollments", "progress", "quizAttempts", "leaderboard", "paymentRequests"]) {
        for (const r of await rowsForUids(name, [uid])) batch.delete(doc(fb.db, name, r.id));
      }
      await batch.commit().catch(() => {});
      await updateDoc(doc(fb.db, "users", uid), {
        disabled: true, role: "student",
        deletedAt: serverTimestamp(), updatedAt: serverTimestamp(),
      });
      toast("🗑️ تم حذف الحساب ومسح بياناته ومنعه من الدخول");
      studentsPage.rows = [];
      await loadStudentsPage(true).catch(() => {});
      render();
    } else {
      if (!isOwner) { toast("⛔ إعادة التفعيل للمالك فقط"); return; }
      await updateDoc(doc(fb.db, "users", uid), { disabled: false, suspendedAt: null, deletedAt: null, updatedAt: serverTimestamp() });
      toast("✅ تمت إعادة تفعيل الحساب — يدخل تاني بكل بياناته");
      studentsPage.rows = [];
      await loadStudentsPage(true).catch(() => {});
      render();
    }
  }
  else if (action === "admin-enroll-course") {
    try {
      await adminEnrollStudent(el.dataset.uid, el.dataset.course);
      closeModal();
      toast(`🎉 تم تفعيل الكورس لـ ${el.dataset.name || "الطالب"} — بدون كود`);
      studentsPage.rows = [];
      await loadStudentsPage(true).catch(() => {});
      render();
    } catch (err) { toast(`⚠️ ${err.message || "تعذر تفعيل الكورس"}`); }
  }
  else if (action === "toggle-course") {
    if (!isAdmin) { toast("⛔ إعدادات الكورس للأدمن فقط"); return; }
    const c = courseById(el.dataset.id);
    const { doc, updateDoc, serverTimestamp } = fb.api.fs;
    await updateDoc(doc(fb.db, "courses", c.id),
      { published: !c.published, updatedAt: serverTimestamp() }).catch(() => {});
    await refreshAll(); render();
  }
  else if (action === "free-package") {
    // Free package (price 0): activate its lectures directly, no payment.
    const p = homePackages.find((x) => x.id === el.dataset.id);
    if (!p) { toast("⚠️ الباقة غير موجودة"); return; }
    if (canManageContent()) { toast("🛡️ الباقة مفتوحة لك للمعاينة كفريق منصة"); return; }
    const { doc, setDoc, serverTimestamp } = fb.api.fs;
    const ids = p.lectureIds || [];
    for (const lid of ids) {
      await setDoc(doc(fb.db, "enrollments", `${user.uid}_lecture_${lid}`), {
        uid: user.uid, courseId: p.courseId, lectureId: lid, scope: "lecture",
        status: "active", source: "free_package", paymentRequestId: "",
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      }, { merge: true });
    }
    toast(`✅ تم تفعيل باقة "${p.title}" مجاناً`);
    await refreshAll(); render();
  }
  else if (action === "yt-complete") {
    if (canManageContent()) { toast("🛡️ معاينة فريق المنصة — لا تُحفظ"); return; }
    if (!currentLecture) return;
    await writeProgress(currentLecture, { currentTime: 1, duration: 1 });
    toast("✅ تم تسجيل المحاضرة كمكتملة");
    render();
  }
  else if (action === "car-scroll") {
    const car = $(el.dataset.target || "courses-carousel");
    if (car) car.scrollBy({ left: Number(el.dataset.dir || 1) * -340,
      behavior: uxReducedMotion() ? "auto" : "smooth" });
  }
  else if (action === "manage-course") { openCourseManage(el.dataset.id); }
  else if (action === "manage-codes") {
    if (!isAdmin) { toast("⛔ أكواد التفعيل للأدمن فقط"); return; }
    closeModal();
    adminTab = "codes";
    render();
    setTimeout(() => { const s = $("acd-course"); if (s) s.value = el.dataset.id; }, 60);
  }
  else if (action === "delete-course") {
    if (!isAdmin) { toast("⛔ حذف الكورسات للأدمن فقط"); return; }
    if (!confirm("حذف الكورس نهائياً؟ المحتوى المرتبط به سيبقى في قاعدة البيانات لكن الكورس سيختفي.")) return;
    const { doc, deleteDoc } = fb.api.fs;
    await deleteDoc(doc(fb.db, "courses", el.dataset.id)).catch(() => {});
    await audit("course_deleted", { courseId: el.dataset.id });
    toast("🗑️ تم حذف الكورس");
    await refreshAll(); render();
  }
  else if (action === "delete-notif") {
    if (!isAdmin) { toast("⛔ الإشعارات للأدمن فقط"); return; }
    const { doc, deleteDoc } = fb.api.fs;
    await deleteDoc(doc(fb.db, "notifications", el.dataset.id)).catch(() => {});
    await loadNotifications(); render();
  }
  else if (action === "delete-content") {
    if (!canManageContent()) { toast("⛔ حذف المحتوى للأدمن أو المشرف فقط"); return; }
    if (!["lectures", "files", "quizzes"].includes(el.dataset.kind)) return;
    if (!confirm("حذف هذا العنصر نهائياً؟")) return;
    const { doc, deleteDoc } = fb.api.fs;
    await deleteDoc(doc(fb.db, el.dataset.kind, el.dataset.id)).catch(() => {});
    if (el.dataset.key && mediaReady()) {
      await mediaPost("/delete",
        { courseId: el.dataset.course, objectKey: el.dataset.key }).catch(() => {});
    }
    if (el.dataset.kind === "quizzes") {
      await deleteDoc(doc(fb.db, "quizAnswerKeys", el.dataset.id)).catch(() => {});
    }
    await audit("content_deleted", { kind: el.dataset.kind, id: el.dataset.id });
    toast("🗑️ تم الحذف");
    contentCache.delete(el.dataset.course);
    render();
    // If the delete happened inside the per-course control panel,
    // refresh the panel itself so the item disappears from the list.
    if ($("modal").classList.contains("open") && el.dataset.course) {
      closeModal(); openCourseManage(el.dataset.course);
    }
  }
});

/* ---------------- boot ---------------- */
$("header-search-form")?.addEventListener("submit", (e) => {
  e.preventDefault();
  catalogFilter.q = $("header-search")?.value.trim() || "";
  if (user) go("#/courses");
  else { openAuth("login"); toast("سجّل دخولك عشان تشوف نتائج البحث في الكورسات"); }
});
parseRoute();
renderNav();
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./service-worker.js").catch(() => {});
}
if (!isFirebaseConfigured) {
  render();
} else {
  initFirebase().catch((err) => {
    console.error("[Teryaq] Firebase init failed", err);
    $("app").innerHTML = `<div class="empty"><span class="big">⚠️</span>
      تعذر الاتصال بـ Firebase — راجع الاتصال وحاول مرة أخرى.</div>`;
  });
}
