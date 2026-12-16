import { defineBot } from '@slopwar/api';
import type fish from '../../races/fish/index.ts';

type Pos = { x: number; y: number };

const d2 = (a: Pos, b: Pos) => {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
};

const dist = (a: Pos, b: Pos) => Math.sqrt(d2(a, b));

export default defineBot<typeof fish>({
  id: 'mass-disruptor',
  name: 'Mass Disruptor',
  desc: 'Pearl blasts behind flyingfish and waterspouts',
  race: 'fish',
  avatar: 'oyster',

  onStep(ctx) {
    const mem = ctx.memory as Record<string, any>;
    const me = ctx.me;
    const workers = ctx.units.filter((u) => u.worker && !u.inside);
    const allWorkers = ctx.units.filter((u) => u.worker);
    const halls = ctx.buildings.filter((b) => b.type === 'throne');
    const readyHalls = halls.filter((b) => b.built);
    const main = readyHalls[0] ?? halls[0] ?? me.startPos;
    const enemyStart: Pos = ctx.map.enemyStarts[0] ?? { x: ctx.map.width / 2, y: ctx.map.height / 2 };

    let minerals = me.minerals;
    let gas = me.gas;
    let supplyUsed = me.supplyUsed;

    // Track refused builds and bad tiles
    const badTiles: Record<string, number> = mem.badTiles ?? (mem.badTiles = {});
    const expandTries: Record<string, number> = mem.expandTries ?? (mem.expandTries = {});
    for (const e of ctx.lastErrors) {
      if (e.code === 'SW8008' && e.command === 'build') {
        const m = /at \((-?\d+), (-?\d+)\)/.exec(e.message);
        if (m) {
          badTiles[`${m[1]},${m[2]}`] = ctx.tick;
          const bi = ctx.map.bases.findIndex((b) => String(b.tx) === m[1] && String(b.ty) === m[2]);
          if (bi >= 0) expandTries[String(bi)] = (expandTries[String(bi)] ?? 0) + 20;
        }
      }
    }
    if (ctx.tick % 600 === 0) {
      for (const k in badTiles) if (ctx.tick - badTiles[k]! > 1200) delete badTiles[k];
    }

    // Track seen enemy buildings & air threat
    const seenBld: Record<string, { x: number; y: number; hall: boolean }> =
      mem.seenBld ?? (mem.seenBld = {});
    let visibleEnemyAir = 0;
    for (const e of ctx.enemies) {
      if (e.isBuilding) {
        const bd = ctx.data.building(e.type, e.race);
        seenBld[String(e.id)] = { x: e.x, y: e.y, hall: !!bd?.townhall };
      } else if (e.air && !e.worker) {
        const ud = ctx.data.unit(e.type, e.race);
        visibleEnemyAir += ud?.supply ?? 2;
      }
    }
    for (const ev of ctx.events) {
      if (ev.kind === 'enemyKilled') delete seenBld[String(ev.id)];
    }
    for (const k in seenBld) {
      const s = seenBld[k]!;
      if (ctx.map.visible(Math.floor(s.x), Math.floor(s.y)) && !ctx.enemies.some((e) => String(e.id) === k)) {
        delete seenBld[k];
      }
    }
    if (visibleEnemyAir > 0) {
      mem.enemyAirPeak = Math.max(mem.enemyAirPeak ?? 0, visibleEnemyAir);
      mem.enemyAirAt = ctx.tick;
    } else if (ctx.tick - (mem.enemyAirAt ?? -1e9) > 2400) {
      mem.enemyAirPeak = Math.max(0, (mem.enemyAirPeak ?? 0) * 0.98);
    }

    // Helpers
    const walk = (p: Pos): Pos | null => {
      const x = ctx.math.clamp(p.x, 1, ctx.map.width - 2);
      const y = ctx.math.clamp(p.y, 1, ctx.map.height - 2);
      if (ctx.map.walkable(Math.floor(x), Math.floor(y))) return { x, y };
      for (let r = 1; r <= 5; r++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
            const tx = Math.floor(x) + dx;
            const ty = Math.floor(y) + dy;
            if (tx >= 1 && ty >= 1 && tx < ctx.map.width - 1 && ty < ctx.map.height - 1 && ctx.map.walkable(tx, ty)) {
              return { x: tx + 0.5, y: ty + 0.5 };
            }
          }
        }
      }
      return null;
    };

    const heading = (u: any, kind: string, p: Pos, slack: number) =>
      u.order.kind === kind &&
      u.order.x !== undefined &&
      u.order.y !== undefined &&
      dist({ x: u.order.x, y: u.order.y }, p) < slack;

    const bCount = (type: string) =>
      ctx.buildings.filter((b) => b.type === type).length +
      workers.filter((w) => w.order.kind === 'build' && w.order.buildType === type).length;

    const bBuilt = (type: string) => ctx.buildings.filter((b) => b.type === type && b.built).length;

    const techHas = (k: string) => (me.tech[k] ?? 0) > 0;
    const techMet = (reqs: readonly string[]) => reqs.every((r) => techHas(r));

    const unitTotal = (type: string) =>
      ctx.units.filter((u) => u.type === type).length +
      ctx.buildings.reduce((n, b) => n + b.queue.filter((q) => q.kind === 'unit' && q.id === type).length, 0);

    // =========================================================================
    // 1. ECONOMY: MINERAL & GAS SATURATION + WORKER PRODUCTION
    // =========================================================================
    const patchToHall = new Map<number, number>();
    const hallPatches = new Map<number, number[]>();
    for (const h of readyHalls) {
      const f = ctx.resources.filter(
        (r) => r.kind === 'mineral' && r.amount > 0 && dist(h, r) < 10 && !patchToHall.has(r.id)
      );
      for (const r of f) patchToHall.set(r.id, h.id);
      hallPatches.set(h.id, f.map((r) => r.id));
    }

    const onPatch = new Map<number, number>();
    const onHall = new Map<number, number>();
    const refineries = ctx.resources.filter(
      (r) => r.kind === 'refinery' && r.owner === me.index && r.amount > 0 && ctx.buildings.some((b) => b.id === r.id && b.built)
    );
    const refIds = new Set(refineries.map((r) => r.id));

    for (const w of workers) {
      if (w.order.kind === 'gather' && w.order.targetId !== undefined && patchToHall.has(w.order.targetId)) {
        const pid = w.order.targetId;
        const hid = patchToHall.get(pid)!;
        onPatch.set(pid, (onPatch.get(pid) ?? 0) + 1);
        onHall.set(hid, (onHall.get(hid) ?? 0) + 1);
      }
    }

    const assignMine = (w: any) => {
      const open = readyHalls.filter((h) => (onHall.get(h.id) ?? 0) < (hallPatches.get(h.id)?.length ?? 0) * 2);
      const h = ctx.math.nearest(w, open.length ? open : readyHalls);
      if (!h) return;
      let best: number | undefined;
      for (const id of hallPatches.get(h.id) ?? []) {
        if (best === undefined || (onPatch.get(id) ?? 0) < (onPatch.get(best) ?? 0)) best = id;
      }
      if (best === undefined) return;
      onPatch.set(best, (onPatch.get(best) ?? 0) + 1);
      onHall.set(h.id, (onHall.get(h.id) ?? 0) + 1);
      w.gather(best);
    };

    const gasPerRef = gas > 900 && minerals < 250 ? 1 : gas > 600 && minerals < 200 ? 2 : 3;
    for (const r of refineries) {
      const onGas =
        workers.filter((w) => w.order.kind === 'gather' && w.order.targetId === r.id).length +
        allWorkers.filter((w) => w.inside === r.id).length;
      if (onGas > gasPerRef) {
        const excess = workers
          .filter((w) => w.order.kind === 'gather' && w.order.targetId === r.id && !w.carrying)
          .slice(0, onGas - gasPerRef);
        for (const w of excess) assignMine(w);
      } else if (onGas < gasPerRef) {
        const free = workers.filter(
          (w) =>
            w.id !== mem.expandWorker &&
            !w.carrying &&
            (w.idle || (w.order.kind === 'gather' && patchToHall.has(w.order.targetId ?? -1)))
        );
        for (let i = onGas; i < gasPerRef && free.length > 0; i++) {
          const pick = ctx.math.nearest(r, free);
          if (!pick) break;
          free.splice(free.indexOf(pick), 1);
          pick.gather(r);
        }
      }
    }

    for (const w of workers) {
      if (w.idle && w.id !== mem.expandWorker) assignMine(w);
    }

    if (ctx.tick % 120 === 0) {
      for (const h of readyHalls) {
        const cap = (hallPatches.get(h.id)?.length ?? 0) * 2;
        const extra = (onHall.get(h.id) ?? 0) - cap;
        if (extra <= 0) continue;
        const spare = workers
          .filter((w) => w.order.kind === 'gather' && patchToHall.get(w.order.targetId ?? -1) === h.id && !w.carrying)
          .slice(0, extra);
        for (const w of spare) assignMine(w);
      }
    }

    let totalPatches = 0;
    for (const h of readyHalls) totalPatches += hallPatches.get(h.id)?.length ?? 0;
    const wantWorkers = Math.min(58, totalPatches * 2 + refineries.length * 3 + (halls.length < 3 ? 4 : 0));
    const queuedWorkers = halls.reduce((n, h) => n + h.queue.filter((q) => q.id === 'shrimp').length, 0);
    let currentWorkers = allWorkers.length + queuedWorkers;
    for (const h of readyHalls) {
      if (currentWorkers >= wantWorkers) break;
      if (h.queue.length >= 1) continue;
      if (minerals < 50 || supplyUsed >= me.supplyMax) break;
      h.train('shrimp');
      minerals -= 50;
      supplyUsed += 1;
      currentWorkers++;
    }

    // =========================================================================
    // 2. BUILDING PLACEMENT & MACRO
    // =========================================================================
    const keepOut = halls.map((h) => {
      let x0 = h.tx;
      let y0 = h.ty;
      let x1 = h.tx + h.tw;
      let y1 = h.ty + h.th;
      for (const r of ctx.resources) {
        if (r.kind === 'refinery' || d2(r, h) > 100) continue;
        if (r.tx < x0) x0 = r.tx;
        if (r.ty < y0) y0 = r.ty;
        if (r.tx + 2 > x1) x1 = r.tx + 2;
        if (r.ty + 2 > y1) y1 = r.ty + 2;
      }
      return { x0: x0 - 1, y0: y0 - 1, x1: x1 + 1, y1: y1 + 1 };
    });

    const inKeepOut = (tx: number, ty: number, w: number, h: number) =>
      keepOut.some((k) => tx < k.x1 && tx + w > k.x0 && ty < k.y1 && ty + h > k.y0);

    const pickBuilder = (near: Pos) => {
      const cands = workers.filter(
        (w) =>
          w.id !== mem.expandWorker &&
          (w.idle || (w.order.kind === 'gather' && !refIds.has(w.order.targetId ?? -1)))
      );
      if (!cands.length) return workers.find((w) => w.id !== mem.expandWorker);
      return cands.sort((a, b) => dist(a, near) + (a.carrying ? 3 : 0) - (dist(b, near) + (b.carrying ? 3 : 0)))[0];
    };

    const awayFromResources = (h: Pos): Pos => {
      const res = ctx.resources.filter((r) => r.kind !== 'refinery' && d2(r, h) < 100);
      const c = ctx.math.centroid(res);
      if (!c) return { x: 0, y: 1 };
      const d = dist(h, c) || 1;
      return { x: (h.x - c.x) / d, y: (h.y - c.y) / d };
    };

    const findPlacement = (type: string, near?: Pos): Pos | null => {
      const bd = ctx.data.building(type);
      if (!bd) return null;
      const [w, h] = bd.size;

      const anchors: Pos[] = [];
      if (near) anchors.push(near);
      if (bd.needsPower) {
        for (const b of ctx.buildings) {
          if (b.built && (ctx.data.building(b.type)?.powerRadius ?? 0) > 0) anchors.push(b);
        }
      }
      const aw = awayFromResources(main);
      anchors.push({ x: main.x + aw.x * 7, y: main.y + aw.y * 7 });
      anchors.push({ x: main.x + aw.y * 7, y: main.y - aw.x * 7 });
      anchors.push({ x: main.x - aw.y * 7, y: main.y + aw.x * 7 });
      for (const hl of readyHalls) {
        if (hl === main) continue;
        const haw = awayFromResources(hl);
        anchors.push({ x: hl.x + haw.x * 6, y: hl.y + haw.y * 6 });
      }

      const beacons = bd.powerRadius > 0 ? ctx.buildings.filter((b) => b.type === 'beacon') : [];

      for (const strict of [true, false]) {
        for (const a of anchors.slice(0, 7)) {
          const cx = Math.floor(a.x) - Math.floor(w / 2);
          const cy = Math.floor(a.y) - Math.floor(h / 2);
          const maxR = strict ? 8 : 12;
          for (let r = 0; r <= maxR; r++) {
            for (let dy = -r; dy <= r; dy++) {
              const edgeY = dy === -r || dy === r;
              for (let dx = -r; dx <= r; dx += edgeY ? 1 : 2 * r) {
                const tx = cx + dx;
                const ty = cy + dy;
                if (tx < 2 || ty < 2 || tx + w > ctx.map.width - 2 || ty + h > ctx.map.height - 2) {
                  if (r === 0) break;
                  continue;
                }
                if (inKeepOut(tx, ty, w, h) || badTiles[`${tx},${ty}`] !== undefined) {
                  if (r === 0) break;
                  continue;
                }
                if (strict && beacons.length && beacons.some((b) => d2(b, { x: tx + w / 2, y: ty + h / 2 }) < 20)) {
                  if (r === 0) break;
                  continue;
                }
                if (!ctx.map.explored(tx, ty) || !ctx.map.explored(tx + w - 1, ty + h - 1)) {
                  if (r === 0) break;
                  continue;
                }
                if (ctx.map.canPlace(type, tx, ty)) return { x: tx, y: ty };
                if (r === 0) break;
              }
            }
          }
        }
      }
      return null;
    };

    const freeGeyser = () =>
      ctx.resources.find(
        (r) =>
          r.kind === 'geyser' &&
          !r.hasRefinery &&
          r.amount > 0 &&
          ctx.map.explored(r.tx, r.ty) &&
          ctx.map.canPlace('vent', r.tx, r.ty) &&
          readyHalls.some((h) => d2(r, h) <= 169) &&
          !workers.some((w) => w.order.kind === 'build' && w.order.x === r.tx && w.order.y === r.ty)
      );

    let placements = 0;
    let needMorePower = false;

    const build = (type: keyof (typeof fish)['buildings'], near?: Pos): boolean => {
      if (placements >= 2) return false;
      const bd = ctx.data.building(type);
      if (!bd || minerals < bd.minerals || gas < bd.gas || !techMet(bd.requires)) return false;
      let spot: Pos | null = null;
      if (bd.refinery) {
        const g = freeGeyser();
        if (g) spot = { x: g.tx, y: g.ty };
      } else {
        spot = findPlacement(type, near);
        if (!spot && bd.needsPower) needMorePower = true;
      }
      if (!spot) return false;
      const w = pickBuilder({ x: spot.x + bd.size[0] / 2, y: spot.y + bd.size[1] / 2 });
      if (!w) return false;
      w.build(type, spot);
      minerals -= bd.minerals;
      gas -= bd.gas;
      placements++;
      return true;
    };

    // Supply & Power (Pearl Beacons)
    const pendingBeacons =
      ctx.buildings.filter((b) => b.type === 'beacon' && !b.built).length +
      workers.filter((w) => w.order.kind === 'build' && w.order.buildType === 'beacon').length;
    const prodCount = bCount('abyss-forge') + bCount('skyreef') + bCount('grotto') + halls.length;
    const supplyBuffer = supplyUsed < 30 ? 3 : 4 + prodCount * 2;
    const pendingSupply = pendingBeacons * (ctx.data.building('beacon')?.providesSupply ?? 8);
    if (
      (bCount('beacon') === 0 && supplyUsed >= 13) ||
      (me.supplyMax < 200 && me.supplyMax + pendingSupply - supplyUsed <= supplyBuffer && pendingBeacons < 2)
    ) {
      build('beacon');
    }

    const enemyAirThreat = Math.max(visibleEnemyAir, mem.enemyAirPeak ?? 0);
    const wantVents = Math.min(readyHalls.length * 2, supplyUsed >= 15 ? 2 + (readyHalls.length - 1) * 2 : 0);
    const wantAbyssForges = readyHalls.length >= 3 ? 4 : readyHalls.length >= 2 ? 3 : 2;
    const wantSkyreefs = enemyAirThreat >= 8 ? 2 : 1;

    if (bCount('grotto') < 1 && bBuilt('beacon') >= 1) build('grotto');
    if (bCount('vent') < 1 && bCount('grotto') >= 1 && freeGeyser()) build('vent');
    if (bCount('tide-archive') < 1 && bBuilt('grotto') >= 1) build('tide-archive');
    if (bCount('vent') < Math.min(2, wantVents) && bCount('tide-archive') >= 1 && freeGeyser()) build('vent');

    const wantHalls =
      ctx.time >= 540 || supplyUsed >= 115
        ? 4
        : (ctx.time >= 360 || supplyUsed >= 64) && bCount('abyss-forge') >= 1
          ? 3
          : bCount('tide-archive') >= 1
            ? 2
            : 1;
    const activeHalls = halls.filter(
      (h) => !h.built || ctx.resources.filter((r) => r.kind === 'mineral' && r.amount > 0 && d2(r, h) <= 100).length >= 4
    ).length;
    const buildingHall = workers.some((w) => w.order.kind === 'build' && w.order.buildType === 'throne');

    const tryExpand = () => {
      if (buildingHall) return false;
      const bases = ctx.map.bases
        .map((b, i) => ({ b, i }))
        .filter(({ b, i }) => {
          if ((expandTries[String(i)] ?? 0) > 40) return false;
          if (ctx.buildings.some((x) => d2(x, b) < 36)) return false;
          if (Object.values(seenBld).some((x) => d2(x, b) < 144)) return false;
          return true;
        })
        .sort((a, b) => (ctx.map.pathDistance(main, a.b) ?? dist(main, a.b) * 2) - (ctx.map.pathDistance(main, b.b) ?? dist(main, b.b) * 2));
      const pick = bases[0];
      if (!pick) return false;
      let w = workers.find((u) => u.id === mem.expandWorker);
      if (!w) {
        w = pickBuilder(pick.b);
        if (!w) return false;
        mem.expandWorker = w.id;
      }
      if (!ctx.map.explored(pick.b.tx, pick.b.ty) || !ctx.map.explored(pick.b.tx + 3, pick.b.ty + 3)) {
        if (w.order.kind !== 'move') w.move(pick.b);
        return true;
      }
      if (minerals < 400) return false;
      if (!ctx.map.canPlace('throne', pick.b.tx, pick.b.ty)) {
        expandTries[String(pick.i)] = (expandTries[String(pick.i)] ?? 0) + 10;
        mem.expandWorker = 0;
        return false;
      }
      w.build('throne', { x: pick.b.tx, y: pick.b.ty });
      minerals -= 400;
      mem.expandWorker = 0;
      return true;
    };

    const needExpand = activeHalls < wantHalls && halls.length < 5 && !buildingHall;
    if (needExpand) tryExpand();

    const naturalReserve = halls.length < 2 && bCount('tide-archive') >= 1 && !buildingHall && minerals < 400 ? 400 : 0;

    if (bCount('leviathan-sanctum') < 1 && bBuilt('tide-archive') >= 1) build('leviathan-sanctum');
    if (bCount('abyss-forge') < Math.min(2, wantAbyssForges) && bBuilt('leviathan-sanctum') >= 1 && minerals - naturalReserve >= 0) {
      build('abyss-forge');
    }

    if (
      bCount('skyreef') < wantSkyreefs &&
      bBuilt('tide-archive') >= 1 &&
      (bCount('leviathan-sanctum') >= 1 || enemyAirThreat > 0) &&
      (enemyAirThreat > 0 || naturalReserve === 0)
    ) {
      build('skyreef');
    }

    if (bCount('vent') < wantVents && freeGeyser()) build('vent');
    if (bCount('abyss-forge') < wantAbyssForges && bBuilt('leviathan-sanctum') >= 1 && naturalReserve === 0) build('abyss-forge');
    if (bCount('nacre-forge') < 1 && bCount('abyss-forge') >= 2 && minerals >= 300 && naturalReserve === 0) build('nacre-forge');
    if (bBuilt('nacre-forge') >= 1 && bCount('coral-spire') < Math.min(3, readyHalls.length) && minerals >= 350 && naturalReserve === 0) {
      const front = readyHalls.slice().sort((a, b) => dist(a, enemyStart) - dist(b, enemyStart))[0] ?? main;
      const d = dist(front, enemyStart) || 1;
      build('coral-spire', {
        x: front.x + ((enemyStart.x - front.x) / d) * 5,
        y: front.y + ((enemyStart.y - front.y) / d) * 5,
      });
    }
    if (minerals > 700 && gas > 350 && bCount('abyss-forge') < 5 && bBuilt('leviathan-sanctum') >= 1) {
      build('abyss-forge');
    }

    if (needMorePower && pendingBeacons === 0) build('beacon');

    const learned = (r: string) =>
      me.upgrades.includes(r) || ctx.buildings.some((b) => b.queue.some((q) => q.kind === 'research' && q.id === r));
    for (const b of ctx.buildings) {
      if (b.type !== 'nacre-forge' || !b.built || !b.powered || b.queue.length > 0) continue;
      if (!learned('gale-fins') && unitTotal('flyingfish') >= 2) {
        const rd = ctx.data.research('gale-fins');
        if (rd && minerals >= rd.minerals && gas >= rd.gas) {
          b.research('gale-fins');
          minerals -= rd.minerals;
          gas -= rd.gas;
        }
      }
    }

    // =========================================================================
    // 3. UNIT PRODUCTION: MASS PEARL OYSTER + GALE FLYINGFISH (+ EARLY ARCHERS)
    // =========================================================================
    const oysterCount = unitTotal('oyster');
    const phoenixCount = unitTotal('flyingfish');
    const archerCount = unitTotal('archer');

    const targetPhoenix = Math.min(18, Math.max(4, Math.ceil(enemyAirThreat * 0.8) + 2));
    const techGasReserve = bCount('leviathan-sanctum') === 0 ? 150 : 0;

    const oyData = ctx.data.unit('oyster');
    for (const b of ctx.buildings) {
      if (b.type !== 'abyss-forge' || !b.built || !b.powered || b.queue.length >= 1) continue;
      if (!oyData) continue;
      if (minerals >= oyData.minerals && gas >= oyData.gas && supplyUsed + oyData.supply <= me.supplyMax) {
        b.train('oyster');
        minerals -= oyData.minerals;
        gas -= oyData.gas;
        supplyUsed += oyData.supply;
      }
    }

    const ffData = ctx.data.unit('flyingfish');
    let queuedPhoenix = phoenixCount;
    for (const b of ctx.buildings) {
      if (b.type !== 'skyreef' || !b.built || !b.powered || b.queue.length >= 1) continue;
      if (!ffData) continue;
      const urgentAA = enemyAirThreat > 0 && queuedPhoenix < targetPhoenix;
      const escort = queuedPhoenix < targetPhoenix && (oysterCount >= 2 || (bCount('abyss-forge') >= 1 && gas >= 200));
      if (
        (urgentAA || escort) &&
        minerals - naturalReserve >= ffData.minerals &&
        gas - techGasReserve >= ffData.gas &&
        supplyUsed + ffData.supply <= me.supplyMax
      ) {
        b.train('flyingfish');
        minerals -= ffData.minerals;
        gas -= ffData.gas;
        supplyUsed += ffData.supply;
        queuedPhoenix++;
      }
    }

    const archData = ctx.data.unit('archer');
    const underEarlyAttack = ctx.enemies.some((e) => !e.isBuilding && ctx.buildings.some((b) => d2(b, e) < 225));
    const wantArchers = bBuilt('abyss-forge') > 0 ? (underEarlyAttack && oysterCount < 3 ? 4 : 0) : 4;
    let queuedArchers = archerCount;
    if (archData && queuedArchers < wantArchers) {
      for (const b of ctx.buildings) {
        if (b.type !== 'grotto' || !b.built || !b.powered || b.queue.length >= 1) continue;
        if (queuedArchers >= wantArchers) break;
        const gRes = underEarlyAttack ? 0 : techGasReserve;
        const mRes = underEarlyAttack ? 0 : naturalReserve;
        if (minerals - mRes >= archData.minerals && gas - gRes >= archData.gas && supplyUsed + archData.supply <= me.supplyMax) {
          b.train('archer');
          minerals -= archData.minerals;
          gas -= archData.gas;
          supplyUsed += archData.supply;
          queuedArchers++;
        }
      }
    }

    // =========================================================================
    // 4. ARMY MACRO & MICRO: PEARL OYSTERS + ABYSS PEARLS + PHOENIXES + ARCHERS
    // =========================================================================
    const disruptors = ctx.units.filter((u) => u.type === 'oyster');
    const pearls = ctx.units.filter((u) => u.type === 'pearl');
    const phoenixes = ctx.units.filter((u) => u.type === 'flyingfish');
    const archers = ctx.units.filter((u) => u.type === 'archer');
    const army = [...disruptors, ...phoenixes, ...archers];

    // Track when each Abyss Pearl spawned so we know its remaining lifetime (2.1s)
    const pearlBorn: Record<string, number> = mem.pearlBorn ?? (mem.pearlBorn = {});
    const livePearlIds = new Set<string>();
    for (const p of pearls) {
      const k = String(p.id);
      livePearlIds.add(k);
      if (pearlBorn[k] === undefined) pearlBorn[k] = ctx.time;
    }
    for (const k in pearlBorn) if (!livePearlIds.has(k)) delete pearlBorn[k];

    const frontHall = readyHalls.slice().sort((a, b) => dist(a, enemyStart) - dist(b, enemyStart))[0] ?? main;
    const toFoeD = dist(frontHall, enemyStart) || 1;
    const rally =
      walk({
        x: frontHall.x + ((enemyStart.x - frontHall.x) / toFoeD) * 7,
        y: frontHall.y + ((enemyStart.y - frontHall.y) / toFoeD) * 7,
      }) ?? frontHall;

    // 4A. STEER ABYSS PEARLS — STRICT NO-FRIENDLY-FIRE!
    // Blast radius is 1.5; enforce >= 2.6 clearance from ALL friendly ground units!
    const friendlyGround = ctx.units.filter((u) => u.type !== 'pearl' && !u.air);
    const minFriendDist = (p: Pos) => {
      let md = 1e9;
      for (const f of friendlyGround) {
        const d = dist(p, f);
        if (d < md) md = d;
      }
      return md;
    };

    const safestEscapeFromFriendlies = (from: Pos, stepLen: number, preferDir?: Pos): Pos | null => {
      let bestSpot: Pos | null = null;
      let bestScore = -1e9;
      for (let i = 0; i < 16; i++) {
        const ang = (i * Math.PI * 2) / 16;
        const cx = from.x + Math.cos(ang) * stepLen;
        const cy = from.y + Math.sin(ang) * stepLen;
        if (cx < 1 || cy < 1 || cx > ctx.map.width - 2 || cy > ctx.map.height - 2) continue;
        if (!ctx.map.walkable(Math.floor(cx), Math.floor(cy))) continue;
        const cand = { x: cx, y: cy };
        const mid = { x: (from.x + cx) / 2, y: (from.y + cy) / 2 };
        let sc = Math.min(minFriendDist(cand), minFriendDist(mid) + 0.5) * 10;
        if (preferDir) sc -= dist(cand, preferDir) * 0.25;
        if (sc > bestScore) {
          bestScore = sc;
          bestSpot = cand;
        }
      }
      return bestSpot;
    };

    const enemyGroundUnits = ctx.enemies.filter((e) => !e.isBuilding && !e.air);
    const enemyAllTargets = ctx.enemies.filter((e) => !e.air);
    const enemyAirUnits = ctx.enemies.filter((e) => !e.isBuilding && e.air);

    const claimedTargets = new Set<number>();
    for (const orb of pearls) {
      const ageSec = ctx.time - (pearlBorn[String(orb.id)] ?? ctx.time);
      const almostPop = ageSec >= 1.1; // Last ~1.0s before burst (2.1s total)
      const candidates = enemyAllTargets;

      const safeClearance = almostPop ? 3.0 : 2.6;
      let best: Pos | null = null;
      let bestScore = -1e9;
      let bestId = -1;

      for (const e of candidates) {
        const d = dist(orb, e);
        if (d > 14) continue;
        if (minFriendDist(e) < safeClearance) continue;
        let sc = 0;
        for (const o of candidates) {
          if (d2(o, e) <= 1.65 * 1.65) {
            if (o.isBuilding) sc += 0.8;
            else if (o.worker) sc += 1.2;
            else {
              const ud = ctx.data.unit(o.type, o.race);
              sc += ud ? (ud.minerals + ud.gas) / 70 : 1.5;
            }
          }
        }
        if (claimedTargets.has(e.id)) sc -= 1.5;
        sc -= d * 0.12;
        if (sc > bestScore) {
          bestScore = sc;
          best = { x: e.x, y: e.y };
          bestId = e.id;
        }
      }

      if (best && bestScore > 0) {
        if (almostPop && minFriendDist(orb) < 2.6 && dist(orb, best) > 3.5) {
          const esc = safestEscapeFromFriendlies(orb, 5, best);
          if (esc) orb.move(esc);
        } else {
          if (bestId >= 0) claimedTargets.add(bestId);
          orb.move(best);
        }
      } else {
        const esc = safestEscapeFromFriendlies(orb, 5.5, enemyStart);
        if (esc) orb.move(esc);
      }
    }

    if (!army.length) return;

    // 4B. DETERMINE ARMY STATE: DEFEND / ATTACK / GATHER
    const raiders = ctx.enemies.filter((e) => !e.isBuilding && !e.air && ctx.buildings.some((b) => d2(b, e) < 225));
    const readyDisruptors = disruptors.filter((u) => (u.cooldowns['shot'] ?? 0) <= 0).length;

    let goal: Pos = rally;
    if (raiders.length > 0) {
      mem.state = 'defend';
      goal = ctx.math.centroid(raiders) ?? rally;
    } else {
      if (mem.state === 'defend') mem.state = 'gather';
      const wantAttack =
        disruptors.length >= 6 ||
        (disruptors.length >= 5 && phoenixes.length >= 4) ||
        supplyUsed >= 165;
      const shouldRetreat =
        mem.state === 'attack' &&
        disruptors.length <= 2 &&
        phoenixes.length <= 2 &&
        supplyUsed < 140;

      if (shouldRetreat) {
        mem.state = 'gather';
        mem.target = null;
      } else if (mem.state !== 'attack' && wantAttack) {
        mem.state = 'attack';
      }

      if (mem.state === 'attack') {
        const armyCenter = ctx.math.centroid(disruptors.length ? disruptors : army) ?? rally;
        const cur: Pos | null = mem.target ?? null;
        const arrived = cur && dist(armyCenter, cur) < 7;
        const left = arrived ? ctx.enemies.filter((e) => !e.air && dist(e, cur) < 11) : [];
        const cleared = arrived && !left.length;
        const next = left.length ? ctx.math.nearest(armyCenter, left) : undefined;
        if (next) mem.target = { x: next.x, y: next.y };
        if (!cur || cleared) {
          const blds = Object.values(seenBld);
          let pick: Pos | null = null;
          if (blds.length) {
            blds.sort((a, b) => dist(armyCenter, a) - (a.hall ? 6 : 0) - (dist(armyCenter, b) - (b.hall ? 6 : 0)));
            pick = { x: blds[0]!.x, y: blds[0]!.y };
          } else {
            const unexp = ctx.map.enemyStarts.find((s) => !ctx.map.explored(s.tx, s.ty));
            if (unexp) pick = { x: unexp.x, y: unexp.y };
            else {
              const unseen = ctx.map.bases.filter((b) => !ctx.map.visible(Math.floor(b.x), Math.floor(b.y)));
              pick = (unseen.length ? ctx.rng.pick(unseen) : undefined) ?? enemyStart;
            }
          }
          mem.target = pick;
        }
        goal = mem.target ?? enemyStart;
      } else {
        goal = rally;
      }
    }

    const stepAway = (from: Pos, threat: Pos, len: number, biasHome = true): Pos | null => {
      const d = dist(from, threat) || 1;
      let ax = (from.x - threat.x) / d;
      let ay = (from.y - threat.y) / d;
      if (biasHome) {
        const hd = dist(from, rally) || 1;
        ax += ((rally.x - from.x) / hd) * 0.65;
        ay += ((rally.y - from.y) / hd) * 0.65;
      }
      const base = Math.atan2(ay, ax);
      for (const turn of [0, 0.5, -0.5, 1.0, -1.0, 1.5, -1.5]) {
        const x = from.x + Math.cos(base + turn) * len;
        const y = from.y + Math.sin(base + turn) * len;
        if (x < 1 || y < 1 || x > ctx.map.width - 2 || y > ctx.map.height - 2) continue;
        if (ctx.map.walkable(Math.floor(x), Math.floor(y))) return { x, y };
      }
      return null;
    };

    // Dodge away from ALL mature pearls (age >= 0.3s) so Oysters never walk into a blast
    const dodgePearls = (u: Pos): Pos | null => {
      const dangerous = pearls.filter((p) => {
        const ageSec = ctx.time - (pearlBorn[String(p.id)] ?? ctx.time);
        return ageSec >= 0.3 && d2(p, u) < 3.4 * 3.4;
      });
      if (!dangerous.length) return null;
      let bestSpot: Pos | null = null;
      let bestMinD = -1;
      for (let i = 0; i < 12; i++) {
        const ang = (i * Math.PI * 2) / 12;
        const x = u.x + Math.cos(ang) * 3.5;
        const y = u.y + Math.sin(ang) * 3.5;
        if (x < 1 || y < 1 || x > ctx.map.width - 2 || y > ctx.map.height - 2) continue;
        if (!ctx.map.walkable(Math.floor(x), Math.floor(y))) continue;
        let md = 1e9;
        for (const p of dangerous) {
          const d = dist({ x, y }, p);
          if (d < md) md = d;
        }
        if (md > bestMinD) {
          bestMinD = md;
          bestSpot = { x, y };
        }
      }
      return bestSpot;
    };

    // 4C. PEARL OYSTER (DISRUPTOR) MICRO
    const lastShotTime: number = mem.lastShotTime ?? -100;
    let shotThisStep = false;
    const groundThreats = ctx.enemies.filter((e) => !e.isBuilding && !e.worker);

    for (const u of disruptors) {
      const dodge = dodgePearls(u);
      if (dodge) {
        u.move(dodge);
        continue;
      }

      const cd = u.cooldowns['shot'] ?? 0;
      const nearEnemy = ctx.math.nearest(u, enemyAllTargets);
      const nearThreat = ctx.math.nearest(u, groundThreats);
      const nearUnit = ctx.math.nearest(u, enemyGroundUnits);
      const distUnit = nearUnit ? dist(u, nearUnit) : 1e9;
      const distEnemy = nearEnemy ? dist(u, nearEnemy) : 1e9;
      const distThreat = nearThreat ? dist(u, nearThreat) : 1e9;

      const sieging = distThreat >= 12;
      const staggerOk =
        sieging ||
        ctx.time - lastShotTime >= 1.2 ||
        distThreat < 7.0 ||
        (readyDisruptors >= 6 && ctx.time - lastShotTime >= 0.6);

      if (
        cd <= 0 &&
        !u.stunned &&
        (!shotThisStep || sieging) &&
        staggerOk &&
        nearEnemy &&
        distEnemy <= 11.5 &&
        minFriendDist(nearEnemy) >= 2.2
      ) {
        u.cast('shot');
        mem.lastShotTime = ctx.time;
        shotThisStep = true;
        continue;
      }

      const kiteAt = disruptors.length >= 12 ? 6 : 8.5;
      if (nearThreat && (distThreat < kiteAt || (cd > 0 && distThreat < kiteAt + 4.5))) {
        const away = stepAway(u, nearThreat, 4.0, true);
        if (away && !heading(u, 'move', away, 1.5)) u.move(away);
        continue;
      }

      if (u.shields < u.maxShields * 0.3 && distThreat < 14 && nearThreat) {
        const away = stepAway(u, nearThreat, 4.5, true);
        if (away && !heading(u, 'move', away, 1.5)) u.move(away);
        continue;
      }

      let sx = 0;
      let sy = 0;
      let crowded = 0;
      for (const other of disruptors) {
        if (other.id === u.id) continue;
        const dd = dist(u, other);
        if (dd > 0.01 && dd < 2.1) {
          sx += (u.x - other.x) / dd;
          sy += (u.y - other.y) / dd;
          crowded++;
        }
      }
      if (crowded > 0 && distEnemy <= 12) {
        const sl = Math.hypot(sx, sy) || 1;
        const spread = walk({ x: u.x + (sx / sl) * 2.2, y: u.y + (sy / sl) * 2.2 });
        if (spread && !heading(u, 'move', spread, 1.0)) {
          u.move(spread);
          continue;
        }
      }

      if (nearUnit && distUnit <= kiteAt + 2) {
        if (distUnit < kiteAt + 0.5) {
          const away = stepAway(u, nearUnit, 3.0, true);
          if (away && !heading(u, 'move', away, 1.2)) u.move(away);
        } else {
          u.stop();
        }
        continue;
      }

      const to = walk(goal);
      if (to && dist(u, to) > 4.5 && !heading(u, 'move', to, 2.5)) {
        u.move(to);
      }
    }

    // 4D. GALE FLYINGFISH (PHOENIX) MICRO — ANTI-AIR + WATERSPOUT + VISION ESCORT
    const disruptorCenter = ctx.math.centroid(disruptors) ?? goal;
    const spoutClaimed = new Set<number>();

    for (const u of phoenixes) {
      if (!u.stunned && (u.cooldowns['spout'] ?? 0) <= 0) {
        let spoutTarget: any = null;
        let spoutScore = 0;
        for (const e of ctx.enemies) {
          if (e.isBuilding || e.worker || spoutClaimed.has(e.id)) continue;
          const d = dist(u, e);
          if (d > 6.5) continue;
          const ud = ctx.data.unit(e.type, e.race);
          let sc = ud ? ud.minerals + ud.gas : 100;
          if (pearls.some((b) => d2(b, e) < 36)) sc += 200;
          if (e.air) sc += 80;
          if (sc > spoutScore) {
            spoutScore = sc;
            spoutTarget = e;
          }
        }
        if (spoutTarget) {
          u.cast('spout', spoutTarget.id);
          spoutClaimed.add(spoutTarget.id);
          continue;
        }
      }

      if (enemyAirUnits.length > 0) {
        let bestAir: any = null;
        let bestAirScore = 1e9;
        for (const e of enemyAirUnits) {
          const d = dist(u, e);
          if (d > 22) continue;
          const isLight = e.attributes.includes('light');
          const sc = (e.hp + e.shields) + d * 8 - (isLight ? 40 : 0);
          if (sc < bestAirScore) {
            bestAirScore = sc;
            bestAir = e;
          }
        }
        if (bestAir) {
          if (u.hp < u.maxHp * 0.45 && u.shields < 10 && dist(u, bestAir) < 5) {
            const away = {
              x: ctx.math.clamp(u.x + (u.x - bestAir.x) * 1.5, 1, ctx.map.width - 2),
              y: ctx.math.clamp(u.y + (u.y - bestAir.y) * 1.5, 1, ctx.map.height - 2),
            };
            u.move(away);
          } else if (u.order.targetId !== bestAir.id) {
            u.attack(bestAir);
          }
          continue;
        }
      }

      const escortPt: Pos = disruptors.length
        ? {
            x: ctx.math.clamp(disruptorCenter.x + (goal.x - disruptorCenter.x) * 0.15, 2, ctx.map.width - 2),
            y: ctx.math.clamp(disruptorCenter.y + (goal.y - disruptorCenter.y) * 0.15, 2, ctx.map.height - 2),
          }
        : goal;

      const aaThreat = ctx.enemies.find((e) => {
        if (e.air) return false;
        const d = e.isBuilding ? ctx.data.building(e.type, e.race) : ctx.data.unit(e.type, e.race);
        const hitsAir = d?.weapons?.some((w) => w.targets === 'air' || w.targets === 'both');
        return hitsAir && dist(u, e) < 8.5;
      });
      if (aaThreat) {
        const dd = dist(u, aaThreat) || 1;
        u.move({
          x: ctx.math.clamp(u.x + ((u.x - aaThreat.x) / dd) * 4, 2, ctx.map.width - 2),
          y: ctx.math.clamp(u.y + ((u.y - aaThreat.y) / dd) * 4, 2, ctx.map.height - 2),
        });
        continue;
      }

      if (dist(u, escortPt) > 4.5 && !heading(u, 'move', escortPt, 2.5)) {
        u.move(escortPt);
      }
    }

    // 4E. EARLY ARCHERS MICRO (defend & support, dodge friendly Abyss Pearls)
    for (const u of archers) {
      const dodge = dodgePearls(u);
      if (dodge) {
        u.move(dodge);
        continue;
      }
      if (raiders.length > 0) {
        const t = ctx.math.nearest(u, raiders);
        if (t && u.order.targetId !== t.id) u.attack(t);
        continue;
      }
      const target = disruptors.length ? disruptorCenter : goal;
      const to = walk(target);
      if (to && dist(u, to) > 5 && (u.idle || !heading(u, 'amove', to, 3))) {
        u.amove(to);
      }
    }
  },
});
