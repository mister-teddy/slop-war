// users/copper-moth/bots/timber-blitz/index.ts
import { defineBot } from "@slopwar/api";
var index_default = defineBot({
  id: "timber-blitz",
  name: "Timber Blitz",
  desc: "Rangers, Medics and Kodiak siege",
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
      if (!e.isBuilding) continue;
      const d = ctx.data.building(e.type, e.race);
      seen[String(e.id)] = { x: e.x, y: e.y, hall: d?.role === "townhall" };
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
    for (const w of workers) {
      const t = w.order.kind === "gather" ? w.order.targetId : void 0;
      if (t !== void 0 && patches.has(t)) onPatch.set(t, (onPatch.get(t) ?? 0) + 1);
    }
    const mine = (w) => {
      const h = ctx.math.nearest(w, readyHalls);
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
      w.gather(best);
    };
    const refs = ctx.resources.filter(
      (r) => r.kind === "refinery" && r.owner === me.index && r.amount > 0 && ctx.buildings.some((b) => b.id === r.id && b.built)
    );
    const gasPer = gas > 400 ? 1 : 3;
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
    const damaged = ctx.buildings.find((b) => !b.built && !workers.some((w) => w.order.targetId === b.id && busyWorker(w)));
    if (damaged) {
      const fixer = workers.find((w) => !busyWorker(w) && w.id !== mem.walker && !w.carrying);
      if (fixer) fixer.repair(damaged);
    }
    const hurtMech = ctx.units.find((u) => u.hp < u.maxHp * 0.7 && u.attributes.includes("mech") && dist(u, home) < 20);
    if (hurtMech) {
      const fixer = workers.find((w) => !busyWorker(w) && w.id !== mem.walker && !w.carrying && w.idle);
      if (fixer) fixer.repair(hurtMech);
    }
    for (const w of workers) {
      if (w.idle && w.id !== mem.walker && !busyWorker(w)) mine(w);
    }
    let patchCount = 0;
    for (const h of readyHalls) patchCount += fieldOf.get(h.id)?.length ?? 0;
    const wantWorkers = Math.min(36, Math.max(18, patchCount * 2 + refs.length * 3 + 2));
    for (const h of readyHalls) {
      if (h.queue.length === 0 && workers.length < wantWorkers && minerals >= 50 && sup < me.supplyMax) {
        h.train("hardhat");
        minerals -= 50;
      }
    }
    const refused = mem.refused ?? (mem.refused = {});
    for (const e of ctx.lastErrors) {
      const m = e.command === "build" ? /'build ([a-z-]+)'/.exec(e.message) : null;
      if (m) refused[m[1]] = ctx.tick + 60;
    }
    const field = ctx.resources.filter((r) => r.kind !== "refinery" && dist(r, home) < 10);
    const fc = ctx.math.centroid(field) ?? { x: home.x, y: home.y + 1 };
    const away = dist(home, fc) || 1;
    const yard = { x: home.x + (home.x - fc.x) / away * 6, y: home.y + (home.y - fc.y) / away * 6 };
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
    const builder = () => workers.find((w) => !busyWorker(w) && w.id !== mem.walker && !w.carrying && w.order.kind === "gather") ?? workers.find((w) => !busyWorker(w) && w.id !== mem.walker);
    const place = (t, near) => {
      const d = ctx.data.building(t);
      if (!d || minerals < d.minerals || gas < d.gas || (refused[t] ?? 0) > ctx.tick) return false;
      const w = builder();
      const anchors = near ? [near] : t === "refinery" ? [home, ...readyHalls] : [yard, home, ...readyHalls];
      let spot = null;
      for (const a of anchors) {
        if (spot = t === "refinery" ? ctx.map.findPlacement(t, a, 12) : roomy(t, d.size, a)) break;
      }
      if (!w || !spot) return false;
      w.build(t, spot);
      minerals -= d.minerals;
      gas -= d.gas;
      return true;
    };
    const lardersInFlight = ctx.buildings.filter((b) => b.type === "larder" && !b.built).length + workers.filter((w) => w.order.buildType === "larder").length;
    if (me.supplyMax < 200 && me.supplyMax - sup <= 4 + has("bunkhouse") && lardersInFlight < 2) {
      place("larder");
    }
    const hallsWanted = sup >= 70 ? 3 : sup >= 30 ? 2 : 1;
    const skip = mem.skip ?? (mem.skip = {});
    if (mem.tried) {
      const t = mem.tried;
      mem.tried = void 0;
      const accepted = workers.some((w) => w.order.buildType === "grand-lodge") || halls.some((h) => dist(h, t) < 8);
      if (!accepted) skip[`${t.tx},${t.ty}`] = ctx.tick + 2400;
    }
    if (halls.length < hallsWanted && !workers.some((w) => w.order.buildType === "grand-lodge") && minerals >= 400) {
      const taken = (b) => ctx.buildings.some((x) => dist(x, b) < 8) || Object.values(seen).some((x) => dist(x, b) < 8);
      const open = ctx.map.bases.filter(
        (b) => !taken(b) && (skip[`${b.tx},${b.ty}`] ?? -1) < ctx.tick && (!ctx.map.explored(b.tx, b.ty) || ctx.map.canPlace("grand-lodge", b.tx, b.ty))
      );
      const base = open.sort((a, b) => (ctx.map.pathDistance(home, a) ?? 1e9) - (ctx.map.pathDistance(home, b) ?? 1e9))[0];
      const w = workers.find((x) => x.id === mem.walker) ?? builder();
      if (base && w) {
        mem.walker = w.id;
        if (ctx.map.explored(base.tx, base.ty) && ctx.map.canPlace("grand-lodge", base.tx, base.ty)) {
          w.build("grand-lodge", { x: base.tx, y: base.ty });
          mem.tried = { tx: base.tx, ty: base.ty, x: base.x, y: base.y };
          minerals -= 400;
        } else if (w.order.kind !== "move" && dist(w, base) > 3) {
          const to = walk(base);
          if (to) w.move(to);
        }
      }
    }
    const hasLarder = ctx.buildings.some((b) => b.type === "larder" && b.built);
    const hasBunk = ctx.buildings.some((b) => b.type === "bunkhouse" && b.built);
    const hasArmory = ctx.buildings.some((b) => b.type === "armory" && b.built);
    const hasWorkshop = ctx.buildings.some((b) => b.type === "workshop" && b.built);
    if (hasLarder && has("bunkhouse") < 1) place("bunkhouse");
    if (has("bunkhouse") >= 1 && has("refinery") < 1) {
      if (ctx.resources.some((r) => r.kind === "geyser" && readyHalls.some((h) => dist(h, r) < 10))) place("refinery");
    }
    if (hasBunk && has("workshop") < 1) place("workshop");
    if (hasBunk && has("bunkhouse") < 2) place("bunkhouse");
    if (hasBunk && has("armory") < 1) place("armory");
    if (hasArmory && has("steamworks") < 1) place("steamworks");
    if (sup >= 45 && has("refinery") < Math.min(3, readyHalls.length)) {
      if (ctx.resources.some((r) => r.kind === "geyser" && readyHalls.some((h) => dist(h, r) < 10))) place("refinery");
    }
    if (sup >= 55 && has("steamworks") < 2 && hasArmory) place("steamworks");
    if (sup >= 60 && has("bunkhouse") < 3) place("bunkhouse");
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
        if (!learned("honey-rush") && minerals >= 100 && gas >= 100) {
          b.research("honey-rush");
          minerals -= 100;
          gas -= 100;
        } else if (!learned("long-scopes") && minerals >= 100 && gas >= 100) {
          b.research("long-scopes");
          minerals -= 100;
          gas -= 100;
        }
      } else if (b.type === "armory") {
        if (!learned("steam-plating") && minerals >= 150 && gas >= 150) {
          b.research("steam-plating");
          minerals -= 150;
          gas -= 150;
        }
      }
    }
    const rangers = army.filter((u) => u.type === "ranger").length;
    const medics = army.filter((u) => u.type === "honey-medic").length;
    const kodiaks = army.filter((u) => u.type === "kodiak").length;
    for (const b of ctx.buildings) {
      if (!b.built || b.queue.length > 0) continue;
      if (b.type === "steamworks" && hasArmory) {
        const kd = ctx.data.unit("kodiak");
        if (kd && kodiaks < 8 && minerals >= kd.minerals && gas >= kd.gas && sup + kd.supply <= me.supplyMax) {
          b.train("kodiak");
          minerals -= kd.minerals;
          gas -= kd.gas;
        } else {
          const gr = ctx.data.unit("tracker");
          if (gr && minerals >= gr.minerals && gas >= gr.gas && sup + gr.supply <= me.supplyMax) {
            b.train("tracker");
            minerals -= gr.minerals;
            gas -= gr.gas;
          }
        }
      } else if (b.type === "bunkhouse") {
        const md = ctx.data.unit("honey-medic");
        const rg = ctx.data.unit("ranger");
        const gz = ctx.data.unit("grizzly");
        if (hasWorkshop && md && medics * 4 < rangers && medics < 6 && minerals >= md.minerals && gas >= md.gas && sup + md.supply <= me.supplyMax) {
          b.train("honey-medic");
          minerals -= md.minerals;
          gas -= md.gas;
        } else if (hasArmory && gz && rangers >= 8 && ctx.rng.next() < 0.35 && minerals >= gz.minerals && gas >= gz.gas && sup + gz.supply <= me.supplyMax) {
          b.train("grizzly");
          minerals -= gz.minerals;
          gas -= gz.gas;
        } else if (rg && minerals >= rg.minerals && gas >= rg.gas && sup + rg.supply <= me.supplyMax) {
          b.train("ranger");
          minerals -= rg.minerals;
          gas -= rg.gas;
        }
      }
    }
    if (!army.length) return;
    const armySupply = army.reduce((acc, u) => acc + (ctx.data.unit(u.type)?.supply ?? 1), 0);
    const raiders = ctx.enemies.filter((e) => !e.isBuilding && ctx.buildings.some((b) => dist(b, e) < 14));
    const rally = walk({ x: home.x + (foeStart.x - home.x) / (dist(home, foeStart) || 1) * 9, y: home.y + (foeStart.y - home.y) / (dist(home, foeStart) || 1) * 9 }) ?? home;
    if (raiders.length > 0) {
      mem.goal = ctx.math.centroid(raiders) ?? home;
    } else {
      if (mem.state !== "push" && armySupply >= 26) mem.state = "push";
      else if (mem.state === "push" && armySupply < 8) mem.state = "gather";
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
      if (u.type === "ranger") {
        if (nearFoe && dist(u, nearFoe) <= 7 && me.upgrades.includes("honey-rush") && !u.stunned && !(u.cooldowns["honey-rush"] ?? 0)) {
          u.cast("honey-rush");
          continue;
        }
      } else if (u.type === "kodiak") {
        if (u.morphingTo) continue;
        const dFoe = nearFoe ? dist(u, nearFoe) : 999;
        if (u.mode !== "braced" && nearFoe && !nearFoe.air && dFoe <= 11 && dFoe >= 2.5) {
          u.cast("brace");
          continue;
        }
        if (u.mode === "braced" && (!nearFoe || dFoe > 13 || nearFoe.air)) {
          u.cast("unbrace");
          continue;
        }
        if (u.mode === "braced") continue;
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
