// ../../../../tmp/sim-bot/viper-brood/index.ts
import { defineBot } from "@slopwar/api";
var index_default = defineBot({
  id: "viper-brood",
  name: "Viper Brood",
  desc: "Acid Termites, burrowed Antlions and Rhinos",
  race: "bugs",
  avatar: "antlion",
  onStep(ctx) {
    const mem = ctx.memory;
    const me = ctx.me;
    const { dist } = ctx.math;
    const workers = ctx.units.filter((u) => u.type === "grub" && !u.inside && !u.morphingTo);
    const army = ctx.units.filter((u) => !u.worker && !u.inside && !u.morphingTo);
    const halls = ctx.buildings.filter((b) => b.type === "hive-heart" || b.type === "brood-lair" || b.type === "queen-hive");
    const readyHalls = halls.filter((b) => b.built);
    const home = halls[0] ?? me.startPos;
    const foeStart = ctx.map.enemyStarts[0] ?? home;
    let minerals = me.minerals;
    let gas = me.gas;
    let sup = me.supplyUsed;
    const has = (t) => ctx.buildings.filter((b) => b.type === t).length + workers.filter((w) => w.order.kind === "build" && w.order.buildType === t).length;
    const hatching = (t) => ctx.eggs.filter((e) => e.hatching === t).length;
    const heading = (u, kind, p, slack) => u.order.kind === kind && u.order.x !== void 0 && u.order.y !== void 0 && dist({ x: u.order.x, y: u.order.y }, p) < slack;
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
    const seen = mem.seen ?? (mem.seen = {});
    for (const e of ctx.enemies) {
      if (!e.isBuilding) continue;
      const d = ctx.data.building(e.type, e.race);
      seen[String(e.id)] = { x: e.x, y: e.y, hall: d?.role === "townhall", guns: (d?.weapons.length ?? 0) > 0 };
    }
    for (const ev of ctx.events) if (ev.kind === "enemyKilled" && ev.isBuilding) delete seen[String(ev.id)];
    for (const k in seen) {
      const s = seen[k];
      if (ctx.map.visible(Math.floor(s.x), Math.floor(s.y)) && !ctx.enemies.some((e) => String(e.id) === k)) delete seen[k];
    }
    const refused = mem.refused ?? (mem.refused = {});
    const skip = mem.skip ?? (mem.skip = {});
    for (const err of ctx.lastErrors) {
      if (err.command === "build") {
        const m = /'build ([a-z0-9-]+)'/.exec(err.message);
        if (m?.[1]) refused[m[1]] = ctx.tick + 120;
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
    const vats = ctx.resources.filter((r) => r.kind === "refinery" && r.owner === me.index && r.amount > 0 && ctx.buildings.some((b) => b.id === r.id && b.built));
    const onVat = /* @__PURE__ */ new Map();
    for (const w of workers) {
      const t = w.order.kind === "gather" ? w.order.targetId : void 0;
      if (t !== void 0 && vats.some((v) => v.id === t)) onVat.set(t, (onVat.get(t) ?? 0) + 1);
    }
    const gasCap = gas > 450 ? 1 : gas > 200 ? 2 : 3;
    for (const w of workers) {
      if (!w.idle || w.order.kind === "build") continue;
      if (w.carrying) {
        w.returnCargo();
        continue;
      }
      const needVat = vats.find((v) => (onVat.get(v.id) ?? 0) < gasCap);
      if (needVat && gas < minerals * 0.85) {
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
      })() : ctx.map.findPlacement(type, anchor, 20);
      if (!tile) return false;
      w.build(type, tile);
      minerals -= def.minerals;
      gas -= def.gas;
      return true;
    };
    const pendingPods = workers.filter((w) => w.order.kind === "build" && w.order.buildType === "larva-pod").length + ctx.buildings.filter((b) => b.type === "larva-pod" && !b.built).length;
    if (me.supplyMax < 200 && sup + 4 >= me.supplyMax + pendingPods * 8) place("larva-pod");
    if (has("termite-mound") < 1 && workers.length >= 9) place("termite-mound");
    if (has("mantid-den") < 1 && workers.length >= 11) place("mantid-den");
    if (has("termite-mound") >= 1 && has("nectar-vat") < 1 && workers.length >= 12) {
      if (ctx.resources.some((r) => r.kind === "geyser" && !r.hasRefinery && readyHalls.some((h) => dist(h, r) < 10))) {
        place("nectar-vat");
      }
    }
    const wantedBases = sup >= 50 ? 3 : workers.length >= 13 ? 2 : 1;
    if (halls.length < wantedBases && minerals >= 400 && !workers.some((w) => w.order.kind === "build" && w.order.buildType === "hive-heart")) {
      const cand = ctx.map.bases.filter((b) => !halls.some((h) => dist(h, b) < 8) && (skip[`${b.tx},${b.ty}`] ?? 0) <= ctx.tick).sort((a, b) => dist(home, a) - dist(home, b))[0];
      const w = freeWorker();
      if (cand && w) {
        const spot = ctx.map.canPlace("hive-heart", cand.tx, cand.ty) ? { x: cand.tx, y: cand.ty } : ctx.map.findPlacement("hive-heart", cand, 3);
        if (spot) {
          w.build("hive-heart", spot);
          mem.tried = { tx: cand.tx, ty: cand.ty };
          minerals -= 400;
        }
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
    if (hasBroodLair && has("sand-pit") < 1) place("sand-pit");
    if (hasBroodLair && has("wasp-spire") < 1 && sup >= 28) place("wasp-spire");
    if (hasBroodLair && has("nectar-vat") < Math.min(3, readyHalls.length)) {
      if (ctx.resources.some((r) => r.kind === "geyser" && !r.hasRefinery && readyHalls.some((h) => dist(h, r) < 10))) {
        place("nectar-vat");
      }
    }
    if (hasBroodLair && has("sand-pit") >= 1 && !hasQueenHive && !morphingHall && sup >= 44 && minerals >= 200 && gas >= 150) {
      const bl = readyHalls.find((b) => b.type === "brood-lair" && b.queue.length === 0);
      if (bl && bl.type === "brood-lair") {
        bl.morph("queen-hive");
        minerals -= 200;
        gas -= 150;
      }
    }
    if (hasQueenHive && has("beetle-cavern") < 1) place("beetle-cavern");
    const totalEggs = readyHalls.reduce((s, h) => s + h.eggs, 0);
    if (minerals > 450 && totalEggs <= 2 && halls.length < 4 && !workers.some((w) => w.order.kind === "build" && w.order.buildType === "hive-heart")) {
      place("hive-heart", home);
    }
    if (!mem.scouted && has("termite-mound") >= 1 && ctx.map.enemyStarts.length > 0) {
      const s = army.find((u) => u.type === "spitter") ?? freeWorker();
      if (s) {
        mem.scouted = true;
        s.move(ctx.map.enemyStarts[0]);
      }
    }
    const learned = (r) => me.upgrades.includes(r) || ctx.buildings.some((b) => b.queue.some((q) => q.kind === "research" && q.id === r));
    for (const b of ctx.buildings) {
      if (!b.built || b.queue.length > 0) continue;
      if (b.type === "termite-mound" && !learned("grooved-fangs") && minerals >= 100 && gas >= 100) {
        b.research("grooved-fangs");
        minerals -= 100;
        gas -= 100;
      } else if (b.type === "mantid-den" && !learned("rapid-chitin") && sup >= 30 && minerals >= 100 && gas >= 100) {
        b.research("rapid-chitin");
        minerals -= 100;
        gas -= 100;
      } else if (b.type === "beetle-cavern" && !learned("plating-molt") && minerals >= 150 && gas >= 150) {
        b.research("plating-molt");
        minerals -= 150;
        gas -= 150;
      }
    }
    if (hasQueenHive) {
      const waspDef = ctx.data.unit("wasp");
      const dragDef = ctx.data.unit("dragonfly");
      const diffM = (dragDef?.minerals ?? 150) - (waspDef?.minerals ?? 100);
      const diffG = (dragDef?.gas ?? 100) - (waspDef?.gas ?? 50);
      const diffS = (dragDef?.supply ?? 3) - (waspDef?.supply ?? 2);
      for (const u of army) {
        if (u.type === "wasp" && minerals >= diffM && gas >= diffG && sup + diffS <= me.supplyMax) {
          u.morph("dragonfly");
          minerals -= Math.max(0, diffM);
          gas -= Math.max(0, diffG);
          sup += Math.max(0, diffS);
          break;
        }
      }
    }
    const wantWorkers = Math.min(44, readyHalls.length * 16);
    let totalWorkers = workers.length + hatching("grub");
    const canTrain = (id) => {
      const def = ctx.data.unit(id);
      if (!def || !def.trainable) return null;
      if (!def.requires.every((r) => (me.tech[r] ?? 0) > 0)) return null;
      if (minerals < def.minerals || gas < def.gas || sup + def.supply > me.supplyMax) return null;
      return def;
    };
    const spitters = army.filter((u) => u.type === "spitter").length + hatching("spitter");
    const mantids = army.filter((u) => u.type === "mantid").length + hatching("mantid");
    const scarabs = army.filter((u) => u.type === "scarab").length + hatching("scarab");
    const antlions = army.filter((u) => u.type === "antlion").length + hatching("antlion");
    const wasps = army.filter((u) => u.type === "wasp" || u.type === "dragonfly").length + hatching("wasp");
    const rhinos = army.filter((u) => u.type === "rhino").length + hatching("rhino");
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
        } else if (hasQueenHive && rhinos < 4 && canTrain("rhino")) {
          pick = "rhino";
        } else if (hasBroodLair && antlions < 4 && antlions * 3 <= spitters + 2 && canTrain("antlion")) {
          pick = "antlion";
        } else if (hasBroodLair && scarabs < 5 && scarabs * 2 <= spitters + 2 && canTrain("scarab")) {
          pick = "scarab";
        } else if (hasBroodLair && wasps < 4 && canTrain("wasp")) {
          pick = "wasp";
        } else if (mantids < 8 && mantids <= spitters && canTrain("mantid")) {
          pick = "mantid";
        } else if (canTrain("spitter")) {
          pick = "spitter";
        } else if (canTrain("mantid")) {
          pick = "mantid";
        }
        if (!pick) break;
        const def = ctx.data.unit(pick);
        h.train(pick);
        minerals -= def.minerals;
        gas -= def.gas;
        sup += def.supply;
        eggsLeft--;
      }
    }
    if (!army.length) return;
    const unitRange = (e, air) => {
      const d = e.isBuilding ? ctx.data.building(e.type, e.race) : ctx.data.unit(e.type, e.race);
      let r = -1;
      for (const w of d?.weapons ?? []) if (w.targets === "both" || w.targets === "air" === air) r = Math.max(r, w.range);
      return r;
    };
    const worth = (e, bld) => {
      const d = bld ? ctx.data.building(e.type, e.race) : ctx.data.unit(e.type, e.race);
      return d ? d.minerals + d.gas * 1.5 : 100;
    };
    const fighters = ctx.enemies.filter((e) => !e.worker && (e.isBuilding ? e.built : true));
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
    const defendersNeeded = ctx.enemies.filter((e) => !e.isBuilding && ctx.buildings.some((b) => dist(b, e) < 12));
    const guard = ctx.math.centroid(defendersNeeded);
    const ground = army.filter((u) => !u.air);
    const body = ground.length ? ground : army;
    const median = (xs) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
    const center = { x: median(body.map((u) => u.x)), y: median(body.map((u) => u.y)) };
    let theirs = 0;
    for (const e of ctx.math.inRange(center, fighters, 13)) theirs += worth(e, e.isBuilding) * (e.isBuilding ? 1.5 : 1);
    const hc = ctx.math.centroid(halls) ?? home;
    const hd = dist(hc, foeStart) || 1;
    const rally = walk({ x: hc.x + (foeStart.x - hc.x) / hd * 5, y: hc.y + (foeStart.y - hc.y) / hd * 5 }) ?? home;
    let goal = null;
    if (guard) {
      goal = guard;
      mem.state = "gather";
    } else {
      if (mem.state === "attack" && theirs > ours * 1.6) {
        mem.state = "gather";
        mem.backAt = ctx.tick;
      }
      const readyToPush = army.length >= 13 && sup >= 40 && ctx.tick - (mem.backAt ?? -1e9) > 350 && (ours >= foeV * 1.05 || sup >= 95);
      if (mem.state !== "attack" && readyToPush) mem.state = "attack";
      if (mem.state !== "attack") {
        mem.goal = void 0;
      } else {
        const cur = mem.goal;
        const cleared = cur && dist(center, cur) < 6 && !ctx.enemies.some((e) => dist(e, cur) < 10);
        if (!cur || cleared || ctx.tick - (mem.goalAt ?? 0) > 1200) {
          if (cur && cleared) {
            for (const k in seen) if (dist(seen[k], cur) < 10) delete seen[k];
          }
          let best = null;
          let bestD = 1e9;
          for (const k in seen) {
            const s = seen[k];
            const d = dist(center, s) - (s.hall ? 15 : 0);
            if (d < bestD) {
              bestD = d;
              best = s;
            }
          }
          const unseen = ctx.map.bases.filter((b) => !ctx.map.visible(Math.floor(b.x), Math.floor(b.y)) && dist(b, home) > 20);
          const pick = best ?? ctx.map.enemyStarts.find((b) => !ctx.map.explored(b.tx, b.ty)) ?? ctx.rng.pick(unseen) ?? foeStart;
          mem.goal = walk(pick) ?? foeStart;
          mem.goalAt = ctx.tick;
        }
        goal = mem.goal ?? foeStart;
      }
    }
    const dest = walk(goal ?? rally) ?? rally;
    const marching = [];
    for (const u of army) {
      const nearFoe = ctx.math.nearest(u, ctx.enemies.filter((e) => dist(u, e) < 12));
      if (u.type === "scarab") {
        if (nearFoe && !nearFoe.air && dist(u, nearFoe) <= 6.5 && !u.stunned && !(u.cooldowns["bile"] ?? 0)) {
          u.cast("bile", nearFoe);
          continue;
        }
      } else if (u.type === "antlion") {
        const enemyInBurrowRange = ctx.enemies.some((e) => !e.air && dist(u, e) <= 5.3);
        const enemyClose = ctx.enemies.some((e) => !e.air && dist(u, e) <= 7);
        if (u.mode !== "burrowed" && enemyInBurrowRange) {
          u.cast("burrow");
          continue;
        }
        if (u.mode === "burrowed" && !enemyClose) {
          u.cast("unburrow");
          continue;
        }
        if (u.mode === "burrowed") {
          if (nearFoe && !nearFoe.air && dist(u, nearFoe) <= 5.5 && u.order.targetId !== nearFoe.id) u.attack(nearFoe);
          continue;
        }
      } else if (u.type === "wasp") {
        if (nearFoe && dist(u, nearFoe) > 3.5 && dist(u, nearFoe) < 9 && !(u.cooldowns["dart"] ?? 0)) {
          u.cast("dart");
          continue;
        }
      } else if (u.type === "dragonfly") {
        const big = ctx.enemies.find((e) => !e.isBuilding && dist(u, e) <= 5 && e.maxHp >= 150);
        if (big && !u.stunned && !(u.cooldowns["siphon"] ?? 0)) {
          u.cast("siphon", big);
          continue;
        }
      } else if (u.type === "rhino") {
        const clustered = ctx.enemies.filter((e) => !e.isBuilding && !e.air && dist(u, e) <= 2.2).length;
        if (clustered >= 2 && !u.stunned && !(u.cooldowns["stampede"] ?? 0)) {
          u.cast("stampede");
          continue;
        }
      } else if (u.type === "firefly") {
        const follow = walk(center) ?? rally;
        if (dist(u, follow) > 3 && !heading(u, "move", follow, 2.5)) u.move(follow);
        continue;
      }
      if (u.type === "spitter" && nearFoe && unitRange(nearFoe, false) < 4 && dist(u, nearFoe) < 3.6 && u.weaponCooldown > 0.25) {
        const d = dist(u, nearFoe) || 1;
        const back = walk({ x: u.x + (u.x - nearFoe.x) / d * 2.5, y: u.y + (u.y - nearFoe.y) / d * 2.5 });
        if (back && !heading(u, "move", back, 1.5)) {
          u.move(back);
          continue;
        }
      }
      if (nearFoe && dist(u, nearFoe) <= 9) {
        if (u.order.targetId !== nearFoe.id) u.attack(nearFoe);
      } else if (dist(u, dest) > 4 && (u.idle || u.order.kind === "amove" && ctx.tick % 40 === 0)) {
        marching.push(u);
      }
    }
    if (marching.length) ctx.act.amove(marching, dest);
  }
});
export {
  index_default as default
};
