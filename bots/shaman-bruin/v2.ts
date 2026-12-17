import { defineBot } from '@slopwar/api';

type Pos = { x: number; y: number };

export default defineBot({
  id: 'shaman-bruin',
  name: 'Shaman Bruin',
  desc: 'Bears-only: mass Bruin frontline with <1/5 Shaman ratio for Frenzy, Purge, and Chain Lightning.',
  race: 'bears',
  avatar: 'shaman',
  onStep(ctx) {
    const mem = ctx.memory as Record<string, any>;
    const me = ctx.me;
    const { dist } = ctx.math;
    const d2 = (a: Pos, b: Pos) => {
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      return dx * dx + dy * dy;
    };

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

    // With <1/5 Shaman ratio, Bruins cost 0 gas: keep gas lean so workers mine minerals!
    const gasPerRef = gas > 400 ? 0 : gas > 200 ? 1 : bCount('armory') === 0 ? 2 : 3;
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

    const bruinTotalInit = unitTotal('bruin');

    // --- Expansion Logic (Build army & Dens FIRST, then expand!) ---
    const wantHalls =
      (ctx.time >= 420 || supplyUsed >= 115) && bCount('den') >= 4
        ? 4
        : (ctx.time >= 280 || supplyUsed >= 64) && bCount('den') >= 3 && bruinTotalInit >= 8
          ? 3
          : bCount('den') >= 2 && bCount('workshop') >= 1 && bruinTotalInit >= 4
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
    const denCount = bCount('den');
    const supplyBuffer = supplyUsed < 30 ? 4 : 6 + denCount * 2;
    const pendingSupply = pendingCellars * (ctx.data.building('cellar')?.providesSupply ?? 8);
    if (
      (bCount('cellar') === 0 && supplyUsed >= 12) ||
      (me.supplyMax < 200 && me.supplyMax + pendingSupply - supplyUsed <= supplyBuffer && pendingCellars < 2)
    ) {
      build('cellar');
    }

    const cellarReserve = bCount('cellar') === 0 && supplyUsed >= 12 && minerals < 100 ? 100 : 0;

    // Train Hardhats
    let totalPatches = 0;
    for (const h of readyHalls) totalPatches += hallPatches.get(h.id)?.length ?? 0;
    const buildingHalls = halls.filter((h) => !h.built).length + (buildingHall ? 1 : 0);
    const wantWorkers = Math.min(60, totalPatches * 2 + refineries.length * 2 + buildingHalls * 6 + 2);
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

    // --- Tech & Economy Plan for Mass Bruin + <1/5 Shaman ---
    const wantSapTaps = gas < 350 ? (readyHalls.length >= 2 ? 2 : 1) : 1;
    const wantDens = readyHalls.length >= 3 ? 6 : readyHalls.length >= 2 ? 4 : 2;

    if (bCount('workshop') < 1 && bCount('cellar') >= 1) build('workshop');
    if (bCount('den') < 1 && bBuilt('cellar') >= 1) build('den');
    if (bCount('den') < 2 && bBuilt('cellar') >= 1 && bCount('workshop') >= 1 && expandReserve === 0) build('den');
    if (bCount('sap-tap') < 1 && bBuilt('den') >= 1 && freeGeyser() && expandReserve === 0) build('sap-tap');
    if (bCount('armory') < 1 && bBuilt('den') >= 1 && expandReserve === 0) build('armory');
    if (bCount('sap-tap') < wantSapTaps && freeGeyser() && expandReserve === 0) build('sap-tap');
    if (bCount('den') < wantDens && bBuilt('cellar') >= 1 && expandReserve === 0) build('den');
    if (minerals - expandReserve > 500 && bCount('den') < 8 && bBuilt('cellar') >= 1) build('den');

    // Hive Towers for detection + anti-air defense at bases
    const enemyAirThreat = Math.max(visibleEnemyAir, mem.enemyAirPeak ?? 0);
    const wantTowersPerHall = enemyAirThreat >= 6 ? 2 : supplyUsed >= 44 ? 1 : 0;
    if (bBuilt('workshop') >= 1 && wantTowersPerHall > 0 && expandReserve === 0) {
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

    // --- Army Production: ONLY Bruin + Shaman, strictly Shaman/Bruin < 1/5 ---
    const bruinData = ctx.data.unit('bruin');
    const shamanData = ctx.data.unit('shaman');
    const canBruin = bBuilt('workshop') >= 1 && !!bruinData;
    const canShaman = bBuilt('armory') >= 1 && !!shamanData;

    let bruinTotal = unitTotal('bruin');
    let shamanTotal = unitTotal('shaman');

    for (const b of ctx.buildings) {
      if (b.type !== 'den' || !b.built || b.queue.length >= 1) continue;

      // Enforce (shamanTotal + 1) / bruinTotal < 1/5 => (shamanTotal + 1) * 5 < bruinTotal
      const allowAnotherShaman = canShaman && !!shamanData && (shamanTotal + 1) * 5 < bruinTotal;

      if (
        allowAnotherShaman &&
        shamanData &&
        minerals - expandReserve >= shamanData.minerals &&
        gas >= shamanData.gas &&
        supplyUsed + shamanData.supply <= me.supplyMax
      ) {
        b.train('shaman');
        minerals -= shamanData.minerals;
        gas -= shamanData.gas;
        supplyUsed += shamanData.supply;
        shamanTotal++;
        continue;
      }

      if (
        canBruin &&
        bruinData &&
        minerals - expandReserve >= bruinData.minerals &&
        gas >= bruinData.gas &&
        supplyUsed + bruinData.supply <= me.supplyMax
      ) {
        b.train('bruin');
        minerals -= bruinData.minerals;
        gas -= bruinData.gas;
        supplyUsed += bruinData.supply;
        bruinTotal++;
      }
    }

    // Periodic diagnostic snapshot
    if (ctx.tick % 900 === 0) {
      const bLive = ctx.units.filter((u) => u.type === 'bruin').length;
      const sLive = ctx.units.filter((u) => u.type === 'shaman').length;
      console.log(
        `[${Math.floor(ctx.time)}s] min=${me.minerals} gas=${me.gas} sup=${me.supplyUsed}/${me.supplyMax} w=${allWorkers.length} h=${halls.length} d=${bCount('den')} B=${bLive}(${bruinTotal}) S=${sLive}(${shamanTotal}) state=${mem.state ?? 'gather'}`
      );
    }

    // --- Army Micro ---
    const bruins = ctx.units.filter((u) => u.type === 'bruin');
    const shamans = ctx.units.filter((u) => u.type === 'shaman');
    const army = [...bruins, ...shamans];
    if (!army.length) return;

    const frontHall = readyHalls.slice().sort((a, b) => dist(a, enemyStart) - dist(b, enemyStart))[0] ?? main;
    const toFoeD = dist(frontHall, enemyStart) || 1;
    const rally =
      walk({
        x: frontHall.x + ((enemyStart.x - frontHall.x) / toFoeD) * 6,
        y: frontHall.y + ((enemyStart.y - frontHall.y) / toFoeD) * 6,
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
    const ourVal =
      bruins.reduce((s, u) => s + (bruinData?.minerals ?? 100) * (u.hp / u.maxHp), 0) +
      shamans.reduce((s, u) => s + ((shamanData?.minerals ?? 50) + (shamanData?.gas ?? 100) * 1.3) * (u.hp / u.maxHp), 0);

    if (raiders.length > 0) {
      mem.state = 'defend';
      goal = ctx.math.centroid(raiders) ?? rally;
    } else {
      if (mem.state === 'defend') mem.state = 'gather';
      const wantAttack =
        (bruins.length >= 10 && ctx.time < 340) ||
        (bruins.length >= 22 && shamans.length >= 3) ||
        supplyUsed >= 165;
      const shouldRetreat =
        mem.state === 'attack' &&
        ((localEnemyVal > ourVal * 1.45 && supplyUsed < 160) || (bruins.length <= 4 && supplyUsed < 140));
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

    // Track Frenzy & Purge timers so we never waste energy double-casting
    const frenziedUntil: Record<string, number> = (mem.frenziedUntil ??= {});
    const purgedUntil: Record<string, number> = (mem.purgedUntil ??= {});
    if (ctx.tick % 300 === 0) {
      for (const k in frenziedUntil) if (frenziedUntil[k] < ctx.time) delete frenziedUntil[k];
      for (const k in purgedUntil) if (purgedUntil[k] < ctx.time) delete purgedUntil[k];
    }

    const together = army.filter((u) => dist(u, armyCenter) < 13).length >= army.length * 0.7;

    // --- Bruin Micro (Frontline + Roar) ---
    let lastRoarTime = mem.lastRoarTime ?? -100;
    const bruinMarch: any[] = [];
    for (const u of bruins) {
      const roarCd = u.cooldowns['roar'] ?? 0;
      if (roarCd <= 0 && !u.stunned && ctx.time - lastRoarTime >= 2.5) {
        const closeFoes = enemyCombat.filter((e) => dist(u, e) <= 3);
        if (closeFoes.length >= 2 || (closeFoes.length >= 1 && enemyCombat.length <= 2)) {
          u.cast('roar');
          lastRoarTime = ctx.time;
          mem.lastRoarTime = ctx.time;
          continue;
        }
      }

      if (mem.state === 'gather' && raiders.length === 0 && dist(u, rally) > 10) {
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
        bruinMarch.push(u);
      }
    }
    if (bruinMarch.length) {
      const lead = walk(goal) ?? goal;
      ctx.act.amove(bruinMarch, lead);
    }

    // --- Shaman Micro (Frenzy + Purge + Chain Lightning + Kiting) ---
    const bruinCenter = bruins.length ? (ctx.math.centroid(bruins) ?? armyCenter) : armyCenter;
    const shamanMarch: any[] = [];

    const enemyPriority = (e: any) => {
      if (!e.isBuilding && !e.worker && e.air) return 0;
      if (!e.isBuilding && !e.worker) return 1;
      if (e.worker) return 2;
      return 3;
    };

    for (const u of shamans) {
      if (!u.stunned && u.energy >= 75) {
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
          continue;
        }
      }

      const nearAction = enemyCombat.some((e) => dist(u, e) < 16) || mem.state === 'attack';
      if (!u.stunned && u.energy >= 45 && (nearAction || u.energy >= 60)) {
        let frenzyTarget: any = null;
        let frenzyScore = -1e9;
        for (const ally of army) {
          if ((frenziedUntil[String(ally.id)] ?? 0) > ctx.time) continue;
          const d = dist(u, ally);
          if (d > 7) continue;
          let sc = ally.type === 'bruin' ? 200 : 100;
          sc += (ally.hp / ally.maxHp) * 40;
          if (ally.id === u.id) sc -= 15;
          sc -= d * 2;
          if (sc > frenzyScore) {
            frenzyScore = sc;
            frenzyTarget = ally;
          }
        }
        if (frenzyTarget) {
          u.cast('frenzy', frenzyTarget.id);
          frenziedUntil[String(frenzyTarget.id)] = ctx.time + 20;
          continue;
        }
      }

      if (mem.state === 'gather' && raiders.length === 0 && dist(u, rally) > 10) {
        if (!heading(u, 'move', rally, 3)) u.move(rally);
        continue;
      }

      const closeThreat = ctx.math.nearest(
        u,
        enemyCombat.filter((e) => !e.air && dist(u, e) < 3.8)
      );
      if (closeThreat && bruins.length > 0 && (u.weaponCooldown > 0.25 || u.hp < u.maxHp * 0.55)) {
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
            : bruinCenter
          : walk({
              x: bruinCenter.x - ((enemyStart.x - frontHall.x) / toFoeD) * 2.5,
              y: bruinCenter.y - ((enemyStart.y - frontHall.y) / toFoeD) * 2.5,
            }) ?? rally;

      if (dist(u, desiredSpot) > 4 && (u.idle || (u.order.kind === 'amove' && ctx.tick % 40 === 0) || !heading(u, 'amove', desiredSpot, 3))) {
        shamanMarch.push(u);
      }
    }

    if (shamanMarch.length) {
      const dest = walk(mem.state === 'attack' ? (together ? goal : bruinCenter) : rally) ?? rally;
      ctx.act.amove(shamanMarch, dest);
    }
  },
});
