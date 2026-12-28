/* سوفت روز — Service Worker
   هيكل التطبيق بس في الكاش، وبيانات Firebase/Firestore عمرها ما تتكاش.
   غيّر رقم النسخة مع كل تحديث عشان الكاش القديم يتمسح. */
"use strict";
const CACHE_VERSION = "soft-rose-v4";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(SHELL))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

/* زر «تحديث» في التطبيق بيبعت الرسالة دي */
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  /* Firebase/Firestore وأي طلب بره نطاق التطبيق: شبكة على طول، من غير كاش أبداً */
  if (url.origin !== self.location.origin) return;

  /* الصفحة نفسها: network-first عشان التحديثات توصل فوراً،
     والكاش بديل لو مفيش نت */
  if (req.mode === "navigate" || url.pathname.endsWith("/") ||
      url.pathname.endsWith("/index.html")) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put("./index.html", copy));
          return res;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  /* الأيقونات والـ manifest: cache-first */
  event.respondWith(
    caches.match(req).then((cached) =>
      cached || fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(req, copy));
        }
        return res;
      })
    )
  );
});
