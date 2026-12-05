// The one Bot runtime: turns a BotDef plus per-step snapshots into a BotContext and collects
// the wire commands it issues. It is plain JS so the same code runs inside the QuickJS sandbox
// (custom bots) and natively in the engine (built-in bots), with identical behaviour.

import { BOT_MAX_FAULTS, type BotWireCommand } from '@slopwar/api';
import type { AnyBotDef } from './bot-registry.ts';
import type { BotDriver, BotStaticInit, BotStepOutput, BotStepSnapshot } from './bot-bridge.ts';
import { hashContent } from './replay.ts';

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

  function makeMapView(snap) {
    const m = _static.map;
    const w = m.width;
    const h = m.height;
    const dyn = snap.dynamicMap;
    const blockedSet = new Set(dyn.blocked);
    const groundSet = dyn.ground.length ? new Set(dyn.ground) : null;
    const myRaceData = _dataCatalog.race(snap.me.race);
    const placementMode = myRaceData ? myRaceData.mechanics.placement : 'anywhere';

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
      if (!groundSet) return false;
      return groundSet.has(ty * w + tx);
    }
    function canPlace(bType, tx, ty) {
      const b = _dataCatalog.building(bType, snap.me.race);
      if (!b) return false;
      tx = Math.round(tx); ty = Math.round(ty);
      if (b.refinery) {
        for (let i = 0; i < snap.resources.length; i++) {
          const r = snap.resources[i];
          if (r.kind === 'geyser' && !r.hasRefinery && r.tx === tx && r.ty === ty) return true;
        }
        return false;
      }
      const bw = b.size[0], bh = b.size[1];
      if (tx < 0 || ty < 0 || tx + bw > w || ty + bh > h) return false;
      const e0 = m.elevation[ty * w + tx];
      for (let dy = 0; dy < bh; dy++) {
        for (let dx = 0; dx < bw; dx++) {
          const idx = (ty + dy) * w + (tx + dx);
          if (!m.buildable[idx] || blockedSet.has(idx) || m.elevation[idx] !== e0) return false;
          if (placementMode === 'ground' && !b.townhall && !hasGround(tx + dx, ty + dy)) return false;
        }
      }
      if (b.needsPower && !hasPower(tx + bw / 2, ty + bh / 2)) return false;
      return true;
    }
    function findPlacement(bType, near, maxRadius) {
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
      if (canPlace(bType, cx, cy)) return { x: cx, y: cy };
      for (let r = 1; r <= lim; r++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
            if (canPlace(bType, cx + dx, cy + dy)) return { x: cx + dx, y: cy + dy };
          }
        }
      }
      return null;
    }
    function pathDistance(from, to) {
      const sx = _math.clamp(Math.floor(from.x), 0, w - 1);
      const sy = _math.clamp(Math.floor(from.y), 0, h - 1);
      const gx = _math.clamp(Math.floor(to.x), 0, w - 1);
      const gy = _math.clamp(Math.floor(to.y), 0, h - 1);
      if (sx === gx && sy === gy) return 0;
      const distArr = new Int16Array(w * h).fill(-1);
      const qx = new Int16Array(w * h);
      const qy = new Int16Array(w * h);
      let head = 0, tail = 0;
      distArr[sy * w + sx] = 0;
      qx[tail] = sx; qy[tail] = sy; tail++;
      const dirs = [1, 0, -1, 0, 0, 1, 0, -1];
      let steps = 0;
      while (head < tail && steps < 4000) {
        const x = qx[head], y = qy[head]; head++; steps++;
        const d0 = distArr[y * w + x];
        for (let k = 0; k < 8; k += 2) {
          const nx = x + dirs[k], ny = y + dirs[k + 1];
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const ni = ny * w + nx;
          if (distArr[ni] >= 0 || !m.walkable[ni]) continue;
          if (nx === gx && ny === gy) return d0 + 1;
          distArr[ni] = d0 + 1;
          qx[tail] = nx; qy[tail] = ny; tail++;
        }
      }
      return null;
    }

    return {
      id: m.id,
      width: w,
      height: h,
      bases: m.bases,
      startLocations: m.startLocations,
      enemyStarts: m.enemyStarts,
      walkable(tx, ty) {
        tx = Math.floor(tx); ty = Math.floor(ty);
        return tx >= 0 && ty >= 0 && tx < w && ty < h && m.walkable[ty * w + tx] === 1;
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
      build(worker, building, tile, opts) { queue.push({ c: 'build', ids: toIds(worker), d: String(building), tx: tile.x, ty: tile.y, ...(opts && opts.queue ? { q: true } : {}) }); },
      train(building, unit) { queue.push({ c: 'train', ids: toIds(building), d: String(unit) }); },
      research(building, r) { queue.push({ c: 'research', ids: toIds(building), r: String(r) }); },
      morph(entity, to) { queue.push({ c: 'morph', ids: toIds(entity), d: String(to) }); },
      cancel(building, slot) { queue.push({ c: 'cancel', id: toId(building), slot: slot || 0 }); },
      rally(building, pos, target) { queue.push({ c: 'rally', ids: toIds(building), x: pos.x, y: pos.y, ...(target !== undefined ? { t: toId(target) } : {}) }); },
      cast: emitCast,
      load(units, carrier, opts) { queue.push({ c: 'load', ids: toIds(units), t: toId(carrier), ...(opts && opts.queue ? { q: true } : {}) }); },
      unload(carrier, pos, opts) { queue.push({ c: 'unload', ids: toIds(carrier), ...(pos ? { x: pos.x, y: pos.y } : {}), ...(opts && opts.queue ? { q: true } : {}) }); },
      setAutocast(units, on) { queue.push({ c: 'autocast', ids: toIds(units), on: !!on }); },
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
      enemies: snap.enemies,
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

interface RuntimeHost {
  __slopRegisterBot(bot: unknown): void;
  __slopInit(initJson: string): void;
  __slopStep(snapJson: string): string;
}

/** Run a trusted built-in bot natively through the shared runtime (same JSON boundary as the sandbox). */
export function createNativeBotDriver(def: AnyBotDef): BotDriver {
  const host = {} as RuntimeHost;
  new Function('host', BOT_RUNTIME_JS)(host);
  host.__slopRegisterBot(def);
  let faults = 0;
  return {
    id: def.id,
    name: def.name,
    hash: hashContent(def.onStep.toString()),
    init(data: BotStaticInit) {
      host.__slopInit(JSON.stringify(data));
      return [];
    },
    step(snapshot: BotStepSnapshot): BotStepOutput {
      try {
        return { commands: JSON.parse(host.__slopStep(JSON.stringify(snapshot))) as BotWireCommand[], faults: [] };
      } catch (e) {
        faults++;
        const fault = { code: 'SW7002', tick: snapshot.tick, message: String((e as Error)?.message ?? e), faultsUsed: faults, faultsMax: BOT_MAX_FAULTS };
        return { commands: [], faults: [fault], forfeited: faults >= BOT_MAX_FAULTS };
      }
    },
    dispose() {},
  };
}
