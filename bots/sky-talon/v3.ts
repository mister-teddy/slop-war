// .sim-tmp/sky-talon/index.ts
import { defineBot } from "@slopwar/api";
var index_default = defineBot({
  id: "sky-talon",
  name: "Sky Talon",
  desc: "Magpies and Hawks into Eagles and Stormcrown Roc",
  race: "birds",
  avatar: "eagle",
  onStep(ctx) {
    const mem = ctx.memory;
    const me = ctx.me;
    const { dist } = ctx.math;
    const workers = ctx.units.filter((u) => u.type === "gleaner" && !u.inside);
    const army = ctx.units.filter((u) => !u.worker && !u.inside);
    const halls = ctx.buildings.filter((b) => b.type === "nest" || b.type === "great-nest" || b.type === "elder-nest");
    const readyHalls = halls.filter((b) => b.built);
    const home = halls[0] ?? me.startPos;
    const foeStart = ctx.map.enemyStarts[0] ?? home;
    let minerals = me.minerals;
    let gas = me.gas;
    let sup = me.supplyUsed;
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
    const wells = ctx.resources.filter(
      (r) => r.kind === "refinery" && r.owner === me.index && r.amount > 0 && ctx.buildings.some((b) => b.id === r.id && b.built)
    );
    const gasPer = gas > 500 ? 1 : 3;
    for (const r of wells) {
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
        if (!pick) break;
        free.splice(free.indexOf(pick), 1);
        pick.gather(r);
      }
    }
    for (const w of workers) {
      if (w.idle && w.id !== mem.walker) mine(w);
    }
    let patchCount = 0;
    for (const h of readyHalls) patchCount += fieldOf.get(h.id)?.length ?? 0;
    const wantWorkers = Math.min(40, Math.max(18, patchCount * 2 + wells.length * 3 + 2));
    for (const h of readyHalls) {
      if (h.queue.length === 0 && workers.length < wantWorkers && minerals >= 50 && sup + 1 <= me.supplyMax) {
        h.train("gleaner");
        minerals -= 50;
        sup += 1;
      }
    }
    const refused = mem.refused ?? (mem.refused = {});
    for (const e of ctx.lastErrors) {
      const m = e.command === "build" ? /'build ([a-z-]+)'/.exec(e.message) : null;
      if (m?.[1]) refused[m[1]] = ctx.tick + 60;
    }
    const field = ctx.resources.filter((r) => r.kind !== "refinery" && dist(r, home) < 10);
    const fc = ctx.math.centroid(field) ?? { x: home.x, y: home.y + 1 };
    const away = dist(home, fc) || 1;
    const yard = { x: home.x + (home.x - fc.x) / away * 6, y: home.y + (home.y - fc.y) / away * 6 };
    const builder = () => workers.find((w) => w.order.kind === "gather" && !w.carrying && w.id !== mem.walker) ?? workers.find((w) => w.id !== mem.walker);
    const place = (t, near) => {
      const d = ctx.data.building(t);
      if (!d || minerals < d.minerals || gas < d.gas || (refused[t] ?? 0) > ctx.tick) return false;
      const w = builder();
      const anchors = near ? [near] : t === "sap-well" ? [home, ...readyHalls] : [yard, home, ...readyHalls];
      let spot = null;
      for (const a of anchors) {
        spot = ctx.map.findPlacement(t, a, 12);
        if (spot) break;
      }
      if (!w || !spot) return false;
      w.build(t, spot);
      minerals -= d.minerals;
      gas -= d.gas;
      return true;
    };
    const perchesInFlight = ctx.buildings.filter((b) => b.type === "perch" && !b.built).length + workers.filter((w) => w.order.buildType === "perch").length;
    if (me.supplyMax < 200 && me.supplyMax - sup <= 6 + has("roost") + has("aerie") && perchesInFlight < 2) {
      place("perch");
    }
    const hallsWanted = sup >= 65 ? 3 : sup >= 22 ? 2 : 1;
    const skip = mem.skip ?? (mem.skip = {});
    if (mem.tried) {
      const t = mem.tried;
      mem.tried = void 0;
      const accepted = workers.some((w) => w.order.buildType === "nest") || halls.some((h) => dist(h, t) < 8);
      if (!accepted) skip[`${t.tx},${t.ty}`] = ctx.tick + 2400;
    }
    if (halls.length < hallsWanted && !workers.some((w) => w.order.buildType === "nest") && minerals >= 400) {
      const taken = (b) => ctx.buildings.some((x) => dist(x, b) < 8) || Object.values(seen).some((x) => dist(x, b) < 8);
      const open = ctx.map.bases.filter(
        (b) => !taken(b) && (skip[`${b.tx},${b.ty}`] ?? -1) < ctx.tick && (!ctx.map.explored(b.tx, b.ty) || ctx.map.canPlace("nest", b.tx, b.ty))
      );
      const base = open.sort((a, b) => dist(home, a) - dist(home, b))[0];
      const w = workers.find((x) => x.id === mem.walker) ?? builder();
      if (base && w) {
        mem.walker = w.id;
        if (ctx.map.explored(base.tx, base.ty) && ctx.map.canPlace("nest", base.tx, base.ty)) {
          w.build("nest", { x: base.tx, y: base.ty });
          mem.tried = { tx: base.tx, ty: base.ty, x: base.x, y: base.y };
          minerals -= 400;
        } else if (w.order.kind !== "move" && dist(w, base) > 3) {
          w.move(base);
        }
      }
    }
    const hasGreatNest = ctx.buildings.some((b) => (b.type === "great-nest" || b.type === "elder-nest") && b.built);
    const hasElderNest = ctx.buildings.some((b) => b.type === "elder-nest" && b.built);
    const morphingNest = ctx.buildings.some((b) => b.queue.some((q) => q.kind === "morph"));
    if (has("roost") < 1) place("roost");
    if (has("roost") >= 1 && has("sap-well") < 1) {
      if (ctx.resources.some((r) => r.kind === "geyser" && readyHalls.some((h) => dist(h, r) < 10))) place("sap-well");
    }
    if (has("roost") >= 1 && !hasGreatNest && !morphingNest && minerals >= 150 && gas >= 100) {
      const n = readyHalls.find((b) => b.type === "nest" && b.queue.length === 0);
      if (n && n.type === "nest") {
        n.morph("great-nest");
        minerals -= 150;
        gas -= 100;
      }
    }
    if (hasGreatNest && !hasElderNest && !morphingNest && has("aerie") >= 1 && minerals >= 200 && gas >= 150) {
      const gn = readyHalls.find((b) => b.type === "great-nest" && b.queue.length === 0);
      if (gn && gn.type === "great-nest") {
        gn.morph("elder-nest");
        minerals -= 200;
        gas -= 150;
      }
    }
    const aerieTarget = minerals > 500 && readyHalls.length >= 2 ? 3 : 2;
    const roostTarget = minerals > 500 && readyHalls.length >= 2 ? 3 : 2;
    if (hasGreatNest && has("aerie") < aerieTarget) place("aerie");
    if (hasGreatNest && has("owlery") < 1) place("owlery");
    if (hasElderNest && has("sky-throne") < 1) place("sky-throne");
    if (sup >= 32 && has("sap-well") < Math.min(4, readyHalls.length * 2)) {
      if (ctx.resources.some((r) => r.kind === "geyser" && readyHalls.some((h) => dist(h, r) < 10))) place("sap-well");
    }
    if (has("roost") < roostTarget && sup >= 18) place("roost");
    if (!mem.scouted && has("roost") >= 1 && ctx.map.enemyStarts.length > 0) {
      const s = builder();
      if (s && ctx.map.enemyStarts[0]) {
        mem.scouted = true;
        s.move(ctx.map.enemyStarts[0]);
      }
    }
    const learned = (r) => me.upgrades.includes(r) || ctx.buildings.some((b) => b.queue.some((q) => q.kind === "research" && q.id === r));
    for (const b of ctx.buildings) {
      if (!b.built || b.queue.length > 0) continue;
      if (b.type === "roost") {
        if (!learned("long-necks") && minerals >= 100 && gas >= 100) {
          b.research("long-necks");
          minerals -= 100;
          gas -= 100;
        } else if (!learned("hollow-bones") && minerals >= 100 && gas >= 100) {
          b.research("hollow-bones");
          minerals -= 100;
          gas -= 100;
        }
      } else if (b.type === "aerie" && !learned("updraft") && minerals >= 150 && gas >= 150) {
        b.research("updraft");
        minerals -= 150;
        gas -= 150;
      } else if (b.type === "owlery" && hasGreatNest && !learned("night-eyes") && minerals >= 150 && gas >= 150) {
        b.research("night-eyes");
        minerals -= 150;
        gas -= 150;
      }
    }
    if (hasElderNest) {
      const hawkDef = ctx.data.unit("hawk");
      const eagleDef = ctx.data.unit("eagle");
      const diffM = (eagleDef?.minerals ?? 200) - (hawkDef?.minerals ?? 125);
      const diffG = (eagleDef?.gas ?? 150) - (hawkDef?.gas ?? 75);
      const diffS = (eagleDef?.supply ?? 3) - (hawkDef?.supply ?? 2);
      for (const u of army) {
        if (u.type === "hawk" && !u.morphingTo && minerals >= diffM && gas >= diffG && sup + diffS <= me.supplyMax) {
          u.morph("eagle");
          minerals -= Math.max(0, diffM);
          gas -= Math.max(0, diffG);
          sup += Math.max(0, diffS);
          break;
        }
      }
    }
    const hawks = army.filter((u) => u.type === "hawk" || u.type === "eagle").length;
    const pelicans = army.filter((u) => u.type === "pelican").length;
    const crows = army.filter((u) => u.type === "crow").length;
    const owls = army.filter((u) => u.type === "owl").length;
    const rocs = army.filter((u) => u.type === "roc").length;
    const woodpeckers = army.filter((u) => u.type === "woodpecker").length;
    const hasOwlery = ctx.buildings.some((b) => b.type === "owlery" && b.built);
    for (const b of ctx.buildings) {
      if (!b.built || b.queue.length > 0) continue;
      if (b.type === "sky-throne" && hasElderNest && rocs < 1) {
        const rc = ctx.data.unit("roc");
        if (rc && minerals >= rc.minerals && gas >= rc.gas && sup + rc.supply <= me.supplyMax) {
          b.train("roc");
          minerals -= rc.minerals;
          gas -= rc.gas;
          sup += rc.supply;
        }
      } else if (b.type === "aerie") {
        const pel = ctx.data.unit("pelican");
        const ow = ctx.data.unit("owl");
        const hk = ctx.data.unit("hawk");
        const wp = ctx.data.unit("woodpecker");
        if (pel && pelicans * 4 < hawks && pelicans < 4 && minerals >= pel.minerals && gas >= pel.gas && sup + pel.supply <= me.supplyMax) {
          b.train("pelican");
          minerals -= pel.minerals;
          gas -= pel.gas;
          sup += pel.supply;
        } else if (hasOwlery && ow && owls < 2 && hawks >= 3 && minerals >= ow.minerals && gas >= ow.gas && sup + ow.supply <= me.supplyMax) {
          b.train("owl");
          minerals -= ow.minerals;
          gas -= ow.gas;
          sup += ow.supply;
        } else if (wp && woodpeckers < 2 && hawks >= 4 && minerals >= wp.minerals && gas >= wp.gas && sup + wp.supply <= me.supplyMax) {
          b.train("woodpecker");
          minerals -= wp.minerals;
          gas -= wp.gas;
          sup += wp.supply;
        } else if (hk && minerals >= hk.minerals && gas >= hk.gas && sup + hk.supply <= me.supplyMax) {
          b.train("hawk");
          minerals -= hk.minerals;
          gas -= hk.gas;
          sup += hk.supply;
        }
      } else if (b.type === "roost") {
        const cr = ctx.data.unit("crow");
        const mg = ctx.data.unit("magpie");
        const fl = ctx.data.unit("flitterling");
        if (hasGreatNest && cr && crows < 1 && minerals >= cr.minerals && gas >= cr.gas && sup + cr.supply <= me.supplyMax) {
          b.train("crow");
          minerals -= cr.minerals;
          gas -= cr.gas;
          sup += cr.supply;
        } else if (mg && minerals >= mg.minerals && gas >= mg.gas && sup + mg.supply <= me.supplyMax) {
          b.train("magpie");
          minerals -= mg.minerals;
          gas -= mg.gas;
          sup += mg.supply;
        } else if (fl && minerals >= fl.minerals && gas >= fl.gas && sup + fl.supply <= me.supplyMax) {
          b.train("flitterling");
          minerals -= fl.minerals;
          gas -= fl.gas;
          sup += fl.supply;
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
      if (u.hp < u.maxHp * 0.25 && !raiders.length && u.type !== "roc") {
        if (dist(u, home) > 5 && !heading(u, "move", home, 3)) u.move(home);
        continue;
      }
      if (u.type === "pelican" && u.energy >= 25 && !u.stunned) {
        const hurt = army.filter((a) => a.id !== u.id && a.hp < a.maxHp * 0.8 && dist(u, a) <= 5).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (hurt) {
          u.cast("mend", hurt);
          continue;
        }
      }
      const nearFoe = ctx.math.nearest(u, ctx.enemies);
      const nearCombatFoe = ctx.math.nearest(
        u,
        ctx.enemies.filter((e) => !e.isBuilding)
      );
      if (u.type === "roc" && !u.stunned) {
        const closeFoes = ctx.enemies.filter((e) => !e.isBuilding && dist(u, e) <= 3);
        if (u.energy >= 75 && closeFoes.length >= 2) {
          u.cast("shriek");
          continue;
        }
        if (u.energy >= 100 && nearFoe && dist(u, nearFoe) <= 7.5) {
          u.cast("murmuration");
          continue;
        }
        if (!(u.cooldowns["tempest"] ?? 0) && nearCombatFoe && dist(u, nearCombatFoe) <= 6) {
          u.cast("tempest", nearCombatFoe);
          continue;
        }
      }
      if (u.type === "crow" && !u.stunned && !(u.cooldowns["alarm"] ?? 0)) {
        const hiddenOrFoe = ctx.enemies.find((e) => e.cloaked && dist(u, e) <= 12) ?? (mem.state === "raid" && dist(u, dest) <= 12 ? dest : void 0);
        if (hiddenOrFoe) {
          u.cast("alarm", hiddenOrFoe);
          continue;
        }
      }
      if (u.type === "hawk" && nearFoe && dist(u, nearFoe) <= 5 && !u.stunned && !(u.cooldowns["stoop"] ?? 0)) {
        u.cast("stoop", nearFoe);
        continue;
      }
      if (u.type === "woodpecker" && nearFoe && dist(u, nearFoe) <= 1.5 && !u.stunned && !(u.cooldowns["hammer"] ?? 0)) {
        u.cast("hammer", nearFoe);
        continue;
      }
      if (u.type === "eagle" && !u.stunned && !(u.cooldowns["seize"] ?? 0)) {
        const bigTarget = ctx.enemies.filter((e) => !e.isBuilding && dist(u, e) <= 2.2).sort((a, b) => b.hp - a.hp)[0];
        if (bigTarget) {
          u.cast("seize", bigTarget);
          continue;
        }
      }
      if (u.type === "owl" && nearCombatFoe && dist(u, nearCombatFoe) <= 8 && !u.stunned) {
        if (u.energy >= 100 && me.upgrades.includes("night-eyes")) {
          u.cast("snare", nearCombatFoe);
          continue;
        }
        if (u.energy >= 75) {
          u.cast("hush", nearCombatFoe);
          continue;
        }
      }
      if (u.type === "pelican") {
        const anchor = ctx.math.centroid(army.filter((a) => a.type !== "pelican")) ?? dest;
        if (dist(u, anchor) > 4 && (u.idle || !heading(u, "move", anchor, 4) && ctx.tick % 40 === 0)) {
          u.move(anchor);
        }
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
