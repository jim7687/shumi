/* shumi service worker: precache shell, report progress, apply updates on SKIP_WAITING */
const BUILD = self.location.search.includes("v=")
  ? new URL(self.location.href).searchParams.get("v") || "shumi"
  : "shumi-shell-v1";

const PRECACHE = [
  "/",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/apple-touch-icon.png",
];

async function reportProgress(done, total) {
  const pages = await self.clients.matchAll({ type: "window" });
  for (const page of pages) {
    page.postMessage({ type: "PROGRESS", build: BUILD, done, total });
  }
}

async function precacheAll() {
  const cache = await caches.open(BUILD);
  const total = PRECACHE.length;
  let done = 0;
  await reportProgress(done, total);
  for (const url of PRECACHE) {
    try {
      await cache.add(url);
    } catch {
      // keep going; shell may still work for other URLs
    }
    done += 1;
    await reportProgress(done, total);
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(precacheAll());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k !== BUILD).map((k) => caches.delete(k)),
      );
      const pages = await self.clients.matchAll({ type: "window" });
      for (const page of pages) {
        page.postMessage({ type: "ACTIVE", build: BUILD, fresh: true });
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") {
    void self.skipWaiting();
  }
  if (data.type === "STATE") {
    event.source?.postMessage({ type: "STATE", build: BUILD });
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  // Navigations: network first, cached shell fallback
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(req);
          const cache = await caches.open(BUILD);
          void cache.put("/", fresh.clone());
          return fresh;
        } catch {
          const cache = await caches.open(BUILD);
          return (
            (await cache.match("/")) ||
            (await cache.match(req)) ||
            Response.error()
          );
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(BUILD);
      const cached = await cache.match(req);
      if (cached) return cached;
      try {
        const fresh = await fetch(req);
        if (fresh.ok && new URL(req.url).origin === self.location.origin) {
          void cache.put(req, fresh.clone());
        }
        return fresh;
      } catch {
        return cached || Response.error();
      }
    })(),
  );
});
