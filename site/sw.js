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

/* ---------- Morning notifications: the feast and the Gospel of the day ---------- */
self.addEventListener("push", e => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch (err) { m = { title: "Храм Успіння", body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(m.title || "Храм Успіння Пресвятої Богородиці", {
    body: m.body || "", icon: "img/app/bible-192.png", badge: "img/app/bible-192.png", tag: m.tag || "day", lang: "uk",
    data: { url: m.url || "/calendar.html" },
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "/calendar.html", self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    const open = list.find(c => c.url.startsWith(self.location.origin));
    if (open) { open.navigate(url).catch(() => {}); return open.focus(); }
    return self.clients.openWindow(url);
  }));
});
