// .tmp-sim/iron-beagle/bots/forge-pack/index.ts
import { defineBot } from "@slopwar/api";
var index_default = defineBot({
  id: "forge-pack",
  name: "Forge Pack",
  desc: "Blaze Riders, Trackers and Thunderpaw mech push",
  race: "bears",
  avatar: "tracker",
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
    const refused = mem.refused ?? (mem.refused = {});
    for (const err of ctx.lastErrors) {
      if (err.code === "SW8008") {
        const m = /'build ([a-z0-9-]+)'/.exec(err.message);
        if (m) refused[m[1]] = ctx.tick + 40;
      }
    }
    const seen = mem.seen ?? (mem.seen = {});
    for (const e of ctx.enemies) {
      if (!e.isBuilding) continue;
      const d = ctx.data.building(e.type, e.race);
      seen[String(e.id)] = { x: e.x, y: e.y, hall: d?.role === "townhall" };
    }
    for (const ev of ctx.events) if (ev.kind === "enemyKilled" && ev.isBuilding) delete seen[String(ev.id)];
    for (const k in seen) {
      const s = seen[k];
      if (ctx.map.visible(Math.floor(s.x), Math.floor(s.y)) && !ctx.enemies.some((e) => String(e.id) === k)) {
        delete seen[k];
      }
    }
    for (const b of ctx.buildings) {
      if (b.built) continue;
      if (workers.some((w2) => (w2.order.kind === "construct" || w2.order.kind === "build") && w2.order.targetId === b.id)) continue;
      const w = ctx.math.nearest(b, workers.filter((x) => !busyWorker(x)));
      if (w) w.repair(b);
    }
    const hurtMech = army.filter((u) => u.attributes.includes("mech") && u.hp < u.maxHp * 0.7 && dist(u, home) < 20);
    const hurtBld = ctx.buildings.filter((b) => b.built && b.hp < b.maxHp * 0.8);
    const repairTarget = hurtMech[0] ?? hurtBld[0];
    if (repairTarget && !workers.some((w) => w.order.kind === "repair")) {
      const w = ctx.math.nearest(repairTarget, workers.filter((x) => !busyWorker(x)));
      if (w) w.repair(repairTarget);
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
      if (t !== void 0 && patches.has(t)) {
        onPatch.set(t, (onPatch.get(t) ?? 0) + 1);
        onHall.set(patches.get(t), (onHall.get(patches.get(t)) ?? 0) + 1);
      }
    }
    const mine = (w) => {
      const open = readyHalls.filter((h2) => (onHall.get(h2.id) ?? 0) < (fieldOf.get(h2.id)?.length ?? 0) * 2);
      const h = ctx.math.nearest(w, open.length ? open : readyHalls);
      if (!h) return;
      let best;
      for (const id of fieldOf.get(h.id) ?? []) {
        if (best === void 0 || (onPatch.get(id) ?? 0) < (onPatch.get(best) ?? 0)) best = id;
      }
      const res = ctx.resources.find((r) => r.id === best) ?? ctx.math.nearest(w, ctx.resources.filter((r) => r.kind === "mineral" && r.amount > 0));
      if (res) {
        w.gather(res);
        if (best !== void 0) {
          onPatch.set(best, (onPatch.get(best) ?? 0) + 1);
          onHall.set(h.id, (onHall.get(h.id) ?? 0) + 1);
        }
      }
    };
    for (const w of workers) if (w.idle) mine(w);
    const refineries = ctx.resources.filter((r) => r.kind === "refinery" && r.owner === me.index && r.amount > 0);
    const gasWorkers = workers.filter((w) => {
      const t = w.order.kind === "gather" ? ctx.resources.find((r) => r.id === w.order.targetId) : void 0;
      return t?.kind === "refinery";
    }).length;
    if (refineries.length && gasWorkers < Math.min(refineries.length * 3, Math.floor(workers.length / 3))) {
      const g = refineries[0];
      const w = workers.find((x) => !busyWorker(x) && x.order.kind !== "return");
      if (w) w.gather(g);
    }
    const totalWorkers = ctx.units.filter((u) => u.type === "hardhat").length;
    for (const h of readyHalls) {
      if (h.queue.length === 0 && totalWorkers < Math.min(38, readyHalls.length * 16) && minerals >= 50 && sup + 1 <= me.supplyMax) {
        h.train("hardhat");
        minerals -= 50;
      }
    }
    const freeW = () => workers.find((w) => !busyWorker(w) && w.order.kind !== "return");
    const tryBuild = (type, near) => {
      if ((refused[type] ?? 0) > ctx.tick) return false;
      const w = freeW();
      if (!w) return false;
      const spot = ctx.map.findPlacement(type, near);
      if (!spot) return false;
      w.build(type, spot);
      return true;
    };
    const larderDef = ctx.data.building("larder");
    const bunkDef = ctx.data.building("bunkhouse");
    const refDef = ctx.data.building("refinery");
    const steamDef = ctx.data.building("steamworks");
    const armoryDef = ctx.data.building("armory");
    const workDef = ctx.data.building("workshop");
    const labDef = ctx.data.building("science-lab");
    const hallDef = ctx.data.building("grand-lodge");
    const pendingLarders = workers.filter((w) => w.order.kind === "build" && w.order.buildType === "larder").length + ctx.buildings.filter((b) => b.type === "larder" && !b.built).length;
    if (me.supplyMax < 160 && me.supplyUsed + 4 >= me.supplyMax + pendingLarders * 8 && larderDef && minerals >= larderDef.minerals) {
      if (tryBuild("larder", home)) minerals -= larderDef.minerals;
    }
    const hasLarder = ctx.buildings.some((b) => b.type === "larder" && b.built);
    const hasBunk = ctx.buildings.some((b) => b.type === "bunkhouse" && b.built);
    const hasSteam = ctx.buildings.some((b) => b.type === "steamworks" && b.built);
    const hasArmory = ctx.buildings.some((b) => b.type === "armory" && b.built);
    const hasWorkshop = ctx.buildings.some((b) => b.type === "workshop" && b.built);
    const hasLab = ctx.buildings.some((b) => b.type === "science-lab" && b.built);
    if (hasLarder && has("bunkhouse") < 1 && bunkDef && minerals >= bunkDef.minerals) {
      if (tryBuild("bunkhouse", home)) minerals -= bunkDef.minerals;
    }
    if (has("bunkhouse") >= 1 && has("refinery") < Math.min(2, readyHalls.length * 2) && refDef && minerals >= refDef.minerals) {
      const geyser = ctx.resources.find((r) => r.kind === "geyser" && !r.hasRefinery && r.amount > 0 && readyHalls.some((h) => dist(h, r) < 12));
      const w = freeW();
      if (geyser && w) {
        w.build("refinery", { x: geyser.tx, y: geyser.ty });
        minerals -= refDef.minerals;
      }
    }
    if (hasBunk && has("steamworks") < 2 && steamDef && minerals >= steamDef.minerals && gas >= steamDef.gas) {
      if (tryBuild("steamworks", home)) {
        minerals -= steamDef.minerals;
        gas -= steamDef.gas;
      }
    }
    if (hasBunk && has("workshop") < 1 && workDef && minerals >= workDef.minerals && gas >= workDef.gas && workers.length >= 14) {
      if (tryBuild("workshop", home)) {
        minerals -= workDef.minerals;
        gas -= workDef.gas;
      }
    }
    if (hasSteam && has("armory") < 1 && armoryDef && minerals >= armoryDef.minerals && gas >= armoryDef.gas) {
      if (tryBuild("armory", home)) {
        minerals -= armoryDef.minerals;
        gas -= armoryDef.gas;
      }
    }
    if (hasArmory && has("science-lab") < 1 && labDef && minerals >= labDef.minerals && gas >= labDef.gas && halls.length >= 2) {
      if (tryBuild("science-lab", home)) {
        minerals -= labDef.minerals;
        gas -= labDef.gas;
      }
    }
    if (halls.length < 3 && (hasSteam || workers.length >= 16) && hallDef && minerals >= hallDef.minerals && (refused["grand-lodge"] ?? 0) <= ctx.tick) {
      const freeBase = ctx.map.bases.filter((b) => !halls.some((h) => dist(h, b) < 8) && !workers.some((w2) => w2.order.kind === "build" && w2.order.buildType === "grand-lodge")).sort((a, b) => dist(home, a) - dist(home, b))[0];
      const w = freeW();
      if (freeBase && w) {
        const spot = ctx.map.findPlacement("grand-lodge", freeBase);
        if (spot) {
          w.build("grand-lodge", spot);
          minerals -= hallDef.minerals;
        }
      }
    }
    for (const b of ctx.buildings) {
      if (!b.built || b.queue.length > 0) continue;
      if (b.type === "workshop") {
        if (!me.upgrades.includes("long-scopes") && minerals >= 100 && gas >= 100) {
          b.research("long-scopes");
          minerals -= 100;
          gas -= 100;
        } else if (!me.upgrades.includes("thick-fur") && hasArmory && minerals >= 150 && gas >= 150) {
          b.research("thick-fur");
          minerals -= 150;
          gas -= 150;
        }
      }
    }
    if (!mem.scouted && workers.length >= 13) {
      const s = freeW();
      if (s) {
        mem.scouted = true;
        s.move(foeStart);
      }
    }
    const rangers = army.filter((u) => u.type === "ranger").length;
    const riders = army.filter((u) => u.type === "blaze-rider").length;
    const trackers = army.filter((u) => u.type === "tracker").length;
    const grizzlies = army.filter((u) => u.type === "grizzly").length;
    for (const b of ctx.buildings) {
      if (!b.built || b.queue.length > 0) continue;
      if (b.type === "steamworks") {
        const tp = ctx.data.unit("thunderpaw");
        const tr = ctx.data.unit("tracker");
        const br = ctx.data.unit("blaze-rider");
        if (hasLab && tp && minerals >= tp.minerals && gas >= tp.gas && sup + tp.supply <= me.supplyMax) {
          b.train("thunderpaw");
          minerals -= tp.minerals;
          gas -= tp.gas;
        } else if (hasArmory && tr && trackers <= riders && minerals >= tr.minerals && gas >= tr.gas && sup + tr.supply <= me.supplyMax) {
          b.train("tracker");
          minerals -= tr.minerals;
          gas -= tr.gas;
        } else if (br && minerals >= br.minerals && gas >= br.gas && sup + br.supply <= me.supplyMax) {
          b.train("blaze-rider");
          minerals -= br.minerals;
          gas -= br.gas;
        }
      } else if (b.type === "bunkhouse") {
        const rg = ctx.data.unit("ranger");
        const gz = ctx.data.unit("grizzly");
        const hm = ctx.data.unit("honey-medic");
        if (hasWorkshop && hm && army.filter((u) => u.type === "honey-medic").length < 3 && rangers >= 4 && minerals >= hm.minerals && gas >= hm.gas && sup + hm.supply <= me.supplyMax) {
          b.train("honey-medic");
          minerals -= hm.minerals;
          gas -= hm.gas;
        } else if (hasArmory && gz && grizzlies < 5 && rangers >= 6 && minerals >= gz.minerals && gas >= gz.gas && sup + gz.supply <= me.supplyMax) {
          b.train("grizzly");
          minerals -= gz.minerals;
          gas -= gz.gas;
        } else if (rg && rangers < 12 && minerals >= rg.minerals && gas >= rg.gas && sup + rg.supply <= me.supplyMax) {
          b.train("ranger");
          minerals -= rg.minerals;
          gas -= rg.gas;
        }
      }
    }
    if (!army.length) return;
    const armySupply = army.reduce((acc, u) => acc + (ctx.data.unit(u.type)?.supply ?? 1), 0);
    const raiders = ctx.enemies.filter((e) => !e.isBuilding && ctx.buildings.some((b) => dist(b, e) < 14));
    const dirLen = dist(home, foeStart) || 1;
    const rally = walk({
      x: home.x + (foeStart.x - home.x) / dirLen * 9,
      y: home.y + (foeStart.y - home.y) / dirLen * 9
    }) ?? home;
    if (raiders.length > 0) {
      mem.goal = ctx.math.centroid(raiders) ?? home;
    } else {
      if (mem.state !== "push" && armySupply >= 22) mem.state = "push";
      else if (mem.state === "push" && armySupply < 6) mem.state = "gather";
      if (mem.state === "push") {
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
    const movers = [];
    for (const u of army) {
      const nearFoe = ctx.math.nearest(u, ctx.enemies);
      if (u.type === "tracker" && nearFoe && dist(u, nearFoe) <= 7 && !u.stunned && !(u.cooldowns["lock-on"] ?? 0) && nearFoe.hp >= 60) {
        u.cast("lock-on", nearFoe);
        continue;
      }
      if (u.type === "thunderpaw" && nearFoe && nearFoe.air && !(u.cooldowns["harpoon"] ?? 0) && u.mode !== "harpoon" && nearFoe.maxHp >= 200) {
        u.cast("harpoon");
        continue;
      }
      if (dist(u, dest) > 5 && (u.idle || !heading(u, "amove", dest, 5) && ctx.tick % 36 === 0)) {
        movers.push(u);
      }
    }
    if (movers.length) ctx.act.amove(movers, dest);
  }
});
export {
  index_default as default
};
