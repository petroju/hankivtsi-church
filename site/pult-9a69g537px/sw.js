/* The admin as an installed app. Pages and data always come from the network, so the helper never sees stale times.
   If the phone is offline, the app shows a short message instead of a blank screen. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(fetch(e.request).catch(() => new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="font:20px system-ui;padding:32px;background:#1C2A33;color:#F8FAFB">Немає інтернету. Підключіться до мережі і відкрийте пульт ще раз.</body>',
    { headers: { "Content-Type": "text/html; charset=utf-8" } })));
});
