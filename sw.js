// يخلي الموقع يشتغل بدون إنترنت. غيّر رقم النسخة بعد أي تعديل عشان يتحدّث عند الزوار.
const CACHE = "ayam-munira-v4";
const FILES = ["./", "index.html", "styles.css", "app.js", "duas.js", "icon.svg", "apple-touch-icon.png", "manifest.webmanifest"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// الشبكة أولًا، والنسخة المحفوظة عند انقطاع النت
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request)
      .then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request))
  );
});
