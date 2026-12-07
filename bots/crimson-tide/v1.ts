// ../../../../tmp/velvet-src/bots/crimson-tide/index.ts
import { defineBot } from "@slopwar/api";
var index_default = defineBot({
  id: "crimson-tide",
  name: "Crimson Tide",
  desc: "Crabs and Lancers into Manta Worldshell push",
  race: "fish",
  avatar: "crab",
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
    const gasCap = gas > 500 ? 1 : 3;
    for (const r of vents) {
      const on = workers.filter((w) => w.order.kind === "gather" && w.order.targetId === r.id).length + ctx.units.filter((w) => w.inside === r.id).length;
      if (on > gasCap) {
        for (const w of workers.filter((x) => x.order.kind === "gather" && x.order.targetId === r.id && !x.carrying).slice(0, on - gasCap)) {
          mine(w);
        }
      }
      const free = workers.filter((w) => w.order.kind === "gather" && patches.has(w.order.targetId ?? -1) && !w.carrying && w.id !== mem.walker);
      for (let i = on; i < gasCap && free.length; i++) {
        free.splice(free.indexOf(ctx.math.nearest(r, free)), 1)[0].gather(r);
      }
    }
    for (const w of workers) if (w.idle && w.id !== mem.walker) mine(w);
    let room = 0;
    for (const h of readyHalls) room += (fieldOf.get(h.id)?.length ?? 0) * 2;
    const wantWorkers = Math.min(54, room + vents.length * 3 + (halls.length < 3 ? 4 : 0));
    for (const h of readyHalls) {
      if (h.type === "throne" && h.queue.length === 0 && workers.length < wantWorkers && minerals >= 50 && sup < me.supplyMax) {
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
    const beacons = ctx.buildings.filter((b) => b.type === "beacon" && b.built);
    const builder = () => workers.find((w) => w.order.kind === "gather" && !w.carrying && w.id !== mem.walker) ?? workers.find((w) => w.idle);
    const place = (t, near) => {
      const d = ctx.data.building(t);
      if (!d || minerals < d.minerals || gas < d.gas || (refused[t] ?? 0) > ctx.tick) return false;
      const w = builder();
      if (!w) return false;
      const anchors = near ? [near] : t === "vent" ? [...readyHalls] : t === "beacon" ? [yard, home, ...readyHalls] : [...beacons, yard, home, ...readyHalls];
      for (const a of anchors) {
        const spot = ctx.map.findPlacement(t, a, 12);
        if (spot) {
          w.build(t, spot);
          minerals -= d.minerals;
          gas -= d.gas;
          return true;
        }
      }
      return false;
    };
    const buildingBeacons = ctx.buildings.filter((b) => b.type === "beacon" && !b.built).length + workers.filter((w) => w.order.buildType === "beacon").length;
    const beaconMin = Math.max(1, Math.ceil(has("grotto") / 2) + (has("tide-archive") > 0 ? 1 : 0));
    if (me.supplyMax < 200 && (me.supplyMax - sup <= 6 || has("beacon") < beaconMin) && buildingBeacons < 2) {
      place("beacon");
    }
    const hallsWanted = sup >= 95 ? 4 : sup >= 48 ? 3 : sup >= 22 ? 2 : 1;
    const skip = mem.skip ?? (mem.skip = {});
    if (mem.tried) {
      const t = mem.tried;
      mem.tried = void 0;
      const accepted = workers.some((w) => w.order.buildType === "throne") || halls.some((h) => dist(h, t) < 8);
      if (!accepted) skip[`${t.tx},${t.ty}`] = ctx.tick + 3e3;
    }
    const expanding = halls.length < hallsWanted && !workers.some((w) => w.order.buildType === "throne");
    if (expanding && minerals >= 400) {
      const taken = (b) => ctx.buildings.some((x) => dist(x, b) < 8) || Object.values(seen).some((x) => dist(x, b) < 8);
      const open = ctx.map.bases.filter(
        (b) => !taken(b) && (skip[`${b.tx},${b.ty}`] ?? -1) < ctx.tick && (!ctx.map.explored(b.tx, b.ty) || ctx.map.canPlace("throne", b.tx, b.ty))
      );
      const spotAt = (b) => {
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (ctx.map.canPlace("throne", b.tx + dx, b.ty + dy)) return { x: b.tx + dx, y: b.ty + dy };
        }
        return null;
      };
      const base = open.sort((a, b) => (ctx.map.pathDistance(home, a) ?? 1e9) - (ctx.map.pathDistance(home, b) ?? 1e9))[0];
      const w = workers.find((x) => x.id === mem.walker) ?? builder();
      if (base && w) {
        mem.walker = w.id;
        const spot = ctx.map.explored(base.tx, base.ty) ? spotAt(base) : null;
        if (spot) {
          w.build("throne", spot);
          mem.tried = { tx: base.tx, ty: base.ty, x: base.x, y: base.y };
        } else if (w.order.kind !== "move" && dist(w, base) > 3) {
          const to = walk(base);
          if (to) w.move(to);
        }
        minerals -= 400;
      }
    }
    const grottosWanted = Math.min(4, Math.max(1, Math.floor(workers.length / 12) + 1));
    const readyArchive = ctx.buildings.some((b) => b.type === "tide-archive" && b.built);
    const readySanctum = ctx.buildings.some((b) => b.type === "leviathan-sanctum" && b.built);
    const buildOrder = [
      ["grotto", 1, 10],
      ["vent", 1, 14],
      ["nacre-forge", 1, 18],
      ["grotto", 2, 22],
      ["vent", 2, 26],
      ["tide-archive", 1, 28],
      ["skyreef", 1, 34],
      ["grotto", grottosWanted, 40],
      ["leviathan-sanctum", 1, 60],
      ["abyss-forge", 1, 68],
      ["skyreef", 2, 76],
      ["vent", 4, 55]
    ];
    for (const [t, n, minSup] of buildOrder) {
      if (sup < minSup || has(t) >= n) continue;
      if (t === "vent" && !ctx.resources.some((r) => r.kind === "geyser" && readyHalls.some((h) => dist(h, r) < 10))) continue;
      if (t === "tide-archive" && !ctx.buildings.some((b) => b.type === "grotto" && b.built)) continue;
      if (t === "skyreef" && !readyArchive) continue;
      if (t === "leviathan-sanctum" && !readyArchive) continue;
      if (t === "abyss-forge" && !readySanctum) continue;
      if (place(t)) break;
    }
    if (ctx.buildings.some((b) => b.type === "nacre-forge" && b.built) && sup >= 36) {
      const spireCount = has("coral-spire");
      if (spireCount < Math.min(3, readyHalls.length)) {
        const d = dist(home, foeStart) || 1;
        place("coral-spire", { x: home.x + (foeStart.x - home.x) / d * 5, y: home.y + (foeStart.y - home.y) / d * 5 });
      }
      if (has("sonar-polyp") < 1 && sup >= 45) {
        const d = dist(home, foeStart) || 1;
        place("sonar-polyp", { x: home.x + (foeStart.x - home.x) / d * 4, y: home.y + (foeStart.y - home.y) / d * 4 });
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
        } else if (readyArchive && !learned("barbed-spines") && minerals >= 150 && gas >= 150) {
          b.research("barbed-spines");
          minerals -= 150;
          gas -= 150;
        }
      } else if (b.type === "tide-archive") {
        if (!learned("riptide-leap") && minerals >= 150 && gas >= 150) {
          b.research("riptide-leap");
          minerals -= 150;
          gas -= 150;
        }
      }
    }
    const crabs = army.filter((u) => u.type === "crab").length;
    const archers = army.filter((u) => u.type === "archer").length;
    const puffers = army.filter((u) => u.type === "puffer").length;
    const mantas = army.filter((u) => u.type === "manta").length;
    const fliers = army.filter((u) => u.type === "flyingfish").length;
    const turtles = army.filter((u) => u.type === "turtle").length;
    const jellies = army.filter((u) => u.type === "jelly").length;
    const train = (b, unit) => {
      const d = ctx.data.unit(unit);
      if (!d || minerals < d.minerals || gas < d.gas || sup + d.supply > me.supplyMax) return false;
      b.train(unit);
      minerals -= d.minerals;
      gas -= d.gas;
      return true;
    };
    for (const b of ctx.buildings) {
      if (!b.built || b.queue.length >= 2) continue;
      if (b.type === "abyss-forge") {
        if (turtles === 0 && !ctx.buildings.some((x) => x.queue.some((q) => q.id === "turtle"))) {
          if (train(b, "turtle")) continue;
        }
        train(b, "hammerhead");
      } else if (b.type === "skyreef") {
        if (jellies === 0 && !ctx.buildings.some((x) => x.queue.some((q) => q.id === "jelly"))) {
          if (train(b, "jelly")) continue;
        }
        if (fliers < 3 && ctx.enemies.some((e) => e.air)) {
          if (train(b, "flyingfish")) continue;
        }
        if (mantas < 6) train(b, "manta");
        else train(b, "whale");
      } else if (b.type === "grotto") {
        if (readyArchive && puffers < Math.max(2, Math.floor(archers / 3))) {
          if (train(b, "puffer")) continue;
        }
        if (crabs < Math.max(3, Math.floor(archers * 0.6))) {
          if (train(b, "crab")) continue;
        }
        if (!train(b, "archer")) train(b, "crab");
      }
    }
    if (!army.length) return;
    const raiders = ctx.enemies.filter(
      (e) => !e.isBuilding && ctx.buildings.some((b) => dist(b, e) < 13) && (!e.worker || dist(e, home) < 14)
    );
    const guard = ctx.math.centroid(raiders);
    const hc = ctx.math.centroid(halls) ?? home;
    const hd = dist(hc, foeStart) || 1;
    const rally = walk({ x: hc.x + (foeStart.x - hc.x) / hd * 6, y: hc.y + (foeStart.y - hc.y) / hd * 6 }) ?? home;
    const waveThresh = mem.wave ? Math.min(85, 36 + mem.wave * 10) : 28;
    const pushing = !guard && (sup >= waveThresh || mem.goal !== void 0 && army.length >= 6);
    if (pushing && !mem.goal) mem.wave = (mem.wave ?? 0) + 1;
    if (!pushing) mem.goal = void 0;
    if (pushing) {
      const cur = mem.goal;
      const cleared = cur && dist(army[0], cur) < 6 && !ctx.enemies.some((e) => dist(e, cur) < 10);
      if (!cur || cleared || ctx.tick - (mem.goalAt ?? 0) > 1200) {
        if (cur && cleared) {
          for (const k in seen) if (dist(seen[k], cur) < 10) delete seen[k];
        }
        const known = Object.values(seen).sort((a, b) => (b.hall ? 1 : 0) - (a.hall ? 1 : 0) || dist(home, a) - dist(home, b));
        const unseen = ctx.map.bases.filter((b) => !ctx.map.visible(Math.floor(b.x), Math.floor(b.y)) && dist(b, home) > 20);
        const pick = known[0] ?? ctx.map.enemyStarts.find((b) => !ctx.map.explored(b.tx, b.ty)) ?? ctx.rng.pick(unseen) ?? foeStart;
        mem.goal = walk(pick) ?? foeStart;
        mem.goalAt = ctx.tick;
      }
    }
    const dest = guard ?? mem.goal ?? rally;
    const movers = [];
    const nearEnemies = (u, r) => ctx.enemies.filter((e) => dist(u, e) <= r);
    for (const u of army) {
      const cur = u.hp + u.shields;
      const max = u.maxHp + u.maxShields;
      if (!guard && u.type !== "jelly" && u.shields <= 2 && cur < max * 0.4) {
        if (dist(u, home) > 5 && !heading(u, "move", home, 3)) u.move(home);
        continue;
      }
      if (u.type === "jelly") {
        const anchor = ctx.math.centroid(army.filter((x) => x.type !== "jelly")) ?? dest;
        if (dist(u, anchor) > 3.5 && !heading(u, "move", anchor, 3)) u.move(anchor);
        continue;
      }
      if (u.type === "puffer" && !u.stunned && !(u.cooldowns["inflate"] ?? 0)) {
        const closeGround = nearEnemies(u, 1.6).filter((e) => !e.isBuilding && !e.air);
        if (closeGround.length >= 2) {
          u.cast("inflate");
          continue;
        }
      }
      if (u.type === "manta" && !u.stunned && !(u.cooldowns["surge"] ?? 0)) {
        if (nearEnemies(u, 6.5).length > 0) {
          u.cast("surge");
          continue;
        }
      }
      if (u.type === "flyingfish" && !u.stunned && !(u.cooldowns["spout"] ?? 0)) {
        const target = nearEnemies(u, 6).find((e) => !e.isBuilding && !e.worker);
        if (target) {
          u.cast("spout", target);
          continue;
        }
      }
      if (u.type === "turtle") {
        if (!u.stunned && !(u.cooldowns["sanctuary"] ?? 0) && nearEnemies(u, 8).length > 0) {
          u.cast("sanctuary");
          continue;
        }
        if (!u.stunned && !(u.cooldowns["undertow"] ?? 0)) {
          const target = nearEnemies(u, 9.5).find((e) => !e.isBuilding && !e.worker);
          if (target) {
            u.cast("undertow", target);
            continue;
          }
        }
      }
      if (u.type === "archer" && me.upgrades.includes("riptide-leap") && !u.stunned && !(u.cooldowns["leap"] ?? 0)) {
        const nearFoe = ctx.math.nearest(u, ctx.enemies.filter((e) => !e.isBuilding && !e.air));
        if (nearFoe && dist(u, nearFoe) < 2.2) {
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
