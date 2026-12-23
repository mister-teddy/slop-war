// The one Bot runtime: turns a BotDef plus per-step snapshots into a BotContext and collects
// the wire commands it issues. It is plain JS that runs inside the QuickJS sandbox.

import { TOWNHALL_RESOURCE_GAP } from './constants.ts';
/** Free tiles kept around a placed building: wide enough for the largest units (1.5 tiles) to pass, so a base can't wall itself in. */
const BUILDING_GAP = 2;

/** Body of `function (host) { ... }`: installs defineBot, __slopRegisterBot, __slopInit and __slopStep on `host`. */
export const BOT_RUNTIME_JS = /* js */ `
  'use strict';
  // Global helper matching @slopwar/api's defineBot()
  host.defineBot = function defineBot(def) { return def; };

  let _static = null;
  let _rngState = 1;
  let _memory = {};
  let _bot = null;
  let _started = false;

  function makeRng() {
    return {
      next() {
        let t = (_rngState = (_rngState + 0x6d2b79f5) | 0);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      },
      int(min, max) {
        const lo = Math.ceil(min);
        const hi = Math.floor(max);
        if (hi <= lo) return lo;
        return lo + Math.floor(this.next() * (hi - lo + 1));
      },
      pick(items) {
        if (!items || !items.length) return undefined;
        return items[Math.floor(this.next() * items.length)];
      },
    };
  }

  const _math = {
    dist(a, b) {
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      return Math.sqrt(dx * dx + dy * dy);
    },
    distSq(a, b) {
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      return dx * dx + dy * dy;
    },
    angle(from, to) {
      // deterministic atan2 (same polynomial as the engine's datan2)
      const y = to.y - from.y, x = to.x - from.x;
      if (x === 0 && y === 0) return 0;
      const ax = x < 0 ? -x : x, ay = y < 0 ? -y : y;
      const swap = ay > ax;
      const t = swap ? ax / ay : ay / ax;
      const t2 = t * t;
      let r = t * (0.99997726 + t2 * (-0.33262347 + t2 * (0.19354346 + t2 * (-0.11643287 + t2 * (0.05265332 + t2 * -0.0117212)))));
      if (swap) r = 1.5707963267948966 - r;
      if (x < 0) r = 3.141592653589793 - r;
      if (y < 0) r = -r;
      return r;
    },
    clamp(v, lo, hi) {
      return v < lo ? lo : v > hi ? hi : v;
    },
    lerp(a, b, t) {
      return a + (b - a) * t;
    },
    nearest(from, items) {
      let best = undefined;
      let bestD = Infinity;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const dx = it.x - from.x;
        const dy = it.y - from.y;
        const d = dx * dx + dy * dy;
        if (d < bestD) { bestD = d; best = it; }
      }
      return best;
    },
    inRange(from, items, radius) {
      const rr = radius * radius;
      const out = [];
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const dx = it.x - from.x;
        const dy = it.y - from.y;
        if (dx * dx + dy * dy <= rr) out.push(it);
      }
      return out;
    },
    centroid(items) {
      if (!items || !items.length) return null;
      let sx = 0, sy = 0;
      for (let i = 0; i < items.length; i++) { sx += items[i].x; sy += items[i].y; }
      return { x: sx / items.length, y: sy / items.length };
    },
  };

  function toId(x) {
    return typeof x === 'number' ? x : (x && typeof x.id === 'number' ? x.id : 0);
  }
  function toIds(xs) {
    if (typeof xs === 'number') return [xs];
    if (!Array.isArray(xs)) return xs && typeof xs.id === 'number' ? [xs.id] : [];
    const out = [];
    for (let i = 0; i < xs.length; i++) {
      const id = toId(xs[i]);
      if (id > 0) out.push(id);
    }
    return out;
  }

  function makeDataCatalog(d, myRace) {
    const unitsByKey = Object.create(null);
    const buildingsByKey = Object.create(null);
    const researchByKey = Object.create(null);
    const abilitiesByKey = Object.create(null);
    const allU = Object.values(d.units);
    const allB = Object.values(d.buildings);
    for (const u of allU) {
      if (u.race === myRace) unitsByKey[u.type] = u;
    }
    for (const b of allB) {
      if (b.race === myRace) buildingsByKey[b.type] = b;
    }
    for (const r of Object.values(d.research)) {
      if (r.race === myRace) researchByKey[r.key] = r;
    }
    for (const a of Object.values(d.abilities)) {
      if (!abilitiesByKey[a.key] || a.id.startsWith(myRace + ':')) abilitiesByKey[a.key] = a;
    }
    return {
      race(id) { return d.races[id || myRace]; },
      unit(k, r) {
        if (d.units[k]) return d.units[k];
        const race = r || myRace;
        return d.units[race + ':' + k] || unitsByKey[k];
      },
      building(k, r) {
        if (d.buildings[k]) return d.buildings[k];
        const race = r || myRace;
        return d.buildings[race + ':' + k] || buildingsByKey[k];
      },
      ability(k) { return d.abilities[k] || abilitiesByKey[k]; },
      research(k, r) {
        if (d.research[k]) return d.research[k];
        const race = r || myRace;
        return d.research[race + ':' + k] || researchByKey[k];
      },
      allUnits(r) {
        const race = r || myRace;
        return allU.filter((u) => u.race === race);
      },
      allBuildings(r) {
        const race = r || myRace;
        return allB.filter((b) => b.race === race);
      },
    };
  }

  let _dataCatalog = null;
  // distance fields over the static terrain, by source tile (most recent last)
  let _distCache = [];
  // standing trees by tile, as far as this seat knows
  let _trees = new Set();
  let _reserve = null;

  function makeMapView(snap) {
    const m = _static.map;
    const w = m.width;
    const h = m.height;
    const dyn = snap.dynamicMap;
    const blockedSet = new Set(dyn.blocked);
    if (dyn.felled.length) {
      for (const k of dyn.felled) { _trees.delete(k); m.walkable[k] = 1; m.buildable[k] = 1; }
      _distCache = [];
    }

    function bitAt(words, tx, ty) {
      if (tx < 0 || ty < 0 || tx >= w || ty >= h) return false;
      const idx = ty * w + tx;
      return ((words[idx >>> 5] >>> (idx & 31)) & 1) !== 0;
    }
    function hasPower(x, y) {
      for (let i = 0; i < dyn.power.length; i++) {
        const p = dyn.power[i];
        const dx = p.x - x, dy = p.y - y;
        if (dx * dx + dy * dy <= p.r * p.r) return true;
      }
      return false;
    }
    function hasGround(tx, ty) {
      return bitAt(dyn.groundWords, tx, ty);
    }
    // tiles this seat can build on (1) or not (2), filled in as they are asked for
    const open = new Uint8Array(w * h);
    function isOpen(x, y) {
      const k = y * w + x;
      if (!open[k]) open[k] = m.buildable[k] && !blockedSet.has(k) && bitAt(dyn.expWords, x, y) ? 1 : 2;
      return open[k] === 1;
    }
    // ground units in the way: visible enemies, own cocoons and morphing units
    let _inTheWay = null;
    function inTheWay() {
      if (_inTheWay) return _inTheWay;
      _inTheWay = snap.enemies.filter((e) => !e.isBuilding && !e.air).concat(snap.units.filter((u) => u.morphingTo && !u.air && !u.inside));
      for (const e of snap.eggs) if (e.hatching) _inTheWay.push({ x: e.x, y: e.y, radius: 0.25 });
      return _inTheWay;
    }
    // Mirrors the engine's placement rules (systems/placement.ts) over what this seat knows.
    function canPlace(bType, tx, ty) {
      const b = _dataCatalog.building(bType, snap.me.race);
      return !!b && fits(b, Math.round(tx), Math.round(ty));
    }
    function fits(b, tx, ty) {
      if (b.refinery) {
        for (let i = 0; i < snap.resources.length; i++) {
          const r = snap.resources[i];
          if (r.kind === 'geyser' && !r.hasRefinery && r.tx === tx && r.ty === ty) return bitAt(dyn.expWords, tx, ty);
        }
        return false;
      }
      const bw = b.size[0], bh = b.size[1];
      if (tx < 1 || ty < 1 || tx + bw > w - 1 || ty + bh > h - 1) return false;
      let anyGround = false, allGround = true;
      for (let dy = 0; dy < bh; dy++) {
        for (let dx = 0; dx < bw; dx++) {
          const x = tx + dx, y = ty + dy;
          if (!isOpen(x, y)) return false;
          if (hasGround(x, y)) anyGround = true; else allGround = false;
        }
      }
      if (b.needsGround && !allGround) return false;
      if (!b.needsGround && anyGround && _dataCatalog.race(snap.me.race).mechanics.placement !== 'ground') return false;
      if (b.townhall) {
        const g = ${TOWNHALL_RESOURCE_GAP};
        for (let i = 0; i < snap.resources.length; i++) {
          const r = snap.resources[i];
          if (r.kind !== 'refinery' && r.tx < tx + bw + g && r.tx + r.tw > tx - g && r.ty < ty + bh + g && r.ty + r.th > ty - g) return false;
        }
      }
      if (b.needsPower && !hasPower(tx + bw / 2, ty + bh / 2)) return false;
      for (const u of inTheWay()) {
        const qx = _math.clamp(u.x, tx, tx + bw), qy = _math.clamp(u.y, ty, ty + bh);
        const dx = u.x - qx, dy = u.y - qy;
        if (dx * dx + dy * dy < u.radius * u.radius * 0.8) return false;
      }
      return true;
    }
    // how near each tile is to a building or an ordered site, 0 beyond BUILDING_GAP; built on first use, once per think
    let near = null;
    function markNear(k) {
      const x0 = k % w, y0 = (k - x0) / w;
      for (let y = Math.max(0, y0 - ${BUILDING_GAP}); y <= Math.min(h - 1, y0 + ${BUILDING_GAP}); y++)
        for (let x = Math.max(0, x0 - ${BUILDING_GAP}); x <= Math.min(w - 1, x0 + ${BUILDING_GAP}); x++) {
          const n = ${BUILDING_GAP} + 1 - Math.max(Math.abs(x - x0), Math.abs(y - y0));
          if (n > near[y * w + x]) near[y * w + x] = n;
        }
    }
    const pending = [];
    function reserve(bType, tx, ty) {
      const b = _dataCatalog.building(bType, snap.me.race);
      if (!b || b.refinery) return;
      for (let dy = 0; dy < b.size[1]; dy++) for (let dx = 0; dx < b.size[0]; dx++) {
        const k = (ty + dy) * w + tx + dx;
        if (near) markNear(k);
        else pending.push(k);
      }
    }
    function spaced(bw, bh, tx, ty, gap) {
      if (!near) {
        near = new Uint8Array(w * h);
        for (const k of blockedSet) markNear(k);
        for (const k of pending) markNear(k);
      }
      for (let y = ty; y < ty + bh; y++) for (let x = tx; x < tx + bw; x++) if (near[y * w + x] > ${BUILDING_GAP} - gap) return false;
      return true;
    }
    _reserve = reserve;
    for (let i = 0; i < snap.units.length; i++) {
      const o = snap.units[i].order;
      if (o && o.kind === 'build' && o.buildType) reserve(o.buildType, o.x, o.y);
    }
    function findPlacement(bType, near, maxRadius, accept, gap = ${BUILDING_GAP}) {
      const b = _dataCatalog.building(bType, snap.me.race);
      if (!b) return null;
      const origin = near || snap.me.startPos;
      if (b.refinery) {
        let best = null, bestD = Infinity;
        for (let i = 0; i < snap.resources.length; i++) {
          const r = snap.resources[i];
          if (r.kind === 'geyser' && !r.hasRefinery) {
            const d = _math.distSq(origin, r);
            if (d < bestD) { bestD = d; best = { x: r.tx, y: r.ty }; }
          }
        }
        return best;
      }
      const cx = Math.round(origin.x - b.size[0] / 2);
      const cy = Math.round(origin.y - b.size[1] / 2);
      const lim = maxRadius || 16;
      const ok = (x, y) => spaced(b.size[0], b.size[1], x, y, gap) && fits(b, x, y) && (!accept || accept({ x, y }));
      if (ok(cx, cy)) return { x: cx, y: cy };
      for (let r = 1; r <= lim; r++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx += Math.abs(dy) === r ? 1 : 2 * r) {
            if (ok(cx + dx, cy + dy)) return { x: cx + dx, y: cy + dy };
          }
        }
      }
      return null;
    }
    // Full breadth-first distance field from the source tile, cached across steps (terrain is static).
    function distField(src) {
      for (let i = 0; i < _distCache.length; i++) if (_distCache[i].src === src) return _distCache[i].d;
      const d = new Int32Array(w * h).fill(-1);
      const q = new Int32Array(w * h);
      let head = 0, tail = 0;
      d[src] = 0;
      q[tail++] = src;
      while (head < tail) {
        const i = q[head++];
        const x = i % w, d1 = d[i] + 1;
        if (x > 0 && d[i - 1] < 0 && m.walkable[i - 1]) { d[i - 1] = d1; q[tail++] = i - 1; }
        if (x < w - 1 && d[i + 1] < 0 && m.walkable[i + 1]) { d[i + 1] = d1; q[tail++] = i + 1; }
        if (i >= w && d[i - w] < 0 && m.walkable[i - w]) { d[i - w] = d1; q[tail++] = i - w; }
        if (i + w < w * h && d[i + w] < 0 && m.walkable[i + w]) { d[i + w] = d1; q[tail++] = i + w; }
      }
      _distCache.push({ src, d });
      if (_distCache.length > 8) _distCache.shift();
      return d;
    }
    function pathDistance(from, to) {
      const sx = _math.clamp(Math.floor(from.x), 0, w - 1);
      const sy = _math.clamp(Math.floor(from.y), 0, h - 1);
      const gx = _math.clamp(Math.floor(to.x), 0, w - 1);
      const gy = _math.clamp(Math.floor(to.y), 0, h - 1);
      if (sx === gx && sy === gy) return 0;
      const src = sy * w + sx;
      if (!m.walkable[src] || !m.walkable[gy * w + gx]) return null;
      const d = distField(src)[gy * w + gx];
      return d >= 0 ? d : null;
    }

    return {
      id: m.id,
      width: w,
      height: h,
      bases: m.bases,
      startLocations: m.startLocations,
      enemyStarts: m.enemyStarts,
      ramps: m.ramps,
      camps: m.camps.map((c, i) => ({ ...c, cleared: dyn.cleared.includes(i) })),
      beacons: m.beacons.map((b, i) => ({ ...b, holder: dyn.holders[i] })),
      nights: m.nights,
      isRamp(tx, ty) {
        tx = Math.floor(tx); ty = Math.floor(ty);
        return tx >= 0 && ty >= 0 && tx < w && ty < h && m.ramp[ty * w + tx] === 1;
      },
      walkable(tx, ty) {
        tx = Math.floor(tx); ty = Math.floor(ty);
        return tx >= 0 && ty >= 0 && tx < w && ty < h && m.walkable[ty * w + tx] === 1;
      },
      tree(tx, ty) {
        tx = Math.floor(tx); ty = Math.floor(ty);
        return tx >= 0 && ty >= 0 && tx < w && ty < h && _trees.has(ty * w + tx);
      },
      buildable(tx, ty) {
        tx = Math.floor(tx); ty = Math.floor(ty);
        return tx >= 0 && ty >= 0 && tx < w && ty < h && m.buildable[ty * w + tx] === 1 && !blockedSet.has(ty * w + tx);
      },
      elevation(tx, ty) {
        tx = Math.floor(tx); ty = Math.floor(ty);
        return tx >= 0 && ty >= 0 && tx < w && ty < h ? m.elevation[ty * w + tx] : 0;
      },
      visible(tx, ty) { return bitAt(dyn.visWords, Math.floor(tx), Math.floor(ty)); },
      explored(tx, ty) { return bitAt(dyn.expWords, Math.floor(tx), Math.floor(ty)); },
      hasPower,
      hasGround,
      canPlace,
      findPlacement,
      pathDistance,
    };
  }

  function makeActions(queue) {
    function emitCast(ids, ability, target, opts) {
      const cmd = { c: 'ability', ids: toIds(ids), a: String(ability) };
      if (typeof target === 'number') cmd.t = target;
      else if (target && typeof target === 'object') {
        if (typeof target.id === 'number') cmd.t = target.id;
        if (typeof target.x === 'number' && typeof target.y === 'number') { cmd.x = target.x; cmd.y = target.y; }
      }
      if (opts && opts.queue) cmd.q = true;
      queue.push(cmd);
    }
    return {
      move(units, pos, opts) { queue.push({ c: 'move', ids: toIds(units), x: pos.x, y: pos.y, ...(opts && opts.queue ? { q: true } : {}) }); },
      amove(units, pos, opts) { queue.push({ c: 'amove', ids: toIds(units), x: pos.x, y: pos.y, ...(opts && opts.queue ? { q: true } : {}) }); },
      attack(units, target, opts) { queue.push({ c: 'attack', ids: toIds(units), t: toId(target), ...(opts && opts.queue ? { q: true } : {}) }); },
      patrol(units, pos, opts) { queue.push({ c: 'patrol', ids: toIds(units), x: pos.x, y: pos.y, ...(opts && opts.queue ? { q: true } : {}) }); },
      stop(units) { queue.push({ c: 'stop', ids: toIds(units) }); },
      hold(units) { queue.push({ c: 'hold', ids: toIds(units) }); },
      gather(workers, res, opts) { queue.push({ c: 'gather', ids: toIds(workers), t: toId(res), ...(opts && opts.queue ? { q: true } : {}) }); },
      returnCargo(workers, opts) { queue.push({ c: 'return', ids: toIds(workers), ...(opts && opts.queue ? { q: true } : {}) }); },
      repair(workers, target, opts) { queue.push({ c: 'repair', ids: toIds(workers), t: toId(target), ...(opts && opts.queue ? { q: true } : {}) }); },
      build(worker, building, tile, opts) { if (_reserve) _reserve(String(building), tile.x, tile.y); queue.push({ c: 'build', ids: toIds(worker), d: String(building), tx: tile.x, ty: tile.y, ...(opts && opts.queue ? { q: true } : {}) }); },
      train(building, unit) { queue.push({ c: 'train', ids: toIds(building), d: String(unit) }); },
      research(building, r) { queue.push({ c: 'research', ids: toIds(building), r: String(r) }); },
      morph(entity, to) { queue.push({ c: 'morph', ids: toIds(entity), d: String(to) }); },
      cancel(building, slot) { queue.push({ c: 'cancel', id: toId(building), slot: slot || 0 }); },
      rally(building, pos, target) { queue.push({ c: 'rally', ids: toIds(building), x: pos.x, y: pos.y, ...(target !== undefined ? { t: toId(target) } : {}) }); },
      cast: emitCast,
      load(units, carrier, opts) { queue.push({ c: 'load', ids: toIds(units), t: toId(carrier), ...(opts && opts.queue ? { q: true } : {}) }); },
      unload(carrier, pos, opts) { queue.push({ c: 'unload', ids: toIds(carrier), ...(pos ? { x: pos.x, y: pos.y } : {}), ...(opts && opts.queue ? { q: true } : {}) }); },
      setAutocast(units, on) { queue.push({ c: 'autocast', ids: toIds(units), on: !!on }); },
      uproot(buildings) { queue.push({ c: 'uproot', ids: toIds(buildings) }); },
      root(walker, tile, opts) { queue.push({ c: 'root', id: toId(walker), tx: tile.x, ty: tile.y, ...(opts && opts.queue ? { q: true } : {}) }); },
      fell(units, tile, opts) { queue.push({ c: 'fell', ids: toIds(units), tx: Math.floor(tile.x), ty: Math.floor(tile.y), ...(opts && opts.queue ? { q: true } : {}) }); },
      surrender() { queue.push({ c: 'surrender' }); },
    };
  }

  function hydrateUnit(u, act) {
    u.move = (pos, opts) => act.move([u.id], pos, opts);
    u.amove = (pos, opts) => act.amove([u.id], pos, opts);
    u.attack = (t, opts) => act.attack([u.id], t, opts);
    u.patrol = (pos, opts) => act.patrol([u.id], pos, opts);
    u.stop = () => act.stop([u.id]);
    u.hold = () => act.hold([u.id]);
    u.gather = (r, opts) => act.gather([u.id], r, opts);
    u.returnCargo = (opts) => act.returnCargo([u.id], opts);
    u.repair = (t, opts) => act.repair([u.id], t, opts);
    u.build = (b, tile, opts) => act.build(u.id, b, tile, opts);
    u.morph = (to) => act.morph(u.id, to);
    u.load = (t, opts) => act.load([u.id], t, opts);
    u.unload = (pos, opts) => act.unload(u.id, pos, opts);
    u.setAutocast = (on) => act.setAutocast([u.id], on);
    u.root = (tile, opts) => act.root(u.id, tile, opts);
    u.fell = (tile, opts) => act.fell([u.id], tile, opts);
    u.cast = (ab, target, opts) => act.cast([u.id], ab, target, opts);
    return u;
  }

  function hydrateBuilding(b, act) {
    b.train = (u) => act.train(b.id, u);
    b.research = (r) => act.research(b.id, r);
    b.morph = (to) => act.morph(b.id, to);
    b.rally = (pos, t) => act.rally(b.id, pos, t);
    b.cancel = (slot) => act.cancel(b.id, slot);
    b.unload = () => act.unload(b.id);
    b.uproot = () => act.uproot([b.id]);
    b.stop = () => act.stop([b.id]);
    b.cast = (ab, target, opts) => act.cast([b.id], ab, target, opts);
    return b;
  }

  host.__slopRegisterBot = function (bot) {
    if (!bot || typeof bot !== 'object' || typeof bot.onStep !== 'function') {
      throw new Error('Bot must export an object with an onStep(ctx) method.');
    }
    _bot = bot;
  };

  host.__slopInit = function (initJson) {
    _static = JSON.parse(initJson);
    _rngState = (_static.seed | 0) || 1;
    _memory = {};
    _started = false;
    _distCache = [];
    _trees = new Set(_static.map.trees);
    _dataCatalog = makeDataCatalog(_static.data, _static.race);
  };

  host.__slopStep = function (snapJson) {
    const snap = JSON.parse(snapJson);
    const queue = [];
    const act = makeActions(queue);
    const units = snap.units.map((u) => hydrateUnit(u, act));
    const buildings = snap.buildings.map((b) => hydrateBuilding(b, act));
    const ctx = {
      tick: snap.tick,
      time: snap.time,
      stepInterval: snap.stepInterval,
      me: snap.me,
      units,
      buildings,
      eggs: snap.eggs,
      enemies: snap.enemies,
      wild: snap.wild,
      corpses: snap.corpses,
      night: snap.night,
      resources: snap.resources,
      effects: snap.effects,
      map: makeMapView(snap),
      data: _dataCatalog,
      events: snap.events,
      lastErrors: snap.lastErrors,
      act,
      rng: makeRng(),
      math: _math,
      memory: _memory,
    };
    if (!_started) {
      _started = true;
      if (typeof _bot.onStart === 'function') _bot.onStart(ctx);
    }
    _bot.onStep(ctx);
    return JSON.stringify(queue);
  };
`;
