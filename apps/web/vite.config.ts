import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const REPO = fileURLToPath(new URL('../..', import.meta.url));

/**
 * Fingerprint of everything the lockstep simulation runs: the engine, the pricing races are built
 * with, the bot sandbox, the shared brains, and the locked QuickJS and TypeScript versions. Clients
 * with different fingerprints must not play together, and each one is kept at v/<hash>/ for
 * the replays it recorded.
 */
function simHash(): string {
  const dirs = ['packages/engine/src', 'packages/ai/src', 'packages/api/src', 'packages/check/src/pricing.ts', 'packages/sandbox/src', 'pnpm-lock.yaml'].map((d) => path.join(REPO, d));
  const files: string[] = [];
  const walk = (p: string): void => {
    const st = fs.statSync(p);
    if (st.isFile()) {
      if (p.endsWith('.ts') || p.endsWith('.yaml')) files.push(p);
      return;
    }
    for (const f of fs.readdirSync(p).sort()) if (f !== 'node_modules') walk(path.join(p, f));
  };
  for (const d of dirs) walk(d);
  const h = createHash('sha256');
  for (const f of files) {
    h.update(path.relative(REPO, f).split(path.sep).join('/'));
    h.update(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'));
  }
  return h.digest('hex').slice(0, 12);
}

/**
 * Emits sw.js with a precache list of every file in the build, so the game works fully
 * offline once loaded (and can be installed as a PWA). No dependencies needed.
 */
function serviceWorker(): Plugin {
  return {
    name: 'slop-war-sw',
    apply: 'build',
    generateBundle(_opts, bundle) {
      // the bot editor's language worker holds a TypeScript of its own (4 MB), so it is cached on first use instead
      const files = Object.keys(bundle).filter((f) => !f.endsWith('.map') && f !== 'sw.js' && !f.includes('.worker-'));
      const extra = ['./', 'manifest.webmanifest', 'icon.png'];
      const urls = [...new Set([...extra, ...files])];
      const version = createHash('sha256').update(urls.join('|') + Date.now()).digest('hex').slice(0, 12);
      const src = `// Generated at build time, do not edit.
const CACHE = 'slop-war-${version}';
const CONTENT = 'slop-content';
const PRECACHE = ${JSON.stringify(urls)};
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
`;
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: src });
    },
  };
}

/**
 * Dev only: serve this repo's users/<handle>/ folders at /__content/<handle>/<path> as if they
 * were the published user branches, so edits to house bots and races show up without a deploy.
 */
function devContent(): Plugin {
  return {
    name: 'slop-war-dev-content',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__content/', (req, res) => {
        const [owner = '', ...rest] = (req.url ?? '').replace(/^\//, '').split('?')[0]!.split('/');
        // Node keeps every module it imported, so each read runs in a fresh process to see the latest edits.
        const read = `const [users, owner, file] = process.argv.slice(1); const { localSource } = await import(${JSON.stringify(pathToFileURL(path.join(REPO, 'packages/sandbox/src/node.ts')).href)}); process.stdout.write(await localSource(users).read(owner, file));`;
        execFile(process.execPath, ['--input-type=module', '-e', read, path.join(REPO, 'users'), owner, rest.join('/')], { maxBuffer: 64 << 20 }, (err, out, log) => {
          if (err) res.statusCode = 404;
          res.end(err ? log || err.message : out);
        });
      });
    },
  };
}

/** sim.txt names the build, for the deploy to file it under v/<hash>/ and for replays to find it there. */
function simFile(hash: string): Plugin {
  return {
    name: 'slop-war-sim-file',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'sim.txt', source: hash });
    },
  };
}

export default defineConfig(({ command }) => {
  const sim = command === 'build' ? simHash() : 'dev';
  return {
    base: './',
    plugins: [serviceWorker(), devContent(), simFile(sim)],
    define: {
      // the multiplayer server only lets clients with the same simulation code play together
      __SIM_HASH__: JSON.stringify(sim),
    },
    css: {
      postcss: {
        plugins: [{
          postcssPlugin: 'slop-war-held-mouse',
          // src/ui/held-mouse.ts draws the cursor itself, and the browser gives :hover and :active to its own mouse alone
          Once(css) {
            css.walkRules((r) => { r.selector = r.selector.replace(/:(hover|active)\b/g, ':is(:$1, [data-$1])'); });
          },
        }],
      },
    },
    optimizeDeps: {
      // QuickJS loads its .wasm via new URL(..., import.meta.url); pre-bundling would break that path.
      exclude: ['quickjs-emscripten', 'quickjs-emscripten-core', '@jitl/quickjs-wasmfile-release-sync'],
    },
    server: {
      host: true,
      port: 5173,
      proxy: {
        // during development the multiplayer server runs separately (npm run dev:server)
        '/ws': { target: 'ws://localhost:8787', ws: true },
      },
    },
    build: {
      target: 'es2022',
      outDir: 'dist',
      assetsInlineLimit: 0,
      chunkSizeWarningLimit: 1500,
    },
  };
});
