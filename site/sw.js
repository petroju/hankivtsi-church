/* Service worker for the installed "Біблія" app (and the site in general).
   Always network first, so times and services are never stale; pages and scripts read before are kept
   so the verse of the day and the reading plans still open without internet. */
const CACHE = "church-v1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const r = e.request, url = new URL(r.url);
  if (r.method !== "GET" || url.origin !== location.origin || url.pathname.includes("/api/")) return;
  const keep = r.mode === "navigate" || /\.(js|json|css|webmanifest)$/.test(url.pathname) || url.pathname.includes("/img/app/");
  if (!keep) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then(hit => hit || caches.match("bible.html"))));
});
