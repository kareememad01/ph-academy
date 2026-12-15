/* Teryaq (منصة ترياق) service worker: cache ONLY the static app shell.
 * Never cache Firebase Auth/Firestore responses or private media. */
const CACHE = "teryaq-shell-v67";
const SHELL = [
  "./",
  "./index.html",
  "./privacy.html",
  "./manifest.webmanifest",
  "./assets/app.js",
  "./assets/drive-upload.js",
  "./assets/professional.css",
  "./assets/teryaq-logo-320.jpg",
  "./assets/icon-192.png",
  "./firebase-config.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
/* Device push notifications (Web Push / VAPID): when the server sends a
 * push, show it as a system notification on the phone — like WhatsApp —
 * even when the app is closed. Tapping it opens the platform. */
self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; }
  catch { try { data = { body: event.data ? event.data.text() : "" }; } catch {} }
  const title = data.title || "منصة ترياق";
  const options = {
    body: data.body || "",
    icon: "./assets/icon-192.png",
    badge: "./assets/icon-192.png",
    tag: data.tag || "teryaq",
    renotify: true,
    data: { url: data.url || "./" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const raw = (event.notification.data && event.notification.data.url) || "./";
  const url = new URL(raw, self.registration.scope).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const c of clients) { if ("focus" in c) { c.navigate(url); return c.focus(); } }
      return self.clients.openWindow(url);
    })
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  const isFirebaseData =
    url.hostname.includes("firestore.googleapis.com") ||
    url.hostname.includes("firebasestorage.googleapis.com") ||
    url.hostname.includes("identitytoolkit.googleapis.com") ||
    url.hostname.includes("securetoken.googleapis.com") ||
    url.hostname.includes("cloudfunctions.net") ||
    url.hostname.includes("run.app") ||
    url.hostname.includes("workers.dev") ||
    url.hostname.includes("storage.dev");
  if (event.request.method !== "GET" || isFirebaseData || url.origin !== self.location.origin) {
    return; // network only for auth/data/media and cross-origin SDK calls
  }
  event.respondWith(
    fetch(event.request).then((res) => {
      if (res.ok && SHELL.some((p) => url.pathname.endsWith(p.replace("./", "/")))) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(event.request, copy));
      }
      return res;
    }).catch(() => caches.match(event.request).then((c) => c || caches.match("./index.html")))
  );
});

/* In-app fallback: the page asks us to show a notification for a new
 * announcement while the platform is open/background (no push server yet). */
self.addEventListener("message", (event) => {
  const d = event.data || {};
  if (d.type !== "SHOW_NOTIFICATION") return;
  event.waitUntil(self.registration.showNotification(d.title || "منصة ترياق", {
    body: d.body || "", icon: "./assets/icon-192.png", badge: "./assets/icon-192.png",
    tag: d.tag || "teryaq", renotify: true, data: { url: d.url || "./#/notifications" },
  }));
});
