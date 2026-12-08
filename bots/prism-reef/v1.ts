// ../../../../tmp/sim-bot/prism-reef/index.ts
import { defineBot } from "@slopwar/api";
var index_default = defineBot({
  id: "prism-reef",
  name: "Prism Reef",
  desc: "Crabs, Archers and Rays into Hammerhead push",
  race: "fish",
  avatar: "torpedo-ray",
  onStep(ctx) {
    const mem = ctx.memory;
    const me = ctx.me;
    const { dist } = ctx.math;
    const workers = ctx.units.filter((u) => u.type === "shrimp" && !u.inside);
    const army = ctx.units.filter((u) => !u.worker && !u.inside);
    const halls = ctx.buildings.filter((b) => b.type === "throne");
    const readyHalls = halls.filter((b) => b.built);
    const home = halls[0] ?? me.startPos;
    const foeStart = ctx.map.enemyStarts[0] ?? home;
    let minerals = me.minerals;
    let gas = me.gas;
    const sup = me.supplyUsed;
    const has = (t) => ctx.buildings.filter((b) => b.type === t).length + workers.filter((w) => w.order.kind === "build" && w.order.buildType === t).length;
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
    const vents = ctx.resources.filter(
      (r) => r.kind === "refinery" && r.owner === me.index && r.amount > 0 && ctx.buildings.some((b) => b.id === r.id && b.built)
    );
    const gasPer = gas > 450 ? 1 : 3;
    for (const r of vents) {
      const on = workers.filter((w) => w.order.kind === "gather" && w.order.targetId === r.id).length + ctx.units.filter((u) => u.inside === r.id).length;
      if (on > gasPer) {
        for (const w of workers.filter((x) => x.order.kind === "gather" && x.order.targetId === r.id && !x.carrying).slice(0, on - gasPer)) {
          mine(w);
        }
      }
      const free = workers.filter(
        (w) => w.order.kind === "gather" && patches.has(w.order.targetId ?? -1) && !w.carrying && w.id !== mem.walker
      );
      for (let i = on; i < gasPer && free.length; i++) {
        const pick = ctx.math.nearest(r, free);
        free.splice(free.indexOf(pick), 1);
        pick.gather(r);
      }
    }
    for (const w of workers) {
      if (w.idle && w.id !== mem.walker) mine(w);
    }
    let patchCount = 0;
    for (const h of readyHalls) patchCount += fieldOf.get(h.id)?.length ?? 0;
    const wantWorkers = Math.min(38, Math.max(18, patchCount * 2 + vents.length * 3 + 2));
    for (const h of readyHalls) {
      if (h.queue.length === 0 && workers.length < wantWorkers && minerals >= 50 && sup < me.supplyMax) {
        h.train("shrimp");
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
    const builder = () => workers.find((w) => w.order.kind === "gather" && !w.carrying && w.id !== mem.walker) ?? workers.find((w) => w.id !== mem.walker);
    const beacons = ctx.buildings.filter((b) => b.type === "beacon" && b.built);
    const place = (t, near) => {
      const d = ctx.data.building(t);
      if (!d || minerals < d.minerals || gas < d.gas || (refused[t] ?? 0) > ctx.tick) return false;
      const w = builder();
      if (!w) return false;
      const anchors = near ? [near] : t === "vent" ? [home, ...readyHalls] : t === "beacon" ? [yard, home, ...readyHalls] : [...beacons, yard, home];
      let spot = null;
      for (const a of anchors) {
        spot = ctx.map.findPlacement(t, a, 12);
        if (spot) break;
      }
      if (!spot) return false;
      w.build(t, spot);
      minerals -= d.minerals;
      gas -= d.gas;
      return true;
    };
    const beaconsInFlight = ctx.buildings.filter((b) => b.type === "beacon" && !b.built).length + workers.filter((w) => w.order.buildType === "beacon").length;
    if (has("beacon") < 1 || me.supplyMax < 200 && me.supplyMax - sup <= 6 + has("grotto") + has("skyreef") && beaconsInFlight < 2) {
      place("beacon");
    }
    const hallsWanted = sup >= 65 ? 3 : sup >= 28 ? 2 : 1;
    const skip = mem.skip ?? (mem.skip = {});
    if (mem.tried) {
      const t = mem.tried;
      mem.tried = void 0;
      const accepted = workers.some((w) => w.order.buildType === "throne") || halls.some((h) => dist(h, t) < 8);
      if (!accepted) skip[`${t.tx},${t.ty}`] = ctx.tick + 2400;
    }
    if (halls.length < hallsWanted && !workers.some((w) => w.order.buildType === "throne") && minerals >= 400) {
      const taken = (b) => ctx.buildings.some((x) => dist(x, b) < 8) || Object.values(seen).some((x) => dist(x, b) < 8);
      const open = ctx.map.bases.filter(
        (b) => !taken(b) && (skip[`${b.tx},${b.ty}`] ?? -1) < ctx.tick && (!ctx.map.explored(b.tx, b.ty) || ctx.map.canPlace("throne", b.tx, b.ty))
      );
      const base = open.sort((a, b) => dist(home, a) - dist(home, b))[0];
      const w = workers.find((x) => x.id === mem.walker) ?? builder();
      if (base && w) {
        mem.walker = w.id;
        if (ctx.map.explored(base.tx, base.ty) && ctx.map.canPlace("throne", base.tx, base.ty)) {
          w.build("throne", { x: base.tx, y: base.ty });
          mem.tried = { tx: base.tx, ty: base.ty, x: base.x, y: base.y };
          minerals -= 400;
        } else if (w.order.kind !== "move" && dist(w, base) > 3) {
          w.move(base);
        }
      }
    }
    const hasBeacon = beacons.length > 0;
    const hasGrotto = ctx.buildings.some((b) => b.type === "grotto" && b.built);
    const hasTide = ctx.buildings.some((b) => b.type === "tide-archive" && b.built);
    const hasSanctum = ctx.buildings.some((b) => b.type === "leviathan-sanctum" && b.built);
    if (hasBeacon && has("grotto") < 1) place("grotto");
    if (has("grotto") >= 1 && has("vent") < 1) {
      if (ctx.resources.some((r) => r.kind === "geyser" && readyHalls.some((h) => dist(h, r) < 10))) place("vent");
    }
    if (hasGrotto && has("nacre-forge") < 1) place("nacre-forge");
    if (hasGrotto && has("tide-archive") < 1) place("tide-archive");
    if (hasTide && has("skyreef") < 1) place("skyreef");
    if (hasTide && has("leviathan-sanctum") < 1) place("leviathan-sanctum");
    if (hasSanctum && has("abyss-forge") < 1) place("abyss-forge");
    if (has("grotto") < 2 && sup >= 24) place("grotto");
    if (sup >= 38 && has("vent") < Math.min(3, readyHalls.length)) {
      if (ctx.resources.some((r) => r.kind === "geyser" && readyHalls.some((h) => dist(h, r) < 10))) place("vent");
    }
    if (!mem.scouted && has("grotto") >= 1 && ctx.map.enemyStarts.length > 0) {
      const s = builder();
      if (s) {
        mem.scouted = true;
        s.move(ctx.map.enemyStarts[0]);
      }
    }
    const learned = (r) => me.upgrades.includes(r) || ctx.buildings.some((b) => b.queue.some((q) => q.kind === "research" && q.id === r));
    for (const b of ctx.buildings) {
      if (!b.built || b.queue.length > 0) continue;
      if (b.type === "nacre-forge") {
        if (!learned("chitin-plating") && minerals >= 100 && gas >= 100) {
          b.research("chitin-plating");
          minerals -= 100;
          gas -= 100;
        } else if (hasTide && !learned("barbed-spines") && minerals >= 150 && gas >= 150) {
          b.research("barbed-spines");
          minerals -= 150;
          gas -= 150;
        }
      } else if (b.type === "tide-archive" && !learned("riptide-leap") && minerals >= 150 && gas >= 150) {
        b.research("riptide-leap");
        minerals -= 150;
        gas -= 150;
      }
    }
    const crabs = army.filter((u) => u.type === "crab").length;
    const archers = army.filter((u) => u.type === "archer").length;
    const rays = army.filter((u) => u.type === "torpedo-ray").length;
    const jellies = army.filter((u) => u.type === "jelly").length;
    const mantas = army.filter((u) => u.type === "manta").length;
    const hammerheads = army.filter((u) => u.type === "hammerhead").length;
    for (const b of ctx.buildings) {
      if (!b.built || b.queue.length > 0) continue;
      if (b.type === "abyss-forge") {
        const hh = ctx.data.unit("hammerhead");
        const tu = ctx.data.unit("turtle");
        if (hh && hammerheads < 3 && minerals >= hh.minerals && gas >= hh.gas && sup + hh.supply <= me.supplyMax) {
          b.train("hammerhead");
          minerals -= hh.minerals;
          gas -= hh.gas;
        } else if (tu && minerals >= tu.minerals && gas >= tu.gas && sup + tu.supply <= me.supplyMax) {
          b.train("turtle");
          minerals -= tu.minerals;
          gas -= tu.gas;
        }
      } else if (b.type === "skyreef") {
        const jl = ctx.data.unit("jelly");
        const mn = ctx.data.unit("manta");
        if (jl && jellies < 1 && minerals >= jl.minerals && gas >= jl.gas && sup + jl.supply <= me.supplyMax) {
          b.train("jelly");
          minerals -= jl.minerals;
          gas -= jl.gas;
        } else if (mn && mantas < 4 && minerals >= mn.minerals && gas >= mn.gas && sup + mn.supply <= me.supplyMax) {
          b.train("manta");
          minerals -= mn.minerals;
          gas -= mn.gas;
        }
      } else if (b.type === "grotto") {
        const cr = ctx.data.unit("crab");
        const ar = ctx.data.unit("archer");
        const tr = ctx.data.unit("torpedo-ray");
        const pf = ctx.data.unit("puffer");
        if (hasTide && tr && rays < 3 && crabs >= 3 && minerals >= tr.minerals && gas >= tr.gas && sup + tr.supply <= me.supplyMax) {
          b.train("torpedo-ray");
          minerals -= tr.minerals;
          gas -= tr.gas;
        } else if (hasTide && pf && crabs >= 3 && archers >= 4 && minerals >= pf.minerals && gas >= pf.gas && sup + pf.supply <= me.supplyMax) {
          b.train("puffer");
          minerals -= pf.minerals;
          gas -= pf.gas;
        } else if (cr && crabs <= archers && minerals >= cr.minerals && gas >= cr.gas && sup + cr.supply <= me.supplyMax) {
          b.train("crab");
          minerals -= cr.minerals;
          gas -= cr.gas;
        } else if (ar && minerals >= ar.minerals && gas >= ar.gas && sup + ar.supply <= me.supplyMax) {
          b.train("archer");
          minerals -= ar.minerals;
          gas -= ar.gas;
        }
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
      if (u.hp < u.maxHp * 0.25 && u.shields < 5 && !raiders.length) {
        if (dist(u, home) > 5 && !heading(u, "move", home, 3)) u.move(home);
        continue;
      }
      const nearFoe = ctx.math.nearest(u, ctx.enemies);
      if (u.type === "archer" && nearFoe && dist(u, nearFoe) <= 6 && me.upgrades.includes("riptide-leap") && !(u.cooldowns["leap"] ?? 0)) {
        u.cast("leap", nearFoe);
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
