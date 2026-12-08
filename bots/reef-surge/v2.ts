// ../../../../tmp/sim-bot/reef-surge/index.ts
import { defineBot } from "@slopwar/api";
var index_default = defineBot({
  id: "reef-surge",
  name: "Reef Surge",
  desc: "Crabs and Archers into Manta and Hammerheads",
  race: "fish",
  avatar: "archer",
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
      seen[String(e.id)] = {
        x: e.x,
        y: e.y,
        hall: d?.role === "townhall",
        guns: (d?.weapons.length ?? 0) > 0
      };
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
    const prevHp = mem.hp ?? (mem.hp = {});
    const unseen = (mem.unseen ?? (mem.unseen = [])).filter((u) => ctx.tick - u.t < 400);
    for (const u of ctx.units) {
      const key = String(u.id);
      const cur = u.hp + u.shields;
      if (prevHp[key] !== void 0 && cur < prevHp[key] - 1 && !ctx.enemies.some((e) => dist(u, e) <= 13)) {
        unseen.push({ x: u.x, y: u.y, t: ctx.tick });
      }
      prevHp[key] = cur;
    }
    mem.unseen = unseen.slice(-6);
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
    const vents = ctx.resources.filter(
      (r) => r.kind === "refinery" && r.owner === me.index && r.amount > 0 && ctx.buildings.some((b) => b.id === r.id && b.built)
    );
    const gasPer = gas > 500 ? 1 : gas > 220 ? 2 : 3;
    for (const r of vents) {
      const on = workers.filter((w) => w.order.kind === "gather" && w.order.targetId === r.id).length + ctx.units.filter((w) => w.inside === r.id).length;
      if (on > gasPer) {
        for (const w of workers.filter((x) => x.order.kind === "gather" && x.order.targetId === r.id && !x.carrying).slice(0, on - gasPer)) {
          mine(w);
        }
      }
      const free = workers.filter(
        (w) => w.order.kind === "gather" && patches.has(w.order.targetId ?? -1) && !w.carrying && w.id !== mem.walker
      );
      for (let i = on; i < gasPer && free.length; i++) {
        const picked = ctx.math.nearest(r, free);
        if (!picked) break;
        free.splice(free.indexOf(picked), 1);
        picked.gather(r);
      }
    }
    for (const w of workers) if (w.idle && w.id !== mem.walker) mine(w);
    let room = 0;
    for (const h of readyHalls) room += (fieldOf.get(h.id)?.length ?? 0) * 2;
    const wantWorkers = Math.min(48, room + vents.length * 3 + (halls.length < 3 ? 6 : 2));
    for (const h of readyHalls) {
      if (h.queue.length === 0 && workers.length < wantWorkers && minerals >= 50 && sup < me.supplyMax) {
        h.train("shrimp");
        minerals -= 50;
      }
    }
    const refused = mem.refused ?? (mem.refused = {});
    for (const e of ctx.lastErrors) {
      const m = e.command === "build" ? /'build ([a-z-]+)'/.exec(e.message) : null;
      if (m) refused[m[1]] = ctx.tick + 40;
    }
    const builder = () => workers.find((w) => w.order.kind === "gather" && !w.carrying && w.id !== mem.walker) ?? workers.find((w) => w.idle && w.id !== mem.walker);
    const readyBeacons = ctx.buildings.filter((b) => b.type === "beacon" && b.built);
    const field = ctx.resources.filter((r) => r.kind !== "refinery" && dist(r, home) < 10);
    const fc = ctx.math.centroid(field) ?? { x: home.x, y: home.y + 1 };
    const away = dist(home, fc) || 1;
    const yard = {
      x: ctx.math.clamp(home.x + (home.x - fc.x) / away * 6, 3, ctx.map.width - 4),
      y: ctx.math.clamp(home.y + (home.y - fc.y) / away * 6, 3, ctx.map.height - 4)
    };
    const place = (t, near) => {
      const d = ctx.data.building(t);
      if (!d || minerals < d.minerals || gas < d.gas || (refused[t] ?? 0) > ctx.tick) return false;
      if (!d.requires.every((req) => ctx.buildings.some((b) => b.type === req && b.built))) return false;
      const w = builder();
      if (!w) return false;
      const anchors = near ? [near] : t === "vent" ? [...readyHalls] : t === "beacon" ? [yard, home, ...readyHalls] : [...readyBeacons, yard, home];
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
    const pendingBeacons = ctx.buildings.filter((b) => b.type === "beacon" && !b.built).length + workers.filter((w) => w.order.buildType === "beacon").length;
    const grottos = has("grotto");
    const skyreefs = has("skyreef");
    const abysses = has("abyss-forge");
    if (me.supplyMax < 200 && pendingBeacons < 2 && (readyBeacons.length === 0 || me.supplyMax - sup <= 5 + grottos + skyreefs * 2 + abysses * 2)) {
      place("beacon");
    }
    const hallsWanted = sup >= 96 ? 4 : sup >= 52 ? 3 : sup >= 20 ? 2 : 1;
    const skip = mem.skip ?? (mem.skip = {});
    if (mem.tried) {
      const t = mem.tried;
      mem.tried = void 0;
      const accepted = workers.some((w) => w.order.buildType === "throne") || halls.some((h) => dist(h, t) < 8);
      if (!accepted) skip[`${t.tx},${t.ty}`] = ctx.tick + 2400;
    }
    const expanding = halls.length < hallsWanted && !workers.some((w) => w.order.buildType === "throne");
    if (expanding && minerals >= 400) {
      const taken = (b) => ctx.buildings.some((x) => dist(x, b) < 8) || Object.values(seen).some((x) => dist(x, b) < 8);
      const open = ctx.map.bases.filter(
        (b) => !taken(b) && (skip[`${b.tx},${b.ty}`] ?? -1) < ctx.tick && (!ctx.map.explored(b.tx, b.ty) || ctx.map.canPlace("throne", b.tx, b.ty))
      );
      const base = open.sort((a, b) => (ctx.map.pathDistance(home, a) ?? 1e9) - (ctx.map.pathDistance(home, b) ?? 1e9))[0];
      const w = workers.find((x) => x.id === mem.walker) ?? builder();
      if (base && w) {
        mem.walker = w.id;
        let spot = null;
        if (ctx.map.explored(base.tx, base.ty)) {
          for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
            if (ctx.map.canPlace("throne", base.tx + dx, base.ty + dy)) {
              spot = { x: base.tx + dx, y: base.ty + dy };
              break;
            }
          }
        }
        if (spot) {
          w.build("throne", spot);
          mem.tried = { tx: base.tx, ty: base.ty, x: base.x, y: base.y };
          minerals -= 400;
        } else if (w.order.kind !== "move" && dist(w, base) > 3) {
          const to = walk(base);
          if (to) w.move(to);
        }
      }
    }
    const reserve = expanding && minerals < 400 ? 350 : 0;
    const wantBuilding = (t, near) => {
      const d = ctx.data.building(t);
      if (!d || minerals - reserve < d.minerals || gas < d.gas) return false;
      return place(t, near);
    };
    if (readyBeacons.length > 0) {
      const plan = [
        ["grotto", 1, 10],
        ["vent", 1, 13],
        ["nacre-forge", 1, 16],
        ["grotto", 2, 19],
        ["vent", 2, 22],
        ["tide-archive", 1, 26],
        ["skyreef", 1, 32],
        ["grotto", 3, 40],
        ["leviathan-sanctum", 1, 46],
        ["vent", 3, 50],
        ["skyreef", 2, 56],
        ["abyss-forge", 1, 62],
        ["vent", 4, 70]
      ];
      for (const [t, n, at] of plan) {
        if (sup < at || has(t) >= n) continue;
        if (t === "vent" && !ctx.resources.some((r) => r.kind === "geyser" && readyHalls.some((h) => dist(h, r) < 10))) {
          continue;
        }
        if (wantBuilding(t)) break;
      }
      if (mem.unseen.length > 0 && has("sonar-polyp") < 1) {
        wantBuilding("sonar-polyp", home);
      }
      if (minerals - reserve > 450 && readyBeacons.length < 5 && pendingBeacons === 0) {
        const outer = readyHalls.find((h) => !readyBeacons.some((b) => dist(b, h) < 8));
        if (outer) place("beacon", outer);
      }
    }
    const hasTide = ctx.buildings.some((b) => b.type === "tide-archive" && b.built);
    const learned = (r) => me.upgrades.includes(r) || ctx.buildings.some((b) => b.queue.some((q) => q.kind === "research" && q.id === r));
    for (const b of ctx.buildings) {
      if (!b.built || b.queue.length > 0) continue;
      if (b.type === "nacre-forge") {
        if (!learned("chitin-plating") && minerals - reserve >= 100 && gas >= 100) {
          b.research("chitin-plating");
          minerals -= 100;
          gas -= 100;
        } else if (hasTide && !learned("barbed-spines") && minerals - reserve >= 150 && gas >= 150) {
          b.research("barbed-spines");
          minerals -= 150;
          gas -= 150;
        } else if (hasTide && !learned("gale-fins") && minerals - reserve >= 150 && gas >= 150) {
          b.research("gale-fins");
          minerals -= 150;
          gas -= 150;
        }
      } else if (b.type === "tide-archive") {
        if (!learned("riptide-leap") && minerals - reserve >= 150 && gas >= 150) {
          b.research("riptide-leap");
          minerals -= 150;
          gas -= 150;
        } else if (!learned("deep-sonar") && minerals - reserve >= 150 && gas >= 150) {
          b.research("deep-sonar");
          minerals -= 150;
          gas -= 150;
        }
      }
    }
    const crabs = army.filter((u) => u.type === "crab").length;
    const archers = army.filter((u) => u.type === "archer").length;
    const puffers = army.filter((u) => u.type === "puffer").length;
    const jellies = army.filter((u) => u.type === "jelly").length;
    const flyers = army.filter((u) => u.type === "flyingfish").length;
    const mantas = army.filter((u) => u.type === "manta").length;
    const hammers = army.filter((u) => u.type === "hammerhead").length;
    const turtles = army.filter((u) => u.type === "turtle").length + ctx.buildings.filter((b) => b.queue.some((q) => q.kind === "unit" && q.id === "turtle")).length;
    const canAffordUnit = (unitType) => {
      const d = ctx.data.unit(unitType);
      if (!d || minerals - reserve < d.minerals || gas < d.gas || sup + d.supply > me.supplyMax) return null;
      return d;
    };
    for (const b of ctx.buildings) {
      if (!b.built || b.queue.length > 0) continue;
      if (b.type === "abyss-forge") {
        const dT = turtles < 1 && hammers >= 1 ? canAffordUnit("turtle") : null;
        const dH = canAffordUnit("hammerhead");
        if (dT) {
          b.train("turtle");
          minerals -= dT.minerals;
          gas -= dT.gas;
        } else if (dH) {
          b.train("hammerhead");
          minerals -= dH.minerals;
          gas -= dH.gas;
        }
      } else if (b.type === "skyreef") {
        const wantJellies = mem.unseen.length > 0 ? 2 : 1;
        const dJ = jellies < wantJellies ? canAffordUnit("jelly") : null;
        const dF = flyers < 3 && mantas >= 2 ? canAffordUnit("flyingfish") : null;
        const dM = canAffordUnit("manta");
        const dF2 = canAffordUnit("flyingfish");
        if (dJ) {
          b.train("jelly");
          minerals -= dJ.minerals;
          gas -= dJ.gas;
        } else if (dF) {
          b.train("flyingfish");
          minerals -= dF.minerals;
          gas -= dF.gas;
        } else if (dM) {
          b.train("manta");
          minerals -= dM.minerals;
          gas -= dM.gas;
        } else if (dF2) {
          b.train("flyingfish");
          minerals -= dF2.minerals;
          gas -= dF2.gas;
        }
      } else if (b.type === "grotto") {
        const dP = hasTide && puffers * 4 < crabs + archers + 1 ? canAffordUnit("puffer") : null;
        const dC = crabs * 3 < archers * 2 + 2 ? canAffordUnit("crab") : null;
        const dA = canAffordUnit("archer");
        const dC2 = canAffordUnit("crab");
        if (dP) {
          b.train("puffer");
          minerals -= dP.minerals;
          gas -= dP.gas;
        } else if (dC) {
          b.train("crab");
          minerals -= dC.minerals;
          gas -= dC.gas;
        } else if (dA) {
          b.train("archer");
          minerals -= dA.minerals;
          gas -= dA.gas;
        } else if (dC2) {
          b.train("crab");
          minerals -= dC2.minerals;
          gas -= dC2.gas;
        }
      }
    }
    if (!army.length) return;
    const armySupply = army.reduce((acc, u) => acc + (ctx.data.unit(u.type)?.supply ?? 1), 0);
    const raiders = ctx.enemies.filter((e) => !e.isBuilding && ctx.buildings.some((b) => dist(b, e) < 14));
    const dHome = dist(home, foeStart) || 1;
    const rally = walk({
      x: ctx.math.clamp(home.x + (foeStart.x - home.x) / dHome * 8, 2, ctx.map.width - 2),
      y: ctx.math.clamp(home.y + (foeStart.y - home.y) / dHome * 8, 2, ctx.map.height - 2)
    }) ?? home;
    if (raiders.length > 0) {
      mem.state = "gather";
      const rc = ctx.math.centroid(raiders) ?? home;
      mem.goal = walk(rc) ?? home;
    } else {
      if (mem.state !== "raid" && armySupply >= 28 && ctx.tick - (mem.backAt ?? -1e9) > 300) {
        mem.state = "raid";
      } else if (mem.state === "raid" && armySupply < 10) {
        mem.state = "gather";
        mem.backAt = ctx.tick;
        mem.goal = void 0;
      }
      if (mem.state === "raid") {
        const cur = mem.goal;
        const cleared = cur && army.some((u) => dist(u, cur) < 6) && !ctx.enemies.some((e) => dist(e, cur) < 10);
        if (!cur || cleared || ctx.tick - (mem.goalAt ?? 0) > 1200) {
          if (cur && cleared) {
            for (const k in seen) if (dist(seen[k], cur) < 10) delete seen[k];
          }
          const targets = Object.values(seen);
          const pick = targets.sort((a, b) => a.hall === b.hall ? dist(home, a) - dist(home, b) : a.hall ? -1 : 1)[0] ?? ctx.map.enemyStarts.find((b) => !ctx.map.explored(b.tx, b.ty)) ?? ctx.rng.pick(ctx.map.bases.filter((b) => dist(b, home) > 20)) ?? foeStart;
          mem.goal = walk(pick) ?? pick;
          mem.goalAt = ctx.tick;
        }
      } else {
        mem.goal = rally;
      }
    }
    const dest = mem.goal ?? rally;
    const movers = [];
    for (const u of army) {
      const totalCur = u.hp + u.shields;
      const totalMax = u.maxHp + u.maxShields;
      if (!raiders.length && u.shields <= 2 && totalCur < totalMax * 0.35 && u.type !== "jelly" && u.type !== "turtle") {
        if (dist(u, home) > 5 && !heading(u, "move", home, 3)) u.move(home);
        continue;
      }
      if (u.type === "jelly") {
        const anchor = ctx.math.centroid(army.filter((x) => x.type !== "jelly")) ?? dest;
        if (dist(u, anchor) > 4 && !heading(u, "move", anchor, 3)) u.move(anchor);
        continue;
      }
      if (u.type === "puffer" && !u.stunned && !(u.cooldowns["inflate"] ?? 0)) {
        const closeGround = ctx.enemies.filter((e) => !e.isBuilding && !e.air && dist(u, e) <= 1.6);
        if (closeGround.length >= 2) {
          u.cast("inflate");
          continue;
        }
      }
      if (u.type === "manta" && !u.stunned && !(u.cooldowns["surge"] ?? 0)) {
        if (ctx.enemies.some((e) => dist(u, e) <= 6.5)) {
          u.cast("surge");
          continue;
        }
      }
      if (u.type === "flyingfish" && !u.stunned && !(u.cooldowns["spout"] ?? 0)) {
        const stunTarget = ctx.enemies.find((e) => !e.isBuilding && !e.worker && dist(u, e) <= 6);
        if (stunTarget) {
          u.cast("spout", stunTarget);
          continue;
        }
      }
      if (u.type === "hammerhead" && !u.stunned && !(u.cooldowns["ram"] ?? 0)) {
        const ramTarget = ctx.enemies.find((e) => !e.isBuilding && !e.air && dist(u, e) <= 2);
        if (ramTarget) {
          u.cast("ram", ramTarget);
          continue;
        }
      }
      if (u.type === "turtle" && !u.stunned) {
        if (!(u.cooldowns["sanctuary"] ?? 0) && ctx.enemies.some((e) => dist(u, e) <= 8) && army.filter((a) => dist(u, a) <= 4).length >= 3) {
          u.cast("sanctuary");
          continue;
        }
        if (!(u.cooldowns["undertow"] ?? 0)) {
          const clump = ctx.enemies.find((e) => !e.isBuilding && dist(u, e) <= 9.5);
          if (clump) {
            u.cast("undertow", clump);
            continue;
          }
        }
      }
      const nearFoe = ctx.math.nearest(u, ctx.enemies);
      if (u.type === "archer" && nearFoe && dist(u, nearFoe) < 2.2 && !nearFoe.isBuilding && !nearFoe.air) {
        if (me.upgrades.includes("riptide-leap") && !u.stunned && !(u.cooldowns["leap"] ?? 0)) {
          const d = dist(u, nearFoe) || 1;
          const jump = walk({
            x: ctx.math.clamp(u.x + (u.x - nearFoe.x) / d * 6, 2, ctx.map.width - 2),
            y: ctx.math.clamp(u.y + (u.y - nearFoe.y) / d * 6, 2, ctx.map.height - 2)
          });
          if (jump) {
            u.cast("leap", jump);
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
