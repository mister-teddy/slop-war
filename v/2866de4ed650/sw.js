// Generated at build time, do not edit.
const CACHE = 'slop-war-ced5d73566b3';
const CONTENT = 'slop-content';
const PRECACHE = ["./","manifest.webmanifest","icon.svg","icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png","assets/laurels-Fz4n3H3J.svg","assets/stone-4Dmrnrsa.svg","assets/emscripten-module-uFzwHH0Y.wasm","assets/emscripten-module-B1g2L2eS.wasm","assets/emscripten-module-ZrHFMo7O.wasm","assets/emscripten-module-DHbYPfAp.wasm","assets/index-CFgf4JsV.css","assets/index-HdvBxNkK.js","assets/v1-Bq73510w.js","assets/typescript-D6jChxQW.js","assets/client-BvWjQ6eZ.js","assets/editor-shell-DM-Mh5tg.js","assets/code-editor-eS6FVq78.js","assets/types-cjOYVJiU.js","assets/aerie-Tswg527L.js","assets/den-DytxmsvZ.js","assets/foundry-D6QiaGNN.js","assets/tier1-CLdKePKe.js","assets/tier2-iVw4WlVf.js","assets/tier3-DqXqcihj.js","assets/tier1-Da9OFm85.js","assets/tier2-S3p1poeB.js","assets/tier3-BLsKzwHg.js","assets/heroes-CtP7dSkp.js","assets/striders-Bkstd6Sk.js","assets/tier1-CgPJMEUd.js","assets/tier2-Byz9JPs6.js","assets/tier3-fk1q2Vh0.js","assets/tier1-DLyEdFl5.js","assets/tier2-6D6O-LMh.js","assets/tier3-Clpy5Kw4.js","assets/hunters-DxSuo1s3.js","assets/tier1-D8sihBVD.js","assets/tier2-DKzNKwGF.js","assets/tier3-GiX9TJei.js","assets/drones-CeN1MEr2.js","assets/line-BfSqWT0C.js","assets/shop-BDpF1RlT.js","assets/tube-CmIPG-9k.js","assets/heroes-Dah6DEzE.js","assets/tier1-BcpMIUpS.js","assets/tier2-DkPrJz34.js","assets/tier3-DPVMVR8c.js","assets/heroes-vw2UA-DC.js","assets/tier1-Or1Q8Zi6.js","assets/tier2-DJmIqbkg.js","assets/tier3-CWU0NQpa.js","assets/tier1-BPDhEieP.js","assets/tier2-Bz_UBWRC.js","assets/tier3-D0EKo_do.js","assets/heroes-CKil-6xL.js","assets/tier1-DvmyKKKn.js","assets/tier2-ChmT3UvV.js","assets/tier3-DHmbcdF_.js","assets/module-ES6BEMUI-DtDrHF3o.js","assets/ffi-Boa1QuFa.js","assets/emscripten-module.browser-BcR5qphc.js"];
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
