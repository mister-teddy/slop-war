// .tmp-sim/user/bots/moss-vanguard/index.ts
import { defineBot } from "@slopwar/api";
var index_default = defineBot({
  id: "moss-vanguard",
  name: "Moss Vanguard",
  desc: "Shellnuts, Sprouts, Maize Mortar and Duskcaps",
  race: "plants",
  avatar: "cinderpod",
  onStep(ctx) {
    const mem = ctx.memory;
    const me = ctx.me;
    const { dist } = ctx.math;
    const workers = ctx.units.filter((u) => u.type === "sproutling" && !u.inside);
    const army = ctx.units.filter((u) => !u.worker && !u.inside);
    const halls = ctx.buildings.filter(
      (b) => b.type === "sunbloom-heart" || b.type === "elder-sunbloom" || b.type === "solstice-crown"
    );
    const readyHalls = halls.filter((b) => b.built);
    const home = halls[0] ?? me.startPos;
    const foeStart = ctx.map.enemyStarts[0] ?? home;
    let minerals = me.minerals;
    let gas = me.gas;
    const sup = me.supplyUsed;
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
      if (!e.isBuilding) continue;
      const d = ctx.data.building(e.type, e.race);
      seen[String(e.id)] = { x: e.x, y: e.y, hall: d?.role === "townhall", guns: (d?.weapons.length ?? 0) > 0 };
    }
    for (const ev of ctx.events) {
      if (ev.kind === "enemyKilled" && ev.isBuilding) delete seen[String(ev.id)];
    }
    for (const k in seen) {
      const s = seen[k];
      if (ctx.map.visible(Math.floor(s.x), Math.floor(s.y)) && !ctx.enemies.some((e) => String(e.id) === k)) {
        delete seen[k];
      }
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
      if (best === void 0) return;
      const was = w.order.kind === "gather" ? w.order.targetId : void 0;
      if (was !== void 0 && patches.has(was)) {
        onPatch.set(was, (onPatch.get(was) ?? 1) - 1);
        onHall.set(patches.get(was), (onHall.get(patches.get(was)) ?? 1) - 1);
      }
      onPatch.set(best, (onPatch.get(best) ?? 0) + 1);
      onHall.set(h.id, (onHall.get(h.id) ?? 0) + 1);
      w.gather(best);
    };
    const cups = ctx.resources.filter(
      (r) => r.kind === "refinery" && r.owner === me.index && r.amount > 0 && ctx.buildings.some((b) => b.id === r.id && b.built)
    );
    const wantPerCup = gas > 480 ? 1 : 3;
    for (const r of cups) {
      const on = workers.filter((w) => w.order.kind === "gather" && w.order.targetId === r.id).length + ctx.units.filter((w) => w.inside === r.id).length;
      if (on > wantPerCup) {
        for (const w of workers.filter((x) => x.order.kind === "gather" && x.order.targetId === r.id && !x.carrying).slice(0, on - wantPerCup)) {
          mine(w);
        }
      }
      const free = workers.filter(
        (w) => w.order.kind === "gather" && patches.has(w.order.targetId ?? -1) && !w.carrying && w.id !== mem.walker
      );
      for (let i = on; i < wantPerCup && free.length; i++) {
        free.splice(free.indexOf(ctx.math.nearest(r, free)), 1)[0].gather(r);
      }
    }
    for (const w of workers) if (w.idle && w.id !== mem.walker) mine(w);
    if (ctx.tick % 100 === 0) {
      for (const h of readyHalls) {
        const extra = (onHall.get(h.id) ?? 0) - (fieldOf.get(h.id)?.length ?? 0) * 2;
        if (extra <= 0) continue;
        const spare = workers.filter((w) => w.order.kind === "gather" && patches.get(w.order.targetId ?? -1) === h.id && !w.carrying).slice(0, extra);
        for (const w of spare) mine(w);
      }
    }
    let room = 0;
    for (const h of readyHalls) room += (fieldOf.get(h.id)?.length ?? 0) * 2;
    const wantWorkers = Math.min(44, room + cups.length * 3 + (halls.length < 3 ? 5 : 2));
    for (const h of readyHalls) {
      if (h.queue.length === 0 && workers.length < wantWorkers && minerals >= 50 && sup < me.supplyMax) {
        h.train("sproutling");
        minerals -= 50;
      }
    }
    const field = ctx.resources.filter((r) => r.kind !== "refinery" && dist(r, home) < 10);
    const fc = ctx.math.centroid(field) ?? { x: home.x, y: home.y + 1 };
    const away = dist(home, fc) || 1;
    const yard = { x: home.x + (home.x - fc.x) / away * 6, y: home.y + (home.y - fc.y) / away * 6 };
    const builder = () => workers.find((w) => w.order.kind === "gather" && !w.carrying && w.id !== mem.walker) ?? workers.find((w) => w.idle);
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
            if (blocks.some((b) => b.tx < tx + w + 1 && b.tx + b.tw > tx - 1 && b.ty < ty + h + 1 && b.ty + b.th > ty - 1)) {
              continue;
            }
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
      const anchors = near ? [near] : t === "nectar-well" ? [home, ...readyHalls] : [yard, home, ...readyHalls];
      let spot = null;
      for (const a of anchors) {
        spot = t === "nectar-well" ? ctx.map.findPlacement(t, a, 12) : roomy(t, d.size, a);
        if (spot) break;
      }
      if (!w || !spot) return false;
      w.build(t, spot);
      minerals -= d.minerals;
      gas -= d.gas;
      return true;
    };
    const groves = has("potting-grove");
    const bulbsInFlight = ctx.buildings.filter((b) => b.type === "sunbulb" && !b.built).length + workers.filter((w) => w.order.buildType === "sunbulb").length;
    let bulbDue = 0;
    if (me.supplyMax < 200 && me.supplyMax - sup <= 2 + groves + readyHalls.length && bulbsInFlight < Math.max(1 + Math.floor(groves / 4), 2) && !place("sunbulb")) {
      bulbDue = ctx.data.building("sunbulb")?.minerals ?? 100;
    }
    const hallsWanted = sup >= 100 ? 4 : sup >= 58 ? 3 : sup >= 24 ? 2 : 1;
    const skip = mem.skip ?? (mem.skip = {});
    if (mem.tried) {
      const t = mem.tried;
      mem.tried = void 0;
      const accepted = workers.some((w) => w.order.buildType === "sunbloom-heart") || halls.some((h) => dist(h, t) < 8);
      if (!accepted) skip[`${t.tx},${t.ty}`] = ctx.tick + 2400;
    }
    const expanding = halls.length < hallsWanted && !workers.some((w) => w.order.buildType === "sunbloom-heart");
    if (expanding && minerals - bulbDue >= 400) {
      const taken = (b) => ctx.buildings.some((x) => dist(x, b) < 8) || Object.values(seen).some((x) => dist(x, b) < 8);
      const open = ctx.map.bases.filter(
        (b) => !taken(b) && (skip[`${b.tx},${b.ty}`] ?? -1) < ctx.tick && (!ctx.map.explored(b.tx, b.ty) || ctx.map.canPlace("sunbloom-heart", b.tx, b.ty))
      );
      const spotAt = (b) => {
        for (const [dx, dy] of [
          [0, 0],
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1]
        ]) {
          if (ctx.map.canPlace("sunbloom-heart", b.tx + dx, b.ty + dy)) return { x: b.tx + dx, y: b.ty + dy };
        }
        return null;
      };
      const base = open.sort((a, b) => (ctx.map.pathDistance(home, a) ?? 1e9) - (ctx.map.pathDistance(home, b) ?? 1e9))[0];
      const w = workers.find((x) => x.id === mem.walker) ?? builder();
      if (base && w) {
        mem.walker = w.id;
        const spot = ctx.map.explored(base.tx, base.ty) ? spotAt(base) : null;
        if (spot) {
          w.build("sunbloom-heart", spot);
          mem.tried = { tx: base.tx, ty: base.ty, x: base.x, y: base.y };
        } else if (w.order.kind !== "move" && dist(w, base) > 3) {
          const to = walk(base);
          if (to) w.move(to);
        }
        minerals -= 400;
      }
    }
    reserve = (expanding && minerals < 400 ? 350 : 0) + bulbDue;
    if (sup >= 10 && has("potting-grove") < 1) place("potting-grove");
    if (has("potting-grove") >= 1 && has("nectar-well") < Math.min(3, readyHalls.length)) {
      if (ctx.resources.some((r) => r.kind === "geyser" && readyHalls.some((h) => dist(h, r) < 10))) place("nectar-well");
    }
    const hasElder = ctx.buildings.some((b) => (b.type === "elder-sunbloom" || b.type === "solstice-crown") && b.built);
    const hasSolstice = ctx.buildings.some((b) => b.type === "solstice-crown" && b.built);
    const morphingHall = ctx.buildings.some((b) => b.queue.some((q) => q.kind === "morph"));
    if (has("potting-grove") >= 1 && !hasElder && !morphingHall && minerals - bulbDue >= 150 && gas >= 100) {
      const h = readyHalls.find((b) => b.type === "sunbloom-heart" && b.queue.length === 0);
      if (h && h.type === "sunbloom-heart") {
        h.morph("elder-sunbloom");
        minerals -= 150;
        gas -= 100;
      }
    }
    if (hasElder && !hasSolstice && !morphingHall && sup >= 50 && minerals - bulbDue >= 250 && gas >= 200) {
      const h = readyHalls.find((b) => b.type === "elder-sunbloom" && b.queue.length === 0);
      if (h && h.type === "elder-sunbloom") {
        h.morph("solstice-crown");
        minerals -= 250;
        gas -= 200;
      }
    }
    const wantGroves = sup < 12 ? 0 : Math.min(6, Math.max(1, Math.floor(workers.length / 7)));
    if (has("potting-grove") < wantGroves) place("potting-grove");
    if (minerals - reserve > 450 && groves < 7) place("potting-grove");
    if (sup >= 36 && readyHalls.length >= 2) {
      for (const h of readyHalls.slice(1)) {
        const spitters = ctx.buildings.filter((b) => b.type === "podspitter" && dist(b, h) < 9).length;
        if (spitters < 1) {
          const d = dist(h, foeStart) || 1;
          place("podspitter", {
            x: h.x + (foeStart.x - h.x) / d * 4,
            y: h.y + (foeStart.y - h.y) / d * 4
          });
          break;
        }
        const frosts = ctx.buildings.filter((b) => b.type === "frostpod" && dist(b, h) < 9).length;
        if (hasElder && frosts < 1 && sup >= 55) {
          const d = dist(h, foeStart) || 1;
          place("frostpod", {
            x: h.x + (foeStart.x - h.x) / d * 4,
            y: h.y + (foeStart.y - h.y) / d * 4
          });
          break;
        }
      }
    }
    const learned = (r) => me.upgrades.includes(r) || ctx.buildings.some((b) => b.queue.some((q) => q.kind === "research" && q.id === r));
    const shellnuts = army.filter((u) => u.type === "shellnut").length;
    const sprouts = army.filter((u) => u.type === "tumblepea").length;
    const cinderpods = army.filter((u) => u.type === "cinderpod").length;
    const reedpaws = army.filter((u) => u.type === "reedpaw").length;
    const glowgourds = army.filter((u) => u.type === "glowgourd").length;
    const dreamcaps = army.filter((u) => u.type === "dreamcap").length;
    const duskcaps = army.filter((u) => u.type === "duskcap").length;
    const mortars = army.filter((u) => u.type === "maize-mortar").length + ctx.buildings.reduce((n, b) => n + b.queue.filter((q) => q.id === "maize-mortar").length, 0);
    for (const b of ctx.buildings) {
      if (b.type !== "potting-grove" || !b.built || b.queue.length > 0) continue;
      if (sprouts >= 4 && !learned("rapid-volley") && minerals - reserve >= 100 && gas >= 100) {
        b.research("rapid-volley");
        minerals -= 100;
        gas -= 100;
        continue;
      }
      if (shellnuts >= 2 && !learned("hardened-rind") && minerals - reserve >= 100 && gas >= 100) {
        b.research("hardened-rind");
        minerals -= 100;
        gas -= 100;
        continue;
      }
      if (hasElder && dreamcaps >= 1 && !learned("daze-spores") && minerals - reserve >= 150 && gas >= 150) {
        b.research("daze-spores");
        minerals -= 150;
        gas -= 150;
        continue;
      }
      if (hasElder && reedpaws >= 3 && !learned("lily-breeze") && minerals - reserve >= 150 && gas >= 150) {
        b.research("lily-breeze");
        minerals -= 150;
        gas -= 150;
        continue;
      }
      if (hasSolstice && duskcaps >= 1 && !learned("deep-roots") && minerals - reserve >= 200 && gas >= 200) {
        b.research("deep-roots");
        minerals -= 200;
        gas -= 200;
        continue;
      }
      const mm = ctx.data.unit("maize-mortar");
      const dc = ctx.data.unit("duskcap");
      const gg = ctx.data.unit("glowgourd");
      const dr = ctx.data.unit("dreamcap");
      const sn = ctx.data.unit("shellnut");
      const cp = ctx.data.unit("cinderpod");
      const rp = ctx.data.unit("reedpaw");
      const tp = ctx.data.unit("tumblepea");
      if (hasSolstice && mm && mortars < 1 && minerals - reserve >= mm.minerals && gas >= mm.gas && sup + mm.supply <= me.supplyMax) {
        b.train("maize-mortar");
        minerals -= mm.minerals;
        gas -= mm.gas;
      } else if (hasSolstice && dc && duskcaps < 4 && minerals - reserve >= dc.minerals && gas >= dc.gas && sup + dc.supply <= me.supplyMax) {
        b.train("duskcap");
        minerals -= dc.minerals;
        gas -= dc.gas;
      } else if (hasElder && gg && glowgourds < 2 && army.length >= 6 && minerals - reserve >= gg.minerals && gas >= gg.gas && sup + gg.supply <= me.supplyMax) {
        b.train("glowgourd");
        minerals -= gg.minerals;
        gas -= gg.gas;
      } else if (hasElder && dr && dreamcaps < 2 && army.length >= 8 && minerals - reserve >= dr.minerals && gas >= dr.gas && sup + dr.supply <= me.supplyMax) {
        b.train("dreamcap");
        minerals -= dr.minerals;
        gas -= dr.gas;
      } else if (sn && shellnuts * 4 < army.length + 2 && shellnuts < 7 && minerals - reserve >= sn.minerals && gas >= sn.gas && sup + sn.supply <= me.supplyMax) {
        b.train("shellnut");
        minerals -= sn.minerals;
        gas -= sn.gas;
      } else if (hasElder && cp && cinderpods <= reedpaws + 1 && minerals - reserve >= cp.minerals && gas >= cp.gas && sup + cp.supply <= me.supplyMax) {
        b.train("cinderpod");
        minerals -= cp.minerals;
        gas -= cp.gas;
      } else if (hasElder && rp && reedpaws < 6 && minerals - reserve >= rp.minerals && gas >= rp.gas && sup + rp.supply <= me.supplyMax) {
        b.train("reedpaw");
        minerals -= rp.minerals;
        gas -= rp.gas;
      } else if (tp && minerals - reserve >= tp.minerals && gas >= tp.gas && sup + tp.supply <= me.supplyMax) {
        b.train("tumblepea");
        minerals -= tp.minerals;
        gas -= tp.gas;
      }
    }
    if (!army.length) return;
    const range = (e, air) => {
      const d = e.isBuilding ? ctx.data.building(e.type, e.race) : ctx.data.unit(e.type, e.race);
      let r = -1;
      for (const w of d?.weapons ?? []) {
        if (w.targets === "both" || w.targets === "air" === air) r = Math.max(r, w.range);
      }
      return r;
    };
    const fighters = ctx.enemies.filter((e) => !e.worker && (e.isBuilding ? e.built : true) && range(e, false) >= 0);
    const armySupply = army.reduce((acc, u) => acc + (ctx.data.unit(u.type)?.supply ?? 1), 0);
    const raiders = ctx.enemies.filter((e) => !e.isBuilding && ctx.buildings.some((b) => dist(b, e) < 14));
    const rally = walk({
      x: home.x + (foeStart.x - home.x) / (dist(home, foeStart) || 1) * 9,
      y: home.y + (foeStart.y - home.y) / (dist(home, foeStart) || 1) * 9
    }) ?? home;
    if (raiders.length > 0) {
      mem.goal = ctx.math.centroid(raiders) ?? home;
    } else {
      if (mem.state !== "attack" && armySupply >= 24 && ctx.tick - (mem.backAt ?? -1e9) > 320) {
        mem.state = "attack";
      } else if (mem.state === "attack" && armySupply < 7) {
        mem.state = "gather";
        mem.backAt = ctx.tick;
      }
      if (mem.state === "attack") {
        const cur = mem.goal;
        const cleared = cur && army.some((u) => dist(u, cur) < 6) && !ctx.enemies.some((e) => dist(e, cur) < 10);
        if (!cur || cleared || ctx.tick - (mem.goalAt ?? 0) > 1200) {
          if (cur && cleared) {
            for (const k in seen) if (dist(seen[k], cur) < 10) delete seen[k];
          }
          const targets = Object.values(seen);
          const pick = targets.sort((a, b) => a.hall === b.hall ? dist(home, a) - dist(home, b) : a.hall ? -1 : 1)[0] ?? ctx.map.enemyStarts.find((b) => !ctx.map.explored(b.tx, b.ty)) ?? ctx.rng.pick(ctx.map.bases.filter((b) => dist(b, home) > 20)) ?? foeStart;
          mem.goal = walk(pick) ?? foeStart;
          mem.goalAt = ctx.tick;
        }
      } else {
        mem.goal = rally;
      }
    }
    const dest = mem.goal ?? rally;
    const body = ctx.math.centroid(army) ?? home;
    const stepAway = (from, threat, len) => {
      const d = dist(from, threat) || 1;
      const base = Math.atan2(from.y - threat.y, from.x - threat.x);
      for (const turn of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
        const x = from.x + Math.cos(base + turn) * len;
        const y = from.y + Math.sin(base + turn) * len;
        if (x < 1 || y < 1 || x > ctx.map.width - 2 || y > ctx.map.height - 2) continue;
        if (ctx.map.walkable(Math.floor(x), Math.floor(y))) return { x, y };
      }
      return null;
    };
    const movers = [];
    for (const u of army) {
      const nearFoe = ctx.math.nearest(u, ctx.enemies);
      if (u.type === "shellnut") {
        const close = ctx.enemies.filter((e) => !e.isBuilding && !e.air && dist(u, e) <= 3);
        if (close.length > 0 && !u.stunned && !(u.cooldowns["taunt"] ?? 0)) {
          u.cast("taunt");
          continue;
        }
      } else if (u.type === "tumblepea") {
        if (nearFoe && dist(u, nearFoe) <= 12 && me.upgrades.includes("rapid-volley") && !u.stunned && !(u.cooldowns["volley"] ?? 0)) {
          u.cast("volley");
        }
        const threat = ctx.math.nearest(u, fighters.filter((e) => range(e, false) < 9));
        if (threat && dist(u, threat) < range(threat, false) + 3.5 && u.weaponCooldown > 0.25) {
          const to = stepAway(u, threat, 3);
          if (to && !heading(u, "move", to, 1.5)) u.move(to);
          continue;
        }
        const inRange = ctx.enemies.filter((e) => dist(u, e) <= 12 + e.radius);
        if (inRange.length > 0) {
          const target = inRange.sort((a, b) => a.hp + a.shields - (b.hp + b.shields))[0];
          if (u.order.targetId !== target.id) u.attack(target);
          continue;
        }
      } else if (u.type === "dreamcap" && nearFoe && !u.stunned) {
        if (me.upgrades.includes("daze-spores") && u.energy >= 80 && dist(u, nearFoe) <= 8) {
          const cluster = ctx.enemies.filter((e) => !e.isBuilding && dist(nearFoe, e) <= 2.5);
          if (cluster.length >= 2) {
            u.cast("dazeMist", ctx.math.centroid(cluster) ?? nearFoe);
            continue;
          }
        }
        if (u.energy >= 60 && !nearFoe.isBuilding && dist(u, nearFoe) <= 6.5) {
          const mid = walk({ x: (u.x + nearFoe.x) / 2, y: (u.y + nearFoe.y) / 2 });
          if (mid) {
            u.cast("gourdWall", mid);
            continue;
          }
        }
      } else if (u.type === "glowgourd") {
        if (nearFoe && dist(u, nearFoe) <= 12 && !u.stunned && !(u.cooldowns["flare"] ?? 0)) {
          u.cast("flare", nearFoe);
          continue;
        }
        const follow = {
          x: ctx.math.clamp(body.x + (home.x - foeStart.x) * 0.04, 2, ctx.map.width - 2),
          y: ctx.math.clamp(body.y + (home.y - foeStart.y) * 0.04, 2, ctx.map.height - 2)
        };
        if (dist(u, follow) > 4 && !heading(u, "move", follow, 3)) u.move(follow);
        continue;
      } else if (u.type === "duskcap" && nearFoe && dist(u, nearFoe) <= 3 && !u.stunned && !(u.cooldowns["sporeFog"] ?? 0)) {
        u.cast("sporeFog");
        continue;
      } else if (u.type === "maize-mortar" && !u.stunned) {
        const hurtAllies = army.filter((a) => dist(u, a) <= 3.5 && a.hp < a.maxHp * 0.8);
        if (hurtAllies.length >= 2 && !(u.cooldowns["bloomSurge"] ?? 0)) {
          u.cast("bloomSurge");
          continue;
        }
        if (nearFoe && dist(u, nearFoe) <= 13 && !(u.cooldowns["kernelStrike"] ?? 0)) {
          const targets = ctx.enemies.filter((e) => dist(nearFoe, e) <= 2.8);
          if (targets.length >= 2 || nearFoe.isBuilding) {
            u.cast("kernelStrike", ctx.math.centroid(targets) ?? nearFoe);
            continue;
          }
        }
        const hijack = ctx.enemies.find((e) => !e.isBuilding && !e.worker && e.maxHp >= 140 && dist(u, e) <= 7.5);
        if (hijack && u.energy >= 100) {
          u.cast("hypnoPollen", hijack);
          continue;
        }
      }
      if (u.hp < u.maxHp * 0.25 && !raiders.length && u.type !== "duskcap" && u.type !== "maize-mortar") {
        if (dist(u, rally) > 5 && !heading(u, "move", rally, 3)) u.move(rally);
        continue;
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
