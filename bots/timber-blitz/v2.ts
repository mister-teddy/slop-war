// .tmp-sim/copper-moth/bots/timber-blitz/index.ts
import { defineBot } from "@slopwar/api";
var index_default = defineBot({
  id: "timber-blitz",
  name: "Timber Blitz",
  desc: "Rangers, Medics, Grizzlies and Kodiak siege",
  race: "bears",
  avatar: "kodiak",
  onStep(ctx) {
    const mem = ctx.memory;
    const me = ctx.me;
    const { dist } = ctx.math;
    const workers = ctx.units.filter((u) => u.type === "hardhat" && !u.inside);
    const army = ctx.units.filter((u) => !u.worker && !u.inside);
    const halls = ctx.buildings.filter((b) => b.type === "grand-lodge");
    const readyHalls = halls.filter((b) => b.built);
    const home = halls[0] ?? me.startPos;
    const foeStart = ctx.map.enemyStarts[0] ?? home;
    let minerals = me.minerals;
    let gas = me.gas;
    const sup = me.supplyUsed;
    const busyWorker = (u) => u.order.kind === "build" || u.order.kind === "construct" || u.order.kind === "repair";
    const has = (t) => ctx.buildings.filter((b) => b.type === t).length + workers.filter((w) => w.order.kind === "build" && w.order.buildType === t).length;
    const walk = (p) => {
      const x = ctx.math.clamp(p.x, 1, ctx.map.width - 2);
      const y = ctx.math.clamp(p.y, 1, ctx.map.height - 2);
      if (ctx.map.walkable(Math.floor(x), Math.floor(y))) return { x, y };
      for (let r = 1; r <= 4; r++) {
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
    const heading = (u, kind, p, slack) => u.order.kind === kind && u.order.x !== void 0 && u.order.y !== void 0 && dist({ x: u.order.x, y: u.order.y }, p) < slack;
    const seen = mem.seen ?? (mem.seen = {});
    for (const e of ctx.enemies) {
      if (e.air && !e.worker) mem.sawAir = true;
      if (e.cloaked) mem.sawCloak = true;
      if (!e.isBuilding) continue;
      const d = ctx.data.building(e.type, e.race);
      seen[String(e.id)] = { x: e.x, y: e.y, hall: d?.role === "townhall", guns: (d?.weapons.length ?? 0) > 0 };
    }
    for (const ev of ctx.events) if (ev.kind === "enemyKilled" && ev.isBuilding) delete seen[String(ev.id)];
    for (const k in seen) {
      const s = seen[k];
      if (ctx.map.visible(Math.floor(s.x), Math.floor(s.y)) && !ctx.enemies.some((e) => String(e.id) === k)) delete seen[k];
    }
    const patches = /* @__PURE__ */ new Map();
    const fieldOf = /* @__PURE__ */ new Map();
    for (const h of readyHalls) {
      const f = ctx.resources.filter((r) => r.kind === "mineral" && r.amount > 0 && dist(h, r) < 9 && !patches.has(r.id));
      for (const r of f) patches.set(r.id, h.id);
      fieldOf.set(h.id, f.map((r) => r.id));
    }
    const onPatch = /* @__PURE__ */ new Map();
    const onHall = /* @__PURE__ */ new Map();
    for (const w of workers) {
      const t = w.order.kind === "gather" ? w.order.targetId : void 0;
      if (t === void 0 || !patches.has(t)) continue;
      onPatch.set(t, (onPatch.get(t) ?? 0) + 1);
      onHall.set(patches.get(t), (onHall.get(patches.get(t)) ?? 0) + 1);
    }
    const mine = (w) => {
      const open = readyHalls.filter((h2) => (onHall.get(h2.id) ?? 0) < (fieldOf.get(h2.id)?.length ?? 0) * 2);
      const h = ctx.math.nearest(w, open.length ? open : readyHalls);
      if (!h) return;
      let best;
      for (const id of fieldOf.get(h.id) ?? []) {
        if (best === void 0 || (onPatch.get(id) ?? 0) < (onPatch.get(best) ?? 0)) best = id;
      }
      if (best === void 0) {
        const anyMin = ctx.math.nearest(w, ctx.resources.filter((r) => r.kind === "mineral" && r.amount > 0));
        if (anyMin) w.gather(anyMin);
        return;
      }
      onPatch.set(best, (onPatch.get(best) ?? 0) + 1);
      onHall.set(h.id, (onHall.get(h.id) ?? 0) + 1);
      w.gather(best);
    };
    const refs = ctx.resources.filter(
      (r) => r.kind === "refinery" && r.owner === me.index && r.amount > 0 && ctx.buildings.some((b) => b.id === r.id && b.built)
    );
    const gasPer = gas > 450 ? 1 : 3;
    for (const r of refs) {
      const on = workers.filter((w) => w.order.kind === "gather" && w.order.targetId === r.id).length + ctx.units.filter((u) => u.inside === r.id).length;
      if (on > gasPer) {
        for (const w of workers.filter((x) => x.order.kind === "gather" && x.order.targetId === r.id && !x.carrying).slice(0, on - gasPer)) {
          mine(w);
        }
      }
      const free = workers.filter(
        (w) => !busyWorker(w) && w.id !== mem.walker && w.order.kind === "gather" && patches.has(w.order.targetId ?? -1) && !w.carrying
      );
      for (let i = on; i < gasPer && free.length; i++) {
        const pick = ctx.math.nearest(r, free);
        free.splice(free.indexOf(pick), 1);
        pick.gather(r);
      }
    }
    const unfinished = ctx.buildings.find((b) => !b.built && !workers.some((w) => w.order.targetId === b.id && busyWorker(w)));
    if (unfinished) {
      const fixer = workers.find((w) => !busyWorker(w) && w.id !== mem.walker && !w.carrying);
      if (fixer) fixer.repair(unfinished);
    }
    const hurtStruct = ctx.buildings.find((b) => b.built && b.hp < b.maxHp * 0.75 && !workers.some((w) => w.order.targetId === b.id && busyWorker(w)));
    if (hurtStruct) {
      const fixer = workers.find((w) => !busyWorker(w) && w.id !== mem.walker && !w.carrying && w.idle);
      if (fixer) fixer.repair(hurtStruct);
    }
    const hurtMech = ctx.units.find((u) => u.hp < u.maxHp * 0.75 && u.attributes.includes("mech") && dist(u, home) < 20);
    if (hurtMech) {
      const fixer = workers.find((w) => !busyWorker(w) && w.id !== mem.walker && !w.carrying && w.idle);
      if (fixer) fixer.repair(hurtMech);
    }
    for (const w of workers) {
      if (w.idle && w.id !== mem.walker && !busyWorker(w)) mine(w);
    }
    if (ctx.tick % 100 === 0) {
      for (const h of readyHalls) {
        const extra = (onHall.get(h.id) ?? 0) - (fieldOf.get(h.id)?.length ?? 0) * 2;
        if (extra <= 0) continue;
        const spare = workers.filter((w) => !busyWorker(w) && w.order.kind === "gather" && patches.get(w.order.targetId ?? -1) === h.id && !w.carrying).slice(0, extra);
        for (const w of spare) mine(w);
      }
    }
    let patchCount = 0;
    for (const h of readyHalls) patchCount += fieldOf.get(h.id)?.length ?? 0;
    const wantWorkers = Math.min(44, Math.max(18, patchCount * 2 + refs.length * 3 + (halls.length < 3 ? 4 : 2)));
    for (const h of readyHalls) {
      if (h.queue.length === 0 && workers.length < wantWorkers && minerals >= 50 && sup < me.supplyMax) {
        h.train("hardhat");
        minerals -= 50;
      }
    }
    const field = ctx.resources.filter((r) => r.kind !== "refinery" && dist(r, home) < 10);
    const fc = ctx.math.centroid(field) ?? { x: home.x, y: home.y + 1 };
    const away = dist(home, fc) || 1;
    const yard = { x: home.x + (home.x - fc.x) / away * 6, y: home.y + (home.y - fc.y) / away * 6 };
    const builder = () => workers.find((w) => !busyWorker(w) && w.id !== mem.walker && w.order.kind === "gather" && !w.carrying) ?? workers.find((w) => !busyWorker(w) && w.id !== mem.walker && w.idle);
    const refused = mem.refused ?? (mem.refused = {});
    for (const e of ctx.lastErrors) {
      const m = e.command === "build" ? /'build ([a-z-]+)'/.exec(e.message) : null;
      if (m) refused[m[1]] = ctx.tick + 60;
    }
    const blocks = [...ctx.buildings, ...ctx.resources.filter((r) => r.kind !== "refinery")];
    const roomy = (t, size, near) => {
      const [w, h] = size;
      const cx = Math.round(near.x - w / 2);
      const cy = Math.round(near.y - h / 2);
      for (let r = 0; r <= 12; r++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
            const tx = cx + dx;
            const ty = cy + dy;
            if (!ctx.map.canPlace(t, tx, ty)) continue;
            if (blocks.some((b) => b.tx < tx + w + 1 && b.tx + b.tw > tx - 1 && b.ty < ty + h + 1 && b.ty + b.th > ty - 1)) continue;
            return { x: tx, y: ty };
          }
        }
      }
      return null;
    };
    let reserve = 0;
    const place = (t, near) => {
      const d = ctx.data.building(t);
      if (!d || minerals - reserve < d.minerals || gas < d.gas || (refused[t] ?? 0) > ctx.tick) return false;
      const w = builder();
      const anchors = near ? [near] : t === "refinery" ? [home, ...readyHalls] : [yard, home, ...readyHalls];
      let spot = null;
      for (const a of anchors) {
        spot = t === "refinery" ? ctx.map.findPlacement(t, a, 12) : roomy(t, d.size, a);
        if (spot) break;
      }
      if (!w || !spot) return false;
      w.build(t, spot);
      minerals -= d.minerals;
      gas -= d.gas;
      return true;
    };
    const prodCount = has("bunkhouse") + has("steamworks");
    const lardersInFlight = ctx.buildings.filter((b) => b.type === "larder" && !b.built).length + workers.filter((w) => w.order.buildType === "larder").length;
    let larderDue = 0;
    if (me.supplyMax < 200 && me.supplyMax - sup <= 3 + prodCount * 2 && lardersInFlight < 2) {
      if (!place("larder")) larderDue = ctx.data.building("larder")?.minerals ?? 100;
    }
    const hallsWanted = sup >= 95 ? 4 : sup >= 62 ? 3 : sup >= 34 ? 2 : 1;
    const skip = mem.skip ?? (mem.skip = {});
    if (mem.tried) {
      const t = mem.tried;
      mem.tried = void 0;
      const accepted = workers.some((w) => w.order.buildType === "grand-lodge") || halls.some((h) => dist(h, t) < 8);
      if (!accepted) skip[`${t.tx},${t.ty}`] = ctx.tick + 2400;
    }
    const expanding = halls.length < hallsWanted && !workers.some((w) => w.order.buildType === "grand-lodge");
    if (expanding && minerals - larderDue >= 400) {
      const taken = (b) => ctx.buildings.some((x) => dist(x, b) < 8) || Object.values(seen).some((x) => dist(x, b) < 8);
      const open = ctx.map.bases.filter(
        (b) => !taken(b) && (skip[`${b.tx},${b.ty}`] ?? -1) < ctx.tick && (!ctx.map.explored(b.tx, b.ty) || ctx.map.canPlace("grand-lodge", b.tx, b.ty))
      );
      const spotAt = (b) => {
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (ctx.map.canPlace("grand-lodge", b.tx + dx, b.ty + dy)) return { x: b.tx + dx, y: b.ty + dy };
        }
        return null;
      };
      const base = open.sort((a, b) => (ctx.map.pathDistance(home, a) ?? 1e9) - (ctx.map.pathDistance(home, b) ?? 1e9))[0];
      const w = workers.find((x) => x.id === mem.walker) ?? builder();
      if (base && w) {
        mem.walker = w.id;
        const spot = ctx.map.explored(base.tx, base.ty) ? spotAt(base) : null;
        if (spot) {
          w.build("grand-lodge", spot);
          mem.tried = { tx: base.tx, ty: base.ty, x: base.x, y: base.y };
          minerals -= 400;
        } else if (w.order.kind !== "move" && dist(w, base) > 3) {
          const to = walk(base);
          if (to) w.move(to);
        }
      }
    }
    reserve = (expanding && minerals < 400 && minerals >= 200 ? 400 : 0) + larderDue;
    let held = false;
    const want = (t, near) => {
      if (place(t, near)) return true;
      const d = ctx.data.building(t);
      if (!held && d && minerals - reserve < d.minerals) {
        reserve += d.minerals;
        held = true;
      }
      return false;
    };
    const hasLarder = ctx.buildings.some((b) => b.type === "larder" && b.built);
    const hasBunk = ctx.buildings.some((b) => b.type === "bunkhouse" && b.built);
    const hasWorkshop = ctx.buildings.some((b) => b.type === "workshop" && b.built);
    const hasArmory = ctx.buildings.some((b) => b.type === "armory" && b.built);
    const hasSci = ctx.buildings.some((b) => b.type === "science-lab" && b.built);
    const geysersReady = ctx.resources.some((r) => r.kind === "geyser" && readyHalls.some((h) => dist(h, r) < 10));
    if (hasLarder && has("bunkhouse") < 1) want("bunkhouse");
    else if (has("bunkhouse") >= 1 && has("refinery") < 1 && geysersReady) want("refinery");
    else if (hasBunk && has("workshop") < 1) want("workshop");
    else if (hasBunk && has("bunkhouse") < 2) want("bunkhouse");
    else if (hasBunk && has("armory") < 1) want("armory");
    else if (hasArmory && has("steamworks") < 1) want("steamworks");
    else if (sup >= 42 && has("refinery") < Math.min(3, readyHalls.length) && geysersReady) want("refinery");
    else if (sup >= 52 && hasArmory && has("steamworks") < 2) want("steamworks");
    else if (sup >= 58 && has("bunkhouse") < 3) want("bunkhouse");
    else if (sup >= 75 && hasArmory && has("science-lab") < 1) want("science-lab");
    else if (sup >= 95 && hasArmory && has("steamworks") < 3) want("steamworks");
    else if (sup >= 95 && has("bunkhouse") < 4) want("bunkhouse");
    if ((mem.sawAir || mem.sawCloak) && hasWorkshop && has("flak-turret") < readyHalls.length) {
      const h = readyHalls.find((x) => !ctx.buildings.some((b) => b.type === "flak-turret" && dist(b, x) < 10));
      if (h) place("flak-turret", h);
    }
    if (sup >= 45 && hasBunk && readyHalls.length > 1) {
      const outer = readyHalls.slice(1).find((h) => !ctx.buildings.some((b) => b.type === "gun-tower" && dist(b, h) < 10));
      if (outer) {
        const d = dist(outer, foeStart) || 1;
        place("gun-tower", { x: outer.x + (foeStart.x - outer.x) / d * 4, y: outer.y + (foeStart.y - outer.y) / d * 4 });
      }
    }
    if (!mem.scouted && has("bunkhouse") >= 1 && ctx.map.enemyStarts.length > 0) {
      const s = builder();
      if (s) {
        mem.scouted = true;
        s.move(ctx.map.enemyStarts[0]);
      }
    }
    const learned = (r) => me.upgrades.includes(r) || ctx.buildings.some((b) => b.queue.some((q) => q.kind === "research" && q.id === r));
    for (const b of ctx.buildings) {
      if (!b.built || b.queue.length > 0) continue;
      if (b.type === "workshop") {
        if (!learned("honey-rush") && minerals - reserve >= 100 && gas >= 100) {
          b.research("honey-rush");
          minerals -= 100;
          gas -= 100;
        } else if (!learned("long-scopes") && minerals - reserve >= 100 && gas >= 100) {
          b.research("long-scopes");
          minerals -= 100;
          gas -= 100;
        } else if (hasArmory && !learned("thick-fur") && minerals - reserve >= 150 && gas >= 150) {
          b.research("thick-fur");
          minerals -= 150;
          gas -= 150;
        }
      } else if (b.type === "armory") {
        if (!learned("steam-plating") && minerals - reserve >= 150 && gas >= 150) {
          b.research("steam-plating");
          minerals -= 150;
          gas -= 150;
        }
      }
    }
    const rangers = army.filter((u) => u.type === "ranger").length;
    const medics = army.filter((u) => u.type === "honey-medic").length;
    const grizzlies = army.filter((u) => u.type === "grizzly").length;
    const kodiaks = army.filter((u) => u.type === "kodiak").length;
    const trackers = army.filter((u) => u.type === "tracker").length;
    const thunders = army.filter((u) => u.type === "thunderpaw").length;
    for (const b of ctx.buildings) {
      if (!b.built || b.queue.length > 0) continue;
      if (b.type === "steamworks" && hasArmory) {
        const tp = ctx.data.unit("thunderpaw");
        const kd = ctx.data.unit("kodiak");
        const tr = ctx.data.unit("tracker");
        if (hasSci && tp && thunders < 2 && sup >= 60 && minerals - reserve >= tp.minerals && gas >= tp.gas && sup + tp.supply <= me.supplyMax) {
          b.train("thunderpaw");
          minerals -= tp.minerals;
          gas -= tp.gas;
        } else if (kd && kodiaks < 7 && (kodiaks <= trackers || !mem.sawAir) && minerals - reserve >= kd.minerals && gas >= kd.gas && sup + kd.supply <= me.supplyMax) {
          b.train("kodiak");
          minerals -= kd.minerals;
          gas -= kd.gas;
        } else if (tr && minerals - reserve >= tr.minerals && gas >= tr.gas && sup + tr.supply <= me.supplyMax) {
          b.train("tracker");
          minerals -= tr.minerals;
          gas -= tr.gas;
        }
      } else if (b.type === "bunkhouse") {
        const md = ctx.data.unit("honey-medic");
        const rg = ctx.data.unit("ranger");
        const gz = ctx.data.unit("grizzly");
        if (hasWorkshop && md && medics * 4 < rangers + grizzlies && medics < 7 && minerals - reserve >= md.minerals && gas >= md.gas && sup + md.supply <= me.supplyMax) {
          b.train("honey-medic");
          minerals -= md.minerals;
          gas -= md.gas;
        } else if (hasArmory && gz && rangers >= 6 && grizzlies * 2 < rangers && minerals - reserve >= gz.minerals && gas >= gz.gas && sup + gz.supply <= me.supplyMax) {
          b.train("grizzly");
          minerals -= gz.minerals;
          gas -= gz.gas;
        } else if (rg && minerals - reserve >= rg.minerals && gas >= rg.gas && sup + rg.supply <= me.supplyMax) {
          b.train("ranger");
          minerals -= rg.minerals;
          gas -= rg.gas;
        }
      }
    }
    if (!army.length) return;
    const unitRange = (e, air) => {
      const d = e.isBuilding ? ctx.data.building(e.type, e.race) : ctx.data.unit(e.type, e.race);
      const mode = !e.isBuilding && e.defId.includes("@") ? ctx.data.unit(e.type, e.race)?.modes.find((m) => e.defId.endsWith(`@${m.key}`)) : void 0;
      let r = -1;
      for (const w of mode?.weapons ?? d?.weapons ?? []) if (w.targets === "both" || w.targets === "air" === air) r = Math.max(r, w.range);
      return r;
    };
    const worth = (e, bld) => {
      const d = bld ? ctx.data.building(e.type, e.race) : ctx.data.unit(e.type, e.race);
      return d ? d.minerals + d.gas * 1.5 : 100;
    };
    const fighters = ctx.enemies.filter((e) => !e.worker && (e.isBuilding ? e.built : true) && unitRange(e, false) >= 0);
    const foes = mem.foes ?? (mem.foes = {});
    for (const e of fighters.filter((x) => !x.isBuilding)) foes[String(e.id)] = { v: worth(e, false), x: e.x, y: e.y, t: ctx.tick };
    for (const ev of ctx.events) if (ev.kind === "enemyKilled") delete foes[String(ev.id)];
    let foeV = 0;
    for (const k in foes) {
      if (ctx.tick - foes[k].t > 2400) delete foes[k];
      else foeV += foes[k].v;
    }
    let ours = 0;
    for (const u of army) ours += worth(u, false) * (u.hp / u.maxHp);
    const armySupply = army.reduce((acc, u) => acc + (ctx.data.unit(u.type)?.supply ?? 1), 0);
    const hc = ctx.math.centroid(halls) ?? home;
    const hd = dist(hc, foeStart) || 1;
    const rally = walk({ x: hc.x + (foeStart.x - hc.x) / hd * 7, y: hc.y + (foeStart.y - hc.y) / hd * 7 }) ?? home;
    const center = ctx.math.centroid(army) ?? home;
    let theirs = 0;
    for (const e of ctx.math.inRange(center, fighters, 14)) theirs += worth(e, e.isBuilding) * (e.isBuilding ? 1.5 : 1);
    const raiders = ctx.enemies.filter((e) => !e.isBuilding && ctx.buildings.some((b) => dist(b, e) < 14));
    if (raiders.length > 0) {
      mem.goal = ctx.math.centroid(raiders) ?? home;
      mem.state = "gather";
    } else {
      if (mem.state === "push" && (armySupply < 8 || theirs > ours * 1.6 && ours < foeV * 0.7)) {
        mem.state = "gather";
        mem.backAt = ctx.tick;
      }
      const ready = armySupply >= 28 && ctx.tick - (mem.backAt ?? -1e9) > 300;
      if (mem.state !== "push" && ready && (ours >= foeV * 0.85 || sup >= 110)) mem.state = "push";
      if (mem.state === "push") {
        const cur = mem.goal;
        const cleared = cur && army.some((u) => dist(u, cur) < 6) && !ctx.enemies.some((e) => dist(e, cur) < 10);
        if (!cur || cleared || ctx.tick - (mem.goalAt ?? 0) > 1200) {
          if (cur && cleared) {
            for (const k in seen) if (dist(seen[k], cur) < 10) delete seen[k];
          }
          const targets = Object.values(seen);
          const pick = targets.sort((a, b) => a.hall === b.hall ? dist(center, a) - dist(center, b) : a.hall ? -1 : 1)[0] ?? ctx.map.enemyStarts.find((b) => !ctx.map.explored(b.tx, b.ty)) ?? ctx.rng.pick(ctx.map.bases.filter((b) => dist(b, home) > 20)) ?? foeStart;
          mem.goal = walk(pick) ?? foeStart;
          mem.goalAt = ctx.tick;
        }
      } else {
        mem.goal = rally;
      }
    }
    const dest = mem.goal ?? rally;
    const combatUnits = army.filter((u) => u.type !== "honey-medic");
    const front = ctx.math.centroid(combatUnits) ?? dest;
    const stepAway = (from, threat, len) => {
      const d = dist(from, threat) || 1;
      const base = Math.atan2(from.y - threat.y, from.x - threat.x);
      for (const turn of [0, 0.5, -0.5, 1, -1]) {
        const x = from.x + Math.cos(base + turn) * len;
        const y = from.y + Math.sin(base + turn) * len;
        if (x < 1 || y < 1 || x > ctx.map.width - 2 || y > ctx.map.height - 2) continue;
        if (ctx.map.walkable(Math.floor(x), Math.floor(y))) return { x, y };
      }
      return null;
    };
    const pickTarget = (u, maxRange, canHitAir) => {
      let best;
      let bestScore = 1e9;
      for (const e of ctx.enemies) {
        if (e.air && !canHitAir) continue;
        const d = dist(u, e);
        if (d > maxRange + e.radius) continue;
        const prio = !e.isBuilding && !e.worker ? 0 : e.worker ? 1 : unitRange(e, false) >= 0 ? 2 : 3;
        const score = prio * 1e4 + e.hp + e.shields + d * 2;
        if (score < bestScore) {
          bestScore = score;
          best = e;
        }
      }
      return best;
    };
    const movers = [];
    const rangerRange = me.upgrades.includes("long-scopes") ? 6 : 5;
    for (const u of army) {
      if (u.type === "honey-medic") {
        const hurtBio = ctx.units.find((a) => !a.worker && a.attributes.includes("bio") && a.hp < a.maxHp && dist(u, a) < 10);
        const anchor = hurtBio ?? front;
        if (dist(u, anchor) > 3 && !heading(u, "move", anchor, 2)) {
          const to = walk(anchor);
          if (to) u.move(to);
        }
        continue;
      }
      const nearFoe = ctx.math.nearest(u, ctx.enemies);
      if (u.type === "ranger") {
        if (nearFoe && dist(u, nearFoe) <= rangerRange + 1.5 && me.upgrades.includes("honey-rush") && !u.stunned && !(u.cooldowns["honey-rush"] ?? 0)) {
          u.cast("honey-rush");
          continue;
        }
        const threat = ctx.math.nearest(u, fighters.filter((e) => !e.isBuilding && unitRange(e, false) <= 2 && dist(u, e) < 3.5));
        if (threat && u.weaponCooldown > 0.15) {
          const to = stepAway(u, threat, 2.5);
          if (to && !heading(u, "move", to, 1.2)) {
            u.move(to);
            continue;
          }
        }
        const t = pickTarget(u, rangerRange, true);
        if (t) {
          if (u.order.targetId !== t.id) u.attack(t);
          continue;
        }
      } else if (u.type === "grizzly") {
        const close = ctx.enemies.filter((e) => !e.isBuilding && !e.air && dist(u, e) <= 3);
        if (close.length >= 2 && !u.stunned && !(u.cooldowns["roar"] ?? 0)) {
          u.cast("roar");
          continue;
        }
        const t = pickTarget(u, 6, false);
        if (t) {
          if (u.order.targetId !== t.id) u.attack(t);
          continue;
        }
      } else if (u.type === "kodiak") {
        if (u.morphingTo) continue;
        const groundFoe = ctx.math.nearest(u, ctx.enemies.filter((e) => !e.air));
        const dFoe = groundFoe ? dist(u, groundFoe) : 999;
        if (u.mode !== "braced" && groundFoe && dFoe <= 11.5 && dFoe >= 3.2) {
          u.cast("brace");
          continue;
        }
        if (u.mode === "braced" && (!groundFoe || dFoe > 13 || dFoe < 2.2)) {
          u.cast("unbrace");
          continue;
        }
        if (u.mode === "braced") continue;
      } else if (u.type === "tracker") {
        const lockTarget = ctx.enemies.find((e) => !e.isBuilding && dist(u, e) <= 7 && (e.hp + e.shields >= 80 || e.air));
        if (lockTarget && !u.stunned && !(u.cooldowns["lock-on"] ?? 0)) {
          u.cast("lock-on", lockTarget);
          continue;
        }
        const t = pickTarget(u, 5, true);
        if (t) {
          if (u.order.targetId !== t.id) u.attack(t);
          continue;
        }
      } else if (u.type === "thunderpaw") {
        if (!u.morphingTo) {
          const bigAir = ctx.enemies.some((e) => e.air && e.attributes.includes("massive") && dist(u, e) <= 12);
          if (bigAir && u.mode !== "harpoon") {
            u.cast("harpoon");
            continue;
          }
          if (!bigAir && u.mode === "harpoon" && ctx.enemies.some((e) => e.air && !e.attributes.includes("massive") && dist(u, e) <= 11)) {
            u.cast("flak");
            continue;
          }
        }
      }
      if (dist(u, dest) > 5 && (u.idle || !heading(u, "amove", dest, 5) && ctx.tick % 40 === 0)) {
        movers.push(u);
      }
    }
    if (movers.length) ctx.act.amove(movers, dest);
  }
});
export {
  index_default as default
};
