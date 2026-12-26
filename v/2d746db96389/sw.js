// Generated at build time, do not edit.
const CACHE = 'slop-war-f515138d4d3f';
const CONTENT = 'slop-content';
const PRECACHE = ["./","manifest.webmanifest","icon.svg","icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png","assets/emscripten-module-B1g2L2eS.wasm","assets/emscripten-module-uFzwHH0Y.wasm","assets/emscripten-module-ZrHFMo7O.wasm","assets/emscripten-module-DHbYPfAp.wasm","assets/index-CCVmFcnb.css","assets/index-BAGR9uBi.js","assets/typescript-D6jChxQW.js","assets/code-editor-C5gUgcRR.js","assets/types-dzoQz5yh.js","assets/air-lcn5GXrM.js","assets/infantry-CpI_obG1.js","assets/vehicles-CEmQFtSO.js","assets/tier1-BXnbo-K9.js","assets/tier2-ClNbsbgK.js","assets/tier3-BW4Oawll.js","assets/tier1-CxxAE29k.js","assets/tier2-EEH8TOjM.js","assets/tier3-DWcv8ak1.js","assets/tier1-H4xdEKKi.js","assets/tier2-CKISGiY6.js","assets/tier3-D0a5-mYn.js","assets/tier1-Cmxamctc.js","assets/tier2-D9a89FQm.js","assets/tier3-Rth7TLq4.js","assets/module-ES6BEMUI-DtDrHF3o.js","assets/ffi-Boa1QuFa.js","assets/emscripten-module.browser-BcR5qphc.js"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('slop-war-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // races, bots and replays from the game repo: network first so a fresh copy always wins, cached for offline play
  if (url.hostname === 'raw.githubusercontent.com') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CONTENT).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.open(CONTENT).then((c) => c.match(req, { ignoreSearch: true })).then((r) => r || Response.error())),
    );
    return;
  }
  if (url.origin !== location.origin || url.pathname.endsWith('/ws')) return;
  // older builds kept for their replays run without a service worker
  if (url.pathname.startsWith(new URL('v/', self.registration.scope).pathname)) return;
  if (req.mode === 'navigate') {
    // network first so updates arrive when online; fall back to the cached app shell
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./', copy));
          return res;
        })
        .catch(() => caches.match('./', { ignoreSearch: true }).then((r) => r || caches.match(req, { ignoreSearch: true }))),
    );
    return;
  }
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(
      (hit) => hit || fetch(req).then((res) => {
        if (res.ok && url.pathname.includes('/assets/')) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }),
    ),
  );
});
