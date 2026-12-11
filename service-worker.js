/* My Race Tracker service worker v2.0.0 — safe app-shell caching */
const CACHE = "my-race-tracker-v2.0.0";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./race-night-upgrades.css",
  "./config.js",
  "./setup-details-save.js",
  "./quick-sections.js",
  "./app.js",
  "./race-night-upgrades.js",
  "./bite-update.js",
  "./chat.css",
  "./chat.js",
  "./pwa-register.js",
  "./manifest.webmanifest",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.allSettled(APP_SHELL.map(url => cache.add(new Request(url, { cache: "reload" }))));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Check configuration online first, then use the last working copy offline.
  // The Supabase publishable key is designed for browser use; account privacy
  // continues to be enforced by the existing authenticated row-level rules.
  if (/\/config\.js$/i.test(url.pathname)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) (await caches.open(CACHE)).put(request, response.clone());
        return response;
      } catch {
        return (await caches.match(request, { ignoreSearch: true })) || new Response("Offline", { status: 503, statusText: "Offline" });
      }
    })());
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) (await caches.open(CACHE)).put("./index.html", response.clone());
        return response;
      } catch {
        return (await caches.match(request)) || (await caches.match("./index.html")) || (await caches.match("./"));
      }
    })());
    return;
  }

  event.respondWith((async () => {
    // The app uses version query strings to defeat stale browser caches. Match
    // the installed shell by pathname so those URLs also work on first offline
    // launch after an update.
    const cached = await caches.match(request, { ignoreSearch: true });
    const network = fetch(request).then(async response => {
      if (response.ok) (await caches.open(CACHE)).put(request, response.clone());
      return response;
    }).catch(() => null);
    return cached || (await network) || new Response("Offline", { status: 503, statusText: "Offline" });
  })());
});
