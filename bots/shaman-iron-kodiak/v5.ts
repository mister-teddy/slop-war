import { defineBot } from '@slopwar/api';

type Pos = { x: number; y: number };

export default defineBot({
  id: 'shaman-iron-kodiak',
  name: 'Shaman Iron Kodiak',
  desc: 'Bears-only: Shaman + Iron Kodiak at 1:1. Until Kodiaks unlock, Shamans hold home with Purge, Lightning Shield and Chain Lightning.',
  race: 'bears',
  avatar: 'kodiak',
  onStep(ctx) {
    const mem = ctx.memory as Record<string, any>;
    const me = ctx.me;
    const { dist } = ctx.math;
    const d2 = (a: Pos, b: Pos) => {
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      return dx * dx + dy * dy;
    };

    const KODIAK = 'iron-kodiak';
    const PRE_KODIAK_SHAMAN_CAP = 10;

    const workers = ctx.units.filter((u) => u.worker && !u.inside);
    const allWorkers = ctx.units.filter((u) => u.worker);
    const halls = ctx.buildings.filter((b) => b.type === 'lodge' || b.type === 'fortress');
    const readyHalls = halls.filter((b) => b.built);
    const main = readyHalls[0] ?? halls[0] ?? me.startPos;
    const enemyStart = ctx.map.enemyStarts[0] ?? { x: ctx.map.width / 2, y: ctx.map.height / 2 };

    let minerals = me.minerals;
    let gas = me.gas;
    let supplyUsed = me.supplyUsed;

    const badTiles: Record<string, number> = (mem.badTiles ??= {});
    const expandTries: Record<string, number> = (mem.expandTries ??= {});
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
      for (const k in badTiles) {
        if (ctx.tick - badTiles[k] > 1200) delete badTiles[k];
      }
    }

    // Track spotted enemy buildings
    const seenBld: Record<string, { x: number; y: number; hall: boolean }> = (mem.seenBld ??= {});
    let visibleEnemyAir = 0;
    for (const e of ctx.enemies) {
      if (e.isBuilding) {
        const bd = ctx.data.building(e.type, e.race);
        seenBld[String(e.id)] = { x: e.x, y: e.y, hall: bd?.role === 'townhall' };
      } else if (e.air && !e.worker) {
        const ud = ctx.data.unit(e.type, e.race);
        visibleEnemyAir += ud?.supply ?? 2;
      }
    }
    for (const ev of ctx.events) {
      if (ev.kind === 'enemyKilled') delete seenBld[String(ev.id)];
    }
    for (const k in seenBld) {
      const s = seenBld[k];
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
      u.order.kind === kind && u.order.x !== undefined && u.order.y !== undefined && dist({ x: u.order.x, y: u.order.y }, p) < slack;

    const bCount = (type: string) =>
      ctx.buildings.filter((b) => b.type === type).length +
      workers.filter((w) => w.order.kind === 'build' && w.order.buildType === type).length;

    const bBuilt = (type: string) => ctx.buildings.filter((b) => b.type === type && b.built).length;

    const techHas = (k: string) => (me.tech[k] ?? 0) > 0;
    const techMet = (reqs: string[]) => reqs.every((r) => techHas(r));

    const unitTotal = (type: string) =>
      ctx.units.filter((u) => u.type === type).length +
      ctx.buildings.reduce((n, b) => n + b.queue.filter((q) => q.kind === 'unit' && q.id === type).length, 0);

    // --- Resource Gathering ---
    const patchToHall = new Map<number, number>();
    const hallPatches = new Map<number, number[]>();
    for (const h of readyHalls) {
      const f = ctx.resources.filter((r) => r.kind === 'mineral' && r.amount > 0 && dist(h, r) < 10 && !patchToHall.has(r.id));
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

    // Gas-heavy army, but minerals still pay for every building: pull workers off gas as it banks up.
    const gasPerRef = gas > 500 ? 0 : gas > 300 ? 1 : gas > 150 ? 2 : 3;
    for (const r of refineries) {
      const onGas =
        workers.filter((w) => w.order.kind === 'gather' && w.order.targetId === r.id).length +
        allWorkers.filter((w) => w.inside === r.id).length;
      if (onGas > gasPerRef) {
        const excess = workers.filter((w) => w.order.kind === 'gather' && w.order.targetId === r.id && !w.carrying).slice(0, onGas - gasPerRef);
        for (const w of excess) assignMine(w);
      } else if (onGas < gasPerRef) {
        const free = workers.filter(
          (w) =>
            w.id !== mem.expandWorker &&
            w.order.kind !== 'build' &&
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

    // --- Building Placement Helpers ---
    const pickBuilder = (near: Pos) => {
      const cands = workers.filter(
        (w) =>
          w.id !== mem.expandWorker &&
          w.order.kind !== 'build' &&
          (w.idle || (w.order.kind === 'gather' && !refIds.has(w.order.targetId ?? -1)))
      );
      if (!cands.length) return workers.find((w) => w.id !== mem.expandWorker && w.order.kind !== 'build');
      return cands.sort((a, b) => dist(a, near) + (a.carrying ? 3 : 0) - (dist(b, near) + (b.carrying ? 3 : 0)))[0];
    };

    const awayFromResources = (h: Pos) => {
      const res = ctx.resources.filter((r) => r.kind !== 'refinery' && d2(r, h) < 100);
      const c = ctx.math.centroid(res);
      if (!c) return { x: 0, y: 1 };
      const d = dist(h, c) || 1;
      return { x: (h.x - c.x) / d, y: (h.y - c.y) / d };
    };

    const aw = awayFromResources(main);
    const mainYard = { x: main.x + aw.x * 6, y: main.y + aw.y * 6 };

    const freeGeyser = () =>
      ctx.resources.find(
        (r) =>
          r.kind === 'geyser' &&
          !r.hasRefinery &&
          r.amount > 0 &&
          ctx.map.explored(r.tx, r.ty) &&
          ctx.map.canPlace('sap-tap', r.tx, r.ty) &&
          readyHalls.some((h) => d2(r, h) <= 169) &&
          !workers.some((w) => w.order.kind === 'build' && w.order.x === r.tx && w.order.y === r.ty)
      );

    let placements = 0;
    const build = (type: string, near?: Pos) => {
      if (placements >= 2) return false;
      const bd = ctx.data.building(type);
      if (!bd || minerals < bd.minerals || gas < bd.gas || !techMet(bd.requires)) return false;
      let spot: Pos | null = null;
      if (bd.refinery) {
        const g = freeGeyser();
        if (g) spot = { x: g.tx, y: g.ty };
      } else {
        const anchor = near ?? mainYard;
        spot = ctx.map.findPlacement(type, anchor, 14) ?? ctx.map.findPlacement(type, main, 16) ?? null;
        if (spot && badTiles[`${spot.x},${spot.y}`] !== undefined) {
          spot = ctx.map.findPlacement(type, { x: main.x + aw.y * 7, y: main.y - aw.x * 7 }, 16) ?? null;
        }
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

    const raiders = ctx.enemies.filter(
      (e) => !e.isBuilding && ctx.buildings.some((b) => d2(b, e) < 289) && (!e.worker || dist(e, main) < 14)
    );

    const kodiakTotalInit = unitTotal(KODIAK);

    // --- Expansion Logic ---
    const wantHalls =
      (ctx.time >= 480 || supplyUsed >= 120) && kodiakTotalInit >= 4
        ? 4
        : (ctx.time >= 330 || supplyUsed >= 70) && bCount('observatory') >= 1
          ? 3
          : bCount('armory') >= 1 || ctx.time >= 160
            ? 2
            : 1;
    const activeHalls = halls.filter(
      (h) => !h.built || ctx.resources.filter((r) => r.kind === 'mineral' && r.amount > 0 && d2(r, h) <= 100).length >= 4
    ).length;
    const buildingHall = workers.some((w) => w.order.kind === 'build' && w.order.buildType === 'lodge');

    let expandReadyToPlace = false;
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
      expandReadyToPlace = true;
      if (minerals < 400) return false;
      if (!ctx.map.canPlace('lodge', pick.b.tx, pick.b.ty)) {
        expandTries[String(pick.i)] = (expandTries[String(pick.i)] ?? 0) + 10;
        mem.expandWorker = 0;
        return false;
      }
      w.build('lodge', { x: pick.b.tx, y: pick.b.ty });
      minerals -= 400;
      mem.expandWorker = 0;
      expandReadyToPlace = false;
      return true;
    };

    const needExpand = activeHalls < wantHalls && halls.length < 5 && !buildingHall;
    if (needExpand) tryExpand();

    const expandReserve =
      needExpand && expandReadyToPlace && raiders.length === 0 && minerals < 400 ? 400 : 0;

    // --- Supply (Honey Cellar) ---
    const pendingCellars =
      ctx.buildings.filter((b) => b.type === 'cellar' && !b.built).length +
      workers.filter((w) => w.order.kind === 'build' && w.order.buildType === 'cellar').length;
    const supplyBuffer = supplyUsed < 30 ? 4 : 6 + bCount('den') * 2 + bBuilt('foundry') * 6;
    const pendingSupply = pendingCellars * (ctx.data.building('cellar')?.providesSupply ?? 8);
    if (
      (bCount('cellar') === 0 && supplyUsed >= 12) ||
      (me.supplyMax < 200 && me.supplyMax + pendingSupply - supplyUsed <= supplyBuffer && pendingCellars < (bBuilt('foundry') >= 2 ? 3 : 2))
    ) {
      build('cellar');
    }

    const cellarReserve = bCount('cellar') === 0 && supplyUsed >= 12 && minerals < 100 ? 100 : 0;

    // Train Hardhats
    let totalPatches = 0;
    for (const h of readyHalls) totalPatches += hallPatches.get(h.id)?.length ?? 0;
    const buildingHalls = halls.filter((h) => !h.built).length + (buildingHall ? 1 : 0);
    const wantWorkers = Math.min(62, totalPatches * 2 + refineries.length * 3 + buildingHalls * 6 + 2);
    const queuedWorkers = halls.reduce((n, h) => n + h.queue.filter((q) => q.id === 'hardhat').length, 0);
    let currentWorkers = allWorkers.length + queuedWorkers;
    const workerReserve = Math.max(cellarReserve, currentWorkers < 18 ? 0 : expandReserve);
    for (const h of readyHalls) {
      if (currentWorkers >= wantWorkers) break;
      if (h.queue.length >= 1) continue;
      if (minerals - workerReserve < 50 || supplyUsed >= me.supplyMax) break;
      h.train('hardhat');
      minerals -= 50;
      supplyUsed += 1;
      currentWorkers++;
    }

    // --- Tech Plan: Den -> Armory (Shamans) -> Observatory + Foundry (Iron Kodiak) ---
    const wantSapTaps = Math.min(6, Math.max(1, readyHalls.length * 2));
    const wantDens = readyHalls.length >= 3 ? 3 : 2;
    const wantFoundries = readyHalls.length >= 3 ? 4 : readyHalls.length >= 2 ? 2 : 1;

    if (bCount('den') < 1 && bBuilt('cellar') >= 1) build('den');
    if (bCount('sap-tap') < 1 && bCount('den') >= 1 && freeGeyser()) build('sap-tap');
    if (bCount('armory') < 1 && bBuilt('den') >= 1 && expandReserve === 0) build('armory');
    if (bCount('sap-tap') < wantSapTaps && bCount('armory') >= 1 && freeGeyser() && expandReserve === 0) build('sap-tap');
    if (bCount('observatory') < 1 && bBuilt('armory') >= 1) build('observatory');
    if (bCount('foundry') < 1 && bCount('observatory') >= 1) build('foundry');
    if (bCount('den') < wantDens && bBuilt('armory') >= 1 && expandReserve === 0) build('den');
    if (bBuilt('observatory') >= 1 && bCount('foundry') < wantFoundries && expandReserve === 0) build('foundry');
    if (minerals - expandReserve > 600 && bBuilt('observatory') >= 1 && bCount('foundry') < 6) build('foundry');

    // Hive Towers for detection + base defence (extra help while Shamans hold alone)
    const enemyAirThreat = Math.max(visibleEnemyAir, mem.enemyAirPeak ?? 0);
    const wantTowersPerHall = enemyAirThreat >= 6 ? 2 : supplyUsed >= 44 ? 1 : 0;
    if (bBuilt('den') >= 1 && wantTowersPerHall > 0 && expandReserve === 0) {
      for (const h of readyHalls) {
        const nearbyTowers =
          ctx.buildings.filter((b) => b.type === 'hive-tower' && dist(b, h) < 10).length +
          workers.filter((w) => w.order.buildType === 'hive-tower' && w.order.x !== undefined && dist({ x: w.order.x, y: w.order.y ?? 0 }, h) < 10).length;
        if (nearbyTowers < wantTowersPerHall) {
          const d = dist(h, enemyStart) || 1;
          if (build('hive-tower', { x: h.x + ((enemyStart.x - h.x) / d) * 4, y: h.y + ((enemyStart.y - h.y) / d) * 4 })) break;
        }
      }
    }

    // --- Army Production: Shaman : Iron Kodiak = 1 : 1 ---
    const kodiakData = ctx.data.unit(KODIAK);
    const shamanData = ctx.data.unit('shaman');
    const canKodiak = bBuilt('foundry') >= 1 && bBuilt('observatory') >= 1 && !!kodiakData;
    const canShaman = bBuilt('armory') >= 1 && !!shamanData;

    let kodiakTotal = unitTotal(KODIAK);
    let shamanTotal = unitTotal('shaman');
    // Before Kodiaks unlock, Shamans defend alone (up to a cap). After, keep the count 1:1.
    const kodiakPhase = canKodiak || kodiakTotal > 0;

    const affordable = (d: any) =>
      minerals - expandReserve >= d.minerals && gas >= d.gas && supplyUsed + d.supply <= me.supplyMax;

    // Kodiaks first: they are the slow, expensive half of the pair.
    if (canKodiak && kodiakData) {
      for (const b of ctx.buildings) {
        if (b.type !== 'foundry' || !b.built || b.queue.length >= 1) continue;
        if (kodiakTotal >= shamanTotal + 1) break;
        if (!affordable(kodiakData)) break;
        b.train(KODIAK);
        minerals -= kodiakData.minerals;
        gas -= kodiakData.gas;
        supplyUsed += kodiakData.supply;
        kodiakTotal++;
      }
    }
    // Keep gas for the next Kodiak if one is due and a Foundry is free.
    const kodiakDue =
      canKodiak &&
      kodiakTotal < shamanTotal + 1 &&
      ctx.buildings.some((b) => b.type === 'foundry' && b.built && b.queue.length === 0);
    const gasHold = kodiakDue && kodiakData ? kodiakData.gas : 0;

    if (canShaman && shamanData) {
      const shamanLimit = kodiakPhase ? kodiakTotal + 1 : PRE_KODIAK_SHAMAN_CAP;
      for (const b of ctx.buildings) {
        if (b.type !== 'den' || !b.built || b.queue.length >= 1) continue;
        if (shamanTotal >= shamanLimit) break;
        if (!affordable(shamanData) || gas - gasHold < shamanData.gas) break;
        b.train('shaman');
        minerals -= shamanData.minerals;
        gas -= shamanData.gas;
        supplyUsed += shamanData.supply;
        shamanTotal++;
      }
    }

    // Periodic diagnostic snapshot
    if (ctx.tick % 900 === 0) {
      const kLive = ctx.units.filter((u) => u.type === KODIAK).length;
      const sLive = ctx.units.filter((u) => u.type === 'shaman').length;
      console.log(
        `[${Math.floor(ctx.time)}s] min=${me.minerals} gas=${me.gas} sup=${me.supplyUsed}/${me.supplyMax} w=${allWorkers.length} h=${halls.length} den=${bCount('den')} fdy=${bCount('foundry')} obs=${bBuilt('observatory')} K=${kLive}(${kodiakTotal}) S=${sLive}(${shamanTotal}) state=${mem.state ?? 'gather'} shield=${mem.casts?.shield ?? 0} shieldK=${mem.casts?.shieldOnKodiak ?? 0} purge=${mem.casts?.purge ?? 0}`
      );
    }

    // --- Army Micro ---
    const kodiaks = ctx.units.filter((u) => u.type === KODIAK);
    const shamans = ctx.units.filter((u) => u.type === 'shaman');
    const army = [...kodiaks, ...shamans];
    if (!army.length) return;

    const frontHall = readyHalls.slice().sort((a, b) => dist(a, enemyStart) - dist(b, enemyStart))[0] ?? main;
    const toFoeD = dist(frontHall, enemyStart) || 1;
    // Shamans alone hold close to the hall; with Kodiaks the rally moves forward.
    const rallyOut = kodiaks.length ? 6 : 3.5;
    const rally =
      walk({
        x: frontHall.x + ((enemyStart.x - frontHall.x) / toFoeD) * rallyOut,
        y: frontHall.y + ((enemyStart.y - frontHall.y) / toFoeD) * rallyOut,
      }) ?? frontHall;

    const armyCenter = ctx.math.centroid(army) ?? rally;
    let goal: Pos = rally;

    const enemyCombat = ctx.enemies.filter((e) => !e.isBuilding && !e.worker);
    const localEnemyVal = enemyCombat
      .filter((e) => dist(armyCenter, e) < 15)
      .reduce((s, e) => {
        const ud = ctx.data.unit(e.type, e.race);
        return s + (ud ? ud.minerals + ud.gas * 1.3 : 100);
      }, 0);
    const unitVal = (d: any, fallback: number) => (d ? d.minerals + d.gas * 1.3 : fallback);
    const ourVal =
      kodiaks.reduce((s, u) => s + unitVal(kodiakData, 600) * (u.hp / u.maxHp), 0) +
      shamans.reduce((s, u) => s + unitVal(shamanData, 180) * (u.hp / u.maxHp), 0);

    if (raiders.length > 0) {
      mem.state = 'defend';
      goal = ctx.math.centroid(raiders) ?? rally;
    } else {
      if (mem.state === 'defend') mem.state = 'gather';
      // No attacks until Iron Kodiaks are on the field.
      const wantAttack =
        kodiaks.length > 0 && ((kodiaks.length >= 6 && shamans.length >= 4) || supplyUsed >= 160);
      const shouldRetreat =
        mem.state === 'attack' &&
        (kodiaks.length === 0 || (localEnemyVal > ourVal * 1.45 && supplyUsed < 160) || (kodiaks.length <= 2 && supplyUsed < 140));
      if (shouldRetreat) {
        mem.state = 'gather';
        mem.target = null;
      } else if (mem.state !== 'attack' && wantAttack) {
        mem.state = 'attack';
      }

      if (mem.state === 'attack') {
        const cur: Pos | null = mem.target ?? null;
        const arrived = cur && dist(armyCenter, cur) < 7;
        const left = arrived ? ctx.enemies.filter((e) => dist(e, cur) < 11) : [];
        const cleared = arrived && !left.length;
        const next = left.length ? ctx.math.nearest(armyCenter, left) : undefined;
        if (next) mem.target = { x: next.x, y: next.y };

        if (!cur || cleared) {
          const blds = Object.values(seenBld);
          let pick: Pos | null = null;
          if (blds.length) {
            blds.sort((a, b) => dist(armyCenter, a) - (a.hall ? 6 : 0) - (dist(armyCenter, b) - (b.hall ? 6 : 0)));
            pick = { x: blds[0].x, y: blds[0].y };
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

    const stepAway = (from: Pos, threat: Pos, len: number): Pos | null => {
      const d = dist(from, threat) || 1;
      let ax = (from.x - threat.x) / d;
      let ay = (from.y - threat.y) / d;
      const hd = dist(from, rally) || 1;
      ax += ((rally.x - from.x) / hd) * 0.55;
      ay += ((rally.y - from.y) / hd) * 0.55;
      const base = Math.atan2(ay, ax);
      for (const turn of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
        const x = from.x + Math.cos(base + turn) * len;
        const y = from.y + Math.sin(base + turn) * len;
        if (x < 1 || y < 1 || x > ctx.map.width - 2 || y > ctx.map.height - 2) continue;
        if (ctx.map.walkable(Math.floor(x), Math.floor(y))) return { x, y };
      }
      return null;
    };

    const enemyGround = ctx.enemies.filter((e) => !e.air);
    const enemyGroundCombat = enemyCombat.filter((e) => !e.air);

    // Track Lightning Shield & Purge timers so we never waste energy double-casting
    const shieldedUntil: Record<string, number> = (mem.shieldedUntil ??= {});
    const purgedUntil: Record<string, number> = (mem.purgedUntil ??= {});
    if (ctx.tick % 300 === 0) {
      for (const k in shieldedUntil) if (shieldedUntil[k] < ctx.time) delete shieldedUntil[k];
      for (const k in purgedUntil) if (purgedUntil[k] < ctx.time) delete purgedUntil[k];
    }

    const together = army.filter((u) => dist(u, armyCenter) < 13).length >= army.length * 0.7;

    // --- Iron Kodiak Micro (Frontline + Quake Stomp) ---
    let lastQuakeTime = mem.lastQuakeTime ?? -100;
    const kodiakMarch: any[] = [];
    for (const u of kodiaks) {
      const quakeCd = u.cooldowns['quake'] ?? 0;
      if (quakeCd <= 0 && !u.stunned && ctx.time - lastQuakeTime >= 1.5) {
        const closeFoes = enemyGroundCombat.filter((e) => dist(u, e) <= 2.5 + (e.radius ?? 0));
        if (closeFoes.length >= 2 || (closeFoes.length >= 1 && enemyCombat.length <= 2)) {
          u.cast('quake');
          lastQuakeTime = ctx.time;
          mem.lastQuakeTime = ctx.time;
          continue;
        }
      }

      // Walk home only when nothing is in reach: a plain move ignores enemies hitting us.
      if (
        mem.state === 'gather' &&
        raiders.length === 0 &&
        dist(u, rally) > 10 &&
        !enemyGround.some((e) => !e.isBuilding && dist(u, e) < 8)
      ) {
        if (!heading(u, 'move', rally, 3)) u.move(rally);
        continue;
      }

      const localFoes = enemyGroundCombat.filter((e) => dist(u, e) < 12);
      if (localFoes.length) {
        localFoes.sort((a, b) => {
          const sa = (a.type === 'crawler' ? -6 : a.type === 'timberjack' ? -2 : 0) + dist(u, a);
          const sb = (b.type === 'crawler' ? -6 : b.type === 'timberjack' ? -2 : 0) + dist(u, b);
          return sa - sb;
        });
        const nearFoe = localFoes[0];
        if (u.order.targetId !== nearFoe.id) u.attack(nearFoe);
        continue;
      }

      const nearGround = ctx.math.nearest(
        u,
        enemyGround.filter((e) => dist(u, e) < 10)
      );
      if (nearGround) {
        if (u.order.targetId !== nearGround.id) u.attack(nearGround);
        continue;
      }

      const lead =
        walk({
          x: goal.x + (mem.state === 'attack' ? 0 : ((enemyStart.x - frontHall.x) / toFoeD) * 1.5),
          y: goal.y + (mem.state === 'attack' ? 0 : ((enemyStart.y - frontHall.y) / toFoeD) * 1.5),
        }) ?? goal;

      if (dist(u, armyCenter) > 12 && mem.state === 'attack') {
        const to = walk(armyCenter);
        if (to && !heading(u, 'amove', to, 4)) u.amove(to);
        continue;
      }

      if (dist(u, lead) > 3.5 && (u.idle || (u.order.kind === 'amove' && ctx.tick % 40 === 0) || !heading(u, 'amove', lead, 3))) {
        kodiakMarch.push(u);
      }
    }
    if (kodiakMarch.length) {
      const lead = walk(goal) ?? goal;
      ctx.act.amove(kodiakMarch, lead);
    }

    // --- Shaman Micro (Lightning Shield + Purge + Chain Lightning + Kiting) ---
    const frontCenter = kodiaks.length ? (ctx.math.centroid(kodiaks) ?? armyCenter) : armyCenter;
    const shamanMarch: any[] = [];

    const enemyPriority = (e: any) => {
      if (!e.isBuilding && !e.worker && e.air) return 0;
      if (!e.isBuilding && !e.worker) return 1;
      if (e.worker) return 2;
      return 3;
    };

    const nearestFoeDist = (p: Pos) => {
      let best = 1e9;
      for (const e of enemyCombat) {
        const d = dist(p, e);
        if (d < best) best = d;
      }
      return best;
    };

    const casts: Record<string, number> = (mem.casts ??= { shield: 0, shieldOnKodiak: 0, purge: 0 });

    const shieldClaimed = new Set<string>();
    for (const u of shamans) {
      // Lightning Shield on Iron Kodiak: pick the fighting Kodiak with an enemy closest to it.
      // If it is out of cast range (7), walk toward it first. One Shaman per Kodiak each step.
      if (!u.stunned && u.energy >= 100 && kodiaks.length) {
        let pick: any = null;
        let pickFoeD = 1e9;
        for (const k of kodiaks) {
          const key = String(k.id);
          if ((shieldedUntil[key] ?? 0) > ctx.time || shieldClaimed.has(key)) continue;
          if (dist(u, k) > 16) continue;
          const foeD = nearestFoeDist(k);
          if (foeD > 6 + (k.radius ?? 0)) continue;
          if (foeD < pickFoeD) {
            pickFoeD = foeD;
            pick = k;
          }
        }
        if (pick) {
          shieldClaimed.add(String(pick.id));
          const d = dist(u, pick);
          if (d <= 7) {
            u.cast('lightningShield', pick.id);
            shieldedUntil[String(pick.id)] = ctx.time + 20;
            casts.shield++;
            casts.shieldOnKodiak++;
          } else {
            const to = walk({ x: pick.x + ((u.x - pick.x) / d) * 5, y: pick.y + ((u.y - pick.y) / d) * 5 }) ?? pick;
            if (!heading(u, 'move', to, 1.5)) u.move(to);
          }
          continue;
        }
      }

      // Before any Kodiak exists, wrap the Shaman that is in melee instead.
      if (!u.stunned && u.energy >= 100 && !kodiaks.length && enemyCombat.some((e) => dist(u, e) < 10)) {
        const shieldPool = shamans;
        let shieldTarget: any = null;
        let shieldScore = -1e9;
        for (const ally of shieldPool) {
          if ((shieldedUntil[String(ally.id)] ?? 0) > ctx.time) continue;
          const d = dist(u, ally);
          if (d > 7) continue;
          const foeD = nearestFoeDist(ally);
          if (foeD > 3 + (ally.radius ?? 0)) continue;
          const sc = -foeD * 25 - d * 2 + (ally.hp / ally.maxHp) * 20;
          if (sc > shieldScore) {
            shieldScore = sc;
            shieldTarget = ally;
          }
        }
        if (shieldTarget) {
          u.cast('lightningShield', shieldTarget.id);
          shieldedUntil[String(shieldTarget.id)] = ctx.time + 20;
          casts.shield++;
          if (shieldTarget.type === KODIAK) casts.shieldOnKodiak++;
          continue;
        }
      }

      // Purge: strip buffs / slow the most valuable nearby enemy.
      // Once Kodiaks exist, only spend energy above the 100 kept for Lightning Shield.
      if (!u.stunned && u.energy >= (kodiaks.length ? 175 : 75)) {
        let purgeTarget: any = null;
        let purgeScore = 0;
        for (const e of ctx.enemies) {
          if (e.isBuilding || e.worker) continue;
          if ((purgedUntil[String(e.id)] ?? 0) > ctx.time) continue;
          const d = dist(u, e);
          if (d > 7) continue;
          const ud = ctx.data.unit(e.type, e.race);
          let sc = ud ? ud.minerals + ud.gas * 1.5 : 80;
          if (e.shields > 15) sc += 140;
          if (e.energy > 25) sc += 100;
          if (e.air) sc += 40;
          if (sc > purgeScore) {
            purgeScore = sc;
            purgeTarget = e;
          }
        }
        if (purgeTarget && (purgeScore >= 140 || enemyCombat.length >= 2)) {
          u.cast('purge', purgeTarget.id);
          purgedUntil[String(purgeTarget.id)] = ctx.time + 3;
          casts.purge++;
          continue;
        }
      }

      // Walk home only when nothing is in reach: a plain move ignores enemies hitting us.
      if (
        mem.state === 'gather' &&
        raiders.length === 0 &&
        dist(u, rally) > 10 &&
        !ctx.enemies.some((e) => !e.isBuilding && dist(u, e) < 8)
      ) {
        if (!heading(u, 'move', rally, 3)) u.move(rally);
        continue;
      }

      // Kite melee: Shamans are fragile, especially with no Kodiak in front.
      const closeThreat = ctx.math.nearest(
        u,
        enemyCombat.filter((e) => !e.air && dist(u, e) < 3.8)
      );
      if (closeThreat && (u.weaponCooldown > 0.25 || u.hp < u.maxHp * 0.55)) {
        const away = stepAway(u, closeThreat, 3.2);
        if (away && !heading(u, 'move', away, 1.2)) {
          u.move(away);
          continue;
        }
      }

      let target: any = null;
      let best = 1e9;
      for (const e of ctx.enemies) {
        const d = dist(u, e);
        if (d > 5 + e.radius) continue;
        const s = enemyPriority(e) * 1e4 + (e.hp + e.shields) + d * 2;
        if (s < best) {
          best = s;
          target = e;
        }
      }
      if (target) {
        if (u.order.targetId !== target.id) u.attack(target);
        continue;
      }

      const desiredSpot =
        mem.state === 'attack'
          ? together
            ? goal
            : frontCenter
          : mem.state === 'defend'
            ? goal
            : walk({
                x: frontCenter.x - ((enemyStart.x - frontHall.x) / toFoeD) * 2.5,
                y: frontCenter.y - ((enemyStart.y - frontHall.y) / toFoeD) * 2.5,
              }) ?? rally;

      if (dist(u, desiredSpot) > 4 && (u.idle || (u.order.kind === 'amove' && ctx.tick % 40 === 0) || !heading(u, 'amove', desiredSpot, 3))) {
        shamanMarch.push(u);
      }
    }

    if (shamanMarch.length) {
      const dest =
        walk(mem.state === 'attack' ? (together ? goal : frontCenter) : mem.state === 'defend' ? goal : rally) ?? rally;
      ctx.act.amove(shamanMarch, dest);
    }
  },
});
