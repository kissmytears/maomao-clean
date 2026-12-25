/* 小猫屋最小 service worker：页面网络优先（不拿旧版糊弄），静态资源后台更新 */
const CACHE = "maomao-clean-v103";
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(["manifest.webmanifest", "avatars/1797773291517.png"])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  /* 页面/iframe 导航：绕过 HTTP 缓存直取新版（Pages 有 max-age，
     普通 fetch 会吃 HTTP 缓存，真机刷新仍是旧样子） */
  if (e.request.mode === "navigate" || e.request.destination === "iframe" || e.request.destination === "document" || e.request.destination === "script" || e.request.destination === "style") {
    e.respondWith(fetch(e.request.url, { cache: "no-store", credentials: "same-origin" }).then(r => {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request)));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => {
    const net = fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => hit);
    return hit || net;
  }));
});
