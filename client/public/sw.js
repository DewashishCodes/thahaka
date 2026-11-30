// Thahaka service worker: the app opens offline, and laugh detection (YAMNet) works offline (PLAN Phase 6).
// - Install: precache the app shell, the demo set and the YAMNet model + class map.
// - /assets/* (hashed) and /models/*: cache first. Pages: network first, falling back to the cached shell.
// - /api/*: never cached (provider calls need the network; the app queues sets offline instead).
const VERSION = 'thahaka-v2';
const SHELL = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon.svg', '/demo/demo-set.json'];
const MODEL = '/models/yamnet/';

async function precache() {
  const cache = await caches.open(VERSION);
  await cache.addAll(SHELL);
  // The built index.html names the hashed entry script and stylesheet.
  const html = await (await cache.match('/')).text();
  const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
  // YAMNet: model.json lists its weight shards.
  const modelJson = await fetch(MODEL + 'model.json');
  const shards = (await modelJson.clone().json()).weightsManifest.flatMap((g) => g.paths.map((p) => MODEL + p));
  await cache.put(MODEL + 'model.json', modelJson);
  await cache.addAll([...assets, ...shards, MODEL + 'yamnet_class_map.csv']);
  // The demo recording, if the bundle has one (optional).
  try {
    const demo = await (await cache.match('/demo/demo-set.json')).json();
    if (demo.audio) await cache.add(demo.audio);
  } catch {
    /* no demo audio */
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          if (res.ok) caches.open(VERSION).then((c) => c.put('/', copy));
          return res;
        })
        .catch(() => caches.match('/')),
    );
    return;
  }

  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith(MODEL) || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(VERSION).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  // Everything else (demo JSON, manifest): network first, cache as fallback.
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req)),
  );
});
