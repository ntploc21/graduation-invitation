/* Service worker: cache trang để mở lại được khi không có mạng.
   Không cache ô bản đồ OpenStreetMap (chính sách OSM). Khi offline, app.js tự hiện sơ đồ SVG.
   Đổi CACHE khi sửa file trong CORE. */
const CACHE = "loc-grad-v29";
const CORE = [
  "./",
  "index.html",
  "css/style.css?v=19",
  "js/app.js?v=24",
  "js/chai.js?v=20",
  "js/guest-key.js?v=5",
  "js/spitfire-allow.js?v=1",
  "spitfire/",
  "spitfire/index.html",
  "axon/",
  "axon/index.html",
  "js/axon-allow.js?v=1",
  "assets/invitation-spitfire.jpg?v=1",
  "assets/invitation.jpg?v=15",
  "assets/avatar.jpg?v=15",
  "assets/favicon-48.png?v=1",
  "assets/favicon-192.png?v=1",
  "assets/apple-touch-icon.png?v=1",
  "vendor/leaflet/leaflet.js",
  "vendor/leaflet/leaflet.css",
  "fonts/fonts.css",
  "fonts/baloo-2-latin-224589.woff2",
  "fonts/baloo-2-latin-ext-d0fd4b.woff2",
  "fonts/baloo-2-vietnamese-059841.woff2",
  "fonts/be-vietnam-pro-latin-877c60.woff2",
  "fonts/be-vietnam-pro-latin-885461.woff2",
  "fonts/be-vietnam-pro-latin-e5c68d.woff2",
  "fonts/be-vietnam-pro-latin-e88d42.woff2",
  "fonts/be-vietnam-pro-latin-ext-2c60bf.woff2",
  "fonts/be-vietnam-pro-latin-ext-538df6.woff2",
  "fonts/be-vietnam-pro-latin-ext-883ecb.woff2",
  "fonts/be-vietnam-pro-latin-ext-bcb4e3.woff2",
  "fonts/be-vietnam-pro-vietnamese-0534db.woff2",
  "fonts/be-vietnam-pro-vietnamese-0d1074.woff2",
  "fonts/be-vietnam-pro-vietnamese-9473b8.woff2",
  "fonts/be-vietnam-pro-vietnamese-c000be.woff2",
  "fonts/pacifico-latin-06f43e.woff2",
  "fonts/pacifico-latin-ext-b6ffea.woff2",
  "fonts/pacifico-vietnamese-03748b.woff2"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.mode === "navigate") {
    // Trang HTML: ưu tiên bản mới, quá 3 giây hoặc lỗi thì dùng bản đã lưu của đúng trang đó.
    const u = new URL(req.url);
    const key = u.origin + u.pathname;
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await Promise.race([
          fetch(req),
          new Promise((_, rej) => setTimeout(() => rej(new Error("slow")), 3000))
        ]);
        if (res.ok) cache.put(key, res.clone());
        return res;
      } catch (err) {
        const home = new URL((u.pathname.match(/^\/(spitfire|axon)\//) || [""])[0].slice(1) || "./", self.registration.scope).href;
        return (await cache.match(key)) || (await cache.match(home)) || Response.error();
      }
    })());
    return;
  }
  // Ảnh, CSS, JS, font: có trong cache thì dùng luôn (URL có ?v=N nên đổi số là lấy bản mới).
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  }));
});
