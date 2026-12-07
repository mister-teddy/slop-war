// users/_staging/pixel-fox/bots/ember-swarm/index.ts
import { defineBot } from "@slopwar/api";
var index_default = defineBot({
  id: "ember-swarm",
  name: "Ember Swarm",
  desc: "Mantid and Termite pressure into Wasp Scarabs",
  race: "bugs",
  avatar: "scarab",
  onStep(ctx) {
    const mem = ctx.memory;
    const me = ctx.me;
    const { dist } = ctx.math;
    const workers = ctx.units.filter((u) => u.type === "grub" && !u.inside);
    const army = ctx.units.filter((u) => !u.worker && !u.inside);
    const halls = ctx.buildings.filter((b) => b.type === "hive-heart" || b.type === "brood-lair" || b.type === "queen-hive");
    const readyHalls = halls.filter((b) => b.built);
    const home = halls[0] ?? me.startPos;
    const foeStart = ctx.map.enemyStarts[0] ?? home;
    let minerals = me.minerals;
    let gas = me.gas;
    const sup = me.supplyUsed;
    const has = (t) => ctx.buildings.filter((b) => b.type === t).length + workers.filter((w) => w.order.kind === "build" && w.order.buildType === t).length;
    const hatching = (t) => ctx.eggs.filter((e) => e.hatching === t).length;
    const heading = (u, kind, p, slack) => u.order.kind === kind && u.order.x !== void 0 && u.order.y !== void 0 && dist({ x: u.order.x, y: u.order.y }, p) < slack;
    const seen = mem.seen ?? (mem.seen = {});
    for (const e of ctx.enemies) {
      if (!e.isBuilding) continue;
      const d = ctx.data.building(e.type, e.race);
      seen[String(e.id)] = { x: e.x, y: e.y, hall: d?.role === "townhall" };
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
    const refused = mem.refused ?? (mem.refused = {});
    const skip = mem.skip ?? (mem.skip = {});
    for (const err of ctx.lastErrors) {
      if (err.command === "build") {
        const m = /build ([a-z0-9-]+)/.exec(err.message);
        if (m?.[1]) refused[m[1]] = ctx.tick + 60;
        if (mem.tried && err.message.includes("hive-heart")) {
          skip[`${mem.tried.tx},${mem.tried.ty}`] = ctx.tick + 400;
          mem.tried = void 0;
        }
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
    for (const w of workers) {
      const t = w.order.kind === "gather" ? w.order.targetId : void 0;
      if (t !== void 0 && patches.has(t)) onPatch.set(t, (onPatch.get(t) ?? 0) + 1);
    }
    const vats = ctx.resources.filter((r) => r.kind === "refinery" && r.owner === me.index && r.amount > 0);
    const onVat = /* @__PURE__ */ new Map();
    for (const w of workers) {
      const t = w.order.kind === "gather" ? w.order.targetId : void 0;
      if (t !== void 0 && vats.some((v) => v.id === t)) onVat.set(t, (onVat.get(t) ?? 0) + 1);
    }
    for (const w of workers) {
      if (!w.idle || w.order.kind === "build") continue;
      if (w.carrying) {
        w.returnCargo();
        continue;
      }
      const needVat = vats.find((v) => (onVat.get(v.id) ?? 0) < 3);
      if (needVat && gas < minerals * 0.7) {
        w.gather(needVat);
        onVat.set(needVat.id, (onVat.get(needVat.id) ?? 0) + 1);
        continue;
      }
      const near = readyHalls.slice().sort((a, b) => dist(w, a) - dist(w, b));
      let pick;
      for (const h of near) {
        const ids = fieldOf.get(h.id) ?? [];
        const free = ids.filter((id) => (onPatch.get(id) ?? 0) < 2).sort((a, b) => (onPatch.get(a) ?? 0) - (onPatch.get(b) ?? 0));
        if (free.length) {
          pick = free[0];
          break;
        }
      }
      if (pick !== void 0) {
        w.gather(pick);
        onPatch.set(pick, (onPatch.get(pick) ?? 0) + 1);
      } else {
        const anyMin = ctx.math.nearest(w, ctx.resources.filter((r) => r.kind === "mineral" && r.amount > 0));
        if (anyMin) w.gather(anyMin);
      }
    }
    const freeWorker = () => workers.find((w) => w.order.kind !== "build" && !w.carrying && w.idle) ?? workers.find((w) => w.order.kind !== "build" && !w.carrying && w.order.kind === "gather");
    const place = (type, near) => {
      if ((refused[type] ?? 0) > ctx.tick) return false;
      const def = ctx.data.building(type);
      if (!def || minerals < def.minerals || gas < def.gas) return false;
      const w = freeWorker();
      if (!w) return false;
      const anchor = near ?? readyHalls[0] ?? home;
      const tile = type === "nectar-vat" ? (() => {
        const g = ctx.resources.filter((r) => r.kind === "geyser" && !r.hasRefinery && readyHalls.some((h) => dist(h, r) < 10)).sort((a, b) => dist(w, a) - dist(w, b))[0];
        return g ? { x: g.tx, y: g.ty } : null;
      })() : ctx.map.findPlacement(type, anchor, 16);
      if (!tile) return false;
      w.build(type, tile);
      minerals -= def.minerals;
      gas -= def.gas;
      return true;
    };
    const pendingPods = workers.filter((w) => w.order.kind === "build" && w.order.buildType === "larva-pod").length + ctx.buildings.filter((b) => b.type === "larva-pod" && !b.built).length;
    if (me.supplyMax < 200 && sup + 3 >= me.supplyMax + pendingPods * 8) {
      place("larva-pod");
    }
    if (has("mantid-den") < 1 && workers.length >= 10) place("mantid-den");
    if (has("mantid-den") >= 1 && has("termite-mound") < 1 && workers.length >= 12) place("termite-mound");
    if (has("mantid-den") >= 1 && has("nectar-vat") < 1 && workers.length >= 13) {
      if (ctx.resources.some((r) => r.kind === "geyser" && !r.hasRefinery && readyHalls.some((h) => dist(h, r) < 10))) {
        place("nectar-vat");
      }
    }
    const wantedBases = sup >= 44 ? 3 : workers.length >= 14 ? 2 : 1;
    if (halls.length < wantedBases && minerals >= 400 && !workers.some((w) => w.order.kind === "build" && w.order.buildType === "hive-heart")) {
      const cand = ctx.map.bases.filter((b) => !halls.some((h) => dist(h, b) < 8) && (skip[`${b.tx},${b.ty}`] ?? 0) <= ctx.tick).sort((a, b) => dist(home, a) - dist(home, b))[0];
      const w = freeWorker();
      if (cand && w && ctx.map.canPlace("hive-heart", cand.tx, cand.ty)) {
        w.build("hive-heart", { x: cand.tx, y: cand.ty });
        mem.tried = { tx: cand.tx, ty: cand.ty, x: cand.x, y: cand.y };
        minerals -= 400;
      }
    }
    const hasBroodLair = ctx.buildings.some((b) => (b.type === "brood-lair" || b.type === "queen-hive") && b.built);
    const hasQueenHive = ctx.buildings.some((b) => b.type === "queen-hive" && b.built);
    const morphingHall = ctx.buildings.some((b) => b.queue.some((q) => q.kind === "morph"));
    if (has("termite-mound") >= 1 && !hasBroodLair && !morphingHall && minerals >= 150 && gas >= 100) {
      const hh = readyHalls.find((b) => b.type === "hive-heart" && b.queue.length === 0);
      if (hh && hh.type === "hive-heart") {
        hh.morph("brood-lair");
        minerals -= 150;
        gas -= 100;
      }
    }
    if (hasBroodLair && has("wasp-spire") < 1) place("wasp-spire");
    if (hasBroodLair && has("nectar-vat") < Math.min(3, readyHalls.length)) {
      if (ctx.resources.some((r) => r.kind === "geyser" && !r.hasRefinery && readyHalls.some((h) => dist(h, r) < 10))) {
        place("nectar-vat");
      }
    }
    if (hasBroodLair && has("wasp-spire") >= 1 && !hasQueenHive && !morphingHall && sup >= 40 && minerals >= 200 && gas >= 150) {
      const bl = readyHalls.find((b) => b.type === "brood-lair" && b.queue.length === 0);
      if (bl && bl.type === "brood-lair") {
        bl.morph("queen-hive");
        minerals -= 200;
        gas -= 150;
      }
    }
    if (!mem.scouted && has("mantid-den") >= 1 && ctx.map.enemyStarts.length > 0) {
      const s = army.find((u) => u.type === "mantid") ?? freeWorker();
      if (s) {
        mem.scouted = true;
        s.move(ctx.map.enemyStarts[0]);
      }
    }
    const learned = (r) => me.upgrades.includes(r) || ctx.buildings.some((b) => b.queue.some((q) => q.kind === "research" && q.id === r));
    for (const b of ctx.buildings) {
      if (!b.built || b.queue.length > 0) continue;
      if (b.type === "mantid-den" && !learned("rapid-chitin") && minerals >= 100 && gas >= 100) {
        b.research("rapid-chitin");
        minerals -= 100;
        gas -= 100;
      } else if (b.type === "termite-mound" && !learned("grooved-fangs") && minerals >= 100 && gas >= 100) {
        b.research("grooved-fangs");
        minerals -= 100;
        gas -= 100;
      }
    }
    if (hasQueenHive) {
      const waspDef = ctx.data.unit("wasp");
      const dragDef = ctx.data.unit("dragonfly");
      const diffM = (dragDef?.minerals ?? 150) - (waspDef?.minerals ?? 100);
      const diffG = (dragDef?.gas ?? 100) - (waspDef?.gas ?? 50);
      const diffS = (dragDef?.supply ?? 3) - (waspDef?.supply ?? 2);
      for (const u of army) {
        if (u.type === "wasp" && !u.morphingTo && minerals >= diffM && gas >= diffG && sup + diffS <= me.supplyMax) {
          u.morph("dragonfly");
          minerals -= Math.max(0, diffM);
          gas -= Math.max(0, diffG);
          break;
        }
      }
    }
    const wantWorkers = Math.min(44, readyHalls.length * 16);
    let totalWorkers = workers.length + hatching("grub");
    const canTrain = (id) => {
      const def = ctx.data.unit(id);
      if (!def) return null;
      if (!def.requires.every((r) => (me.tech[r] ?? 0) > 0)) return null;
      if (minerals < def.minerals || gas < def.gas || sup + def.supply > me.supplyMax) return null;
      return def;
    };
    const mantids = army.filter((u) => u.type === "mantid").length + hatching("mantid");
    const spitters = army.filter((u) => u.type === "spitter").length + hatching("spitter");
    const scarabs = army.filter((u) => u.type === "scarab").length + hatching("scarab");
    const wasps = army.filter((u) => u.type === "wasp" || u.type === "dragonfly").length + hatching("wasp");
    const fireflies = army.filter((u) => u.type === "firefly").length + hatching("firefly");
    for (const h of readyHalls) {
      let eggsLeft = h.eggs;
      while (eggsLeft > 0) {
        let pick = null;
        if (totalWorkers < wantWorkers && canTrain("grub")) {
          pick = "grub";
          totalWorkers++;
        } else if (hasBroodLair && fireflies < 1 && canTrain("firefly")) {
          pick = "firefly";
        } else if (hasBroodLair && scarabs < 5 && scarabs * 3 <= mantids + spitters && canTrain("scarab")) {
          pick = "scarab";
        } else if (hasBroodLair && wasps < 8 && canTrain("wasp")) {
          pick = "wasp";
        } else if (spitters * 2 < mantids + 2 && canTrain("spitter")) {
          pick = "spitter";
        } else if (canTrain("mantid")) {
          pick = "mantid";
        } else if (canTrain("spitter")) {
          pick = "spitter";
        }
        if (!pick) break;
        const def = ctx.data.unit(pick);
        h.train(pick);
        minerals -= def.minerals;
        gas -= def.gas;
        eggsLeft--;
      }
    }
    if (!army.length) return;
    const armySupply = army.reduce((acc, u) => acc + (ctx.data.unit(u.type)?.supply ?? 1), 0);
    const raiders = ctx.enemies.filter((e) => !e.isBuilding && ctx.buildings.some((b) => dist(b, e) < 14));
    const rally = {
      x: ctx.math.clamp(home.x + (foeStart.x - home.x) / (dist(home, foeStart) || 1) * 8, 2, ctx.map.width - 2),
      y: ctx.math.clamp(home.y + (foeStart.y - home.y) / (dist(home, foeStart) || 1) * 8, 2, ctx.map.height - 2)
    };
    if (raiders.length > 0) {
      mem.goal = ctx.math.centroid(raiders) ?? home;
    } else {
      if (mem.state !== "raid" && armySupply >= 20) mem.state = "raid";
      else if (mem.state === "raid" && armySupply < 7) mem.state = "gather";
      if (mem.state === "raid") {
        const cur = mem.goal;
        const cleared = cur && army.some((u) => dist(u, cur) < 6) && !ctx.enemies.some((e) => dist(e, cur) < 10);
        if (!cur || cleared || ctx.tick - (mem.goalAt ?? 0) > 1200) {
          if (cur && cleared) {
            for (const k in seen) if (dist(seen[k], cur) < 10) delete seen[k];
          }
          const targets = Object.values(seen);
          const pick = targets.sort((a, b) => a.hall === b.hall ? dist(home, a) - dist(home, b) : a.hall ? -1 : 1)[0] ?? ctx.map.enemyStarts.find((b) => !ctx.map.explored(b.tx, b.ty)) ?? ctx.rng.pick(ctx.map.bases.filter((b) => dist(b, home) > 20)) ?? foeStart;
          mem.goal = pick;
          mem.goalAt = ctx.tick;
        }
      } else {
        mem.goal = rally;
      }
    }
    const dest = mem.goal ?? rally;
    const movers = [];
    for (const u of army) {
      const nearFoe = ctx.math.nearest(u, ctx.enemies);
      if (u.type === "scarab" && nearFoe && !nearFoe.air && dist(u, nearFoe) <= 6.5 && !u.stunned && !(u.cooldowns["bile"] ?? 0)) {
        u.cast("bile", { x: nearFoe.x, y: nearFoe.y });
        continue;
      }
      if (u.type === "wasp" && nearFoe && dist(u, nearFoe) <= 5.5 && !u.stunned && !(u.cooldowns["dart"] ?? 0)) {
        u.cast("dart");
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
