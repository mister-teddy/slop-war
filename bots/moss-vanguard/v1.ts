// users/moss-badger/bots/moss-vanguard/index.ts
import { defineBot } from "@slopwar/api";
var index_default = defineBot({
  id: "moss-vanguard",
  name: "Moss Vanguard",
  desc: "Sunbulb turf, Shellnuts, Emberpods and Duskcaps",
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
      onPatch.set(best, (onPatch.get(best) ?? 0) + 1);
      onHall.set(h.id, (onHall.get(h.id) ?? 0) + 1);
      w.gather(best);
    };
    const cups = ctx.resources.filter(
      (r) => r.kind === "refinery" && r.owner === me.index && r.amount > 0 && ctx.buildings.some((b) => b.id === r.id && b.built)
    );
    const wantPerCup = gas > 450 ? 1 : 3;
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
    let room = 0;
    for (const h of readyHalls) room += (fieldOf.get(h.id)?.length ?? 0) * 2;
    const wantWorkers = Math.min(40, room + cups.length * 3 + (halls.length < 3 ? 4 : 0));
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
            if (blocks.some(
              (b) => b.tx < tx + w + 1 && b.tx + b.tw > tx - 1 && b.ty < ty + h + 1 && b.ty + b.th > ty - 1
            )) {
              continue;
            }
            return { x: tx, y: ty };
          }
        }
      }
      return null;
    };
    const place = (t, near) => {
      const d = ctx.data.building(t);
      if (!d || minerals < d.minerals || gas < d.gas || (refused[t] ?? 0) > ctx.tick) return false;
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
    if (me.supplyMax < 200 && me.supplyMax - sup <= 3 + groves && bulbsInFlight < 2) {
      place("sunbulb");
    }
    const hallsWanted = sup >= 75 ? 3 : sup >= 26 ? 2 : 1;
    const skip = mem.skip ?? (mem.skip = {});
    if (mem.tried) {
      const t = mem.tried;
      mem.tried = void 0;
      const accepted = workers.some((w) => w.order.buildType === "sunbloom-heart") || halls.some((h) => dist(h, t) < 8);
      if (!accepted) skip[`${t.tx},${t.ty}`] = ctx.tick + 2400;
    }
    if (halls.length < hallsWanted && !workers.some((w) => w.order.buildType === "sunbloom-heart") && minerals >= 400) {
      const taken = (b) => ctx.buildings.some((x) => dist(x, b) < 8) || Object.values(seen).some((x) => dist(x, b) < 8);
      const open = ctx.map.bases.filter(
        (b) => !taken(b) && (skip[`${b.tx},${b.ty}`] ?? -1) < ctx.tick && (!ctx.map.explored(b.tx, b.ty) || ctx.map.canPlace("sunbloom-heart", b.tx, b.ty))
      );
      const base = open.sort((a, b) => (ctx.map.pathDistance(home, a) ?? 1e9) - (ctx.map.pathDistance(home, b) ?? 1e9))[0];
      const w = workers.find((x) => x.id === mem.walker) ?? builder();
      if (base && w) {
        mem.walker = w.id;
        if (ctx.map.explored(base.tx, base.ty) && ctx.map.canPlace("sunbloom-heart", base.tx, base.ty)) {
          w.build("sunbloom-heart", { x: base.tx, y: base.ty });
          mem.tried = { tx: base.tx, ty: base.ty, x: base.x, y: base.y };
          minerals -= 400;
        } else if (w.order.kind !== "move" && dist(w, base) > 3) {
          const to = walk(base);
          if (to) w.move(to);
        }
      }
    }
    if (sup >= 10 && has("potting-grove") < 1) place("potting-grove");
    if (has("potting-grove") >= 1 && has("nectar-well") < Math.min(2, readyHalls.length)) {
      if (ctx.resources.some((r) => r.kind === "geyser" && readyHalls.some((h) => dist(h, r) < 10))) place("nectar-well");
    }
    const hasElder = ctx.buildings.some(
      (b) => (b.type === "elder-sunbloom" || b.type === "solstice-crown") && b.built
    );
    const hasSolstice = ctx.buildings.some((b) => b.type === "solstice-crown" && b.built);
    const morphingHall = ctx.buildings.some((b) => b.queue.some((q) => q.kind === "morph"));
    if (has("potting-grove") >= 1 && !hasElder && !morphingHall && minerals >= 150 && gas >= 100) {
      const h = readyHalls.find((b) => b.type === "sunbloom-heart" && b.queue.length === 0);
      if (h && h.type === "sunbloom-heart") {
        h.morph("elder-sunbloom");
        minerals -= 150;
        gas -= 100;
      }
    }
    if (hasElder && !hasSolstice && !morphingHall && sup >= 55 && minerals >= 250 && gas >= 200) {
      const h = readyHalls.find((b) => b.type === "elder-sunbloom" && b.queue.length === 0);
      if (h && h.type === "elder-sunbloom") {
        h.morph("solstice-crown");
        minerals -= 250;
        gas -= 200;
      }
    }
    if (sup >= 28 && has("potting-grove") < 2) place("potting-grove");
    if (sup >= 52 && has("potting-grove") < 3) place("potting-grove");
    if (sup >= 78 && has("potting-grove") < 4) place("potting-grove");
    if (sup >= 38 && readyHalls.length >= 2) {
      const nat = readyHalls[1];
      const nearSpitter = ctx.buildings.some((b) => b.type === "podspitter" && dist(b, nat) < 9);
      if (!nearSpitter) {
        const d = dist(nat, foeStart) || 1;
        place("podspitter", {
          x: nat.x + (foeStart.x - nat.x) / d * 4,
          y: nat.y + (foeStart.y - nat.y) / d * 4
        });
      }
    }
    if (!mem.scouted && has("potting-grove") >= 1 && ctx.map.enemyStarts.length > 0) {
      const s = builder();
      if (s) {
        mem.scouted = true;
        s.move(ctx.map.enemyStarts[0]);
      }
    }
    const learned = (r) => me.upgrades.includes(r) || ctx.buildings.some((b) => b.queue.some((q) => q.kind === "research" && q.id === r));
    const shellnuts = army.filter((u) => u.type === "shellnut").length;
    const sprouts = army.filter((u) => u.type === "tumblepea").length;
    const cinderpods = army.filter((u) => u.type === "cinderpod").length;
    const reedpaws = army.filter((u) => u.type === "reedpaw").length;
    const glowgourds = army.filter((u) => u.type === "glowgourd").length;
    const duskcaps = army.filter((u) => u.type === "duskcap").length;
    for (const b of ctx.buildings) {
      if (b.type !== "potting-grove" || !b.built || b.queue.length > 0) continue;
      if (shellnuts >= 2 && !learned("hardened-rind") && minerals >= 100 && gas >= 100) {
        b.research("hardened-rind");
        minerals -= 100;
        gas -= 100;
        continue;
      }
      if (sprouts >= 4 && !learned("rapid-volley") && minerals >= 100 && gas >= 100) {
        b.research("rapid-volley");
        minerals -= 100;
        gas -= 100;
        continue;
      }
      if (hasSolstice && duskcaps >= 1 && !learned("deep-roots") && minerals >= 200 && gas >= 200) {
        b.research("deep-roots");
        minerals -= 200;
        gas -= 200;
        continue;
      }
      const dc = ctx.data.unit("duskcap");
      const gg = ctx.data.unit("glowgourd");
      const sn = ctx.data.unit("shellnut");
      const cp = ctx.data.unit("cinderpod");
      const rp = ctx.data.unit("reedpaw");
      const tp = ctx.data.unit("tumblepea");
      if (hasSolstice && dc && duskcaps < 3 && minerals >= dc.minerals && gas >= dc.gas && sup + dc.supply <= me.supplyMax) {
        b.train("duskcap");
        minerals -= dc.minerals;
        gas -= dc.gas;
      } else if (hasElder && gg && glowgourds < 1 && army.length >= 6 && minerals >= gg.minerals && gas >= gg.gas && sup + gg.supply <= me.supplyMax) {
        b.train("glowgourd");
        minerals -= gg.minerals;
        gas -= gg.gas;
      } else if (sn && shellnuts * 4 < army.length + 2 && shellnuts < 6 && minerals >= sn.minerals && gas >= sn.gas && sup + sn.supply <= me.supplyMax) {
        b.train("shellnut");
        minerals -= sn.minerals;
        gas -= sn.gas;
      } else if (hasElder && cp && cinderpods <= reedpaws && minerals >= cp.minerals && gas >= cp.gas && sup + cp.supply <= me.supplyMax) {
        b.train("cinderpod");
        minerals -= cp.minerals;
        gas -= cp.gas;
      } else if (hasElder && rp && reedpaws < 6 && minerals >= rp.minerals && gas >= rp.gas && sup + rp.supply <= me.supplyMax) {
        b.train("reedpaw");
        minerals -= rp.minerals;
        gas -= rp.gas;
      } else if (tp && minerals >= tp.minerals && gas >= tp.gas && sup + tp.supply <= me.supplyMax) {
        b.train("tumblepea");
        minerals -= tp.minerals;
        gas -= tp.gas;
      }
    }
    if (!army.length) return;
    const armySupply = army.reduce((acc, u) => acc + (ctx.data.unit(u.type)?.supply ?? 1), 0);
    const raiders = ctx.enemies.filter((e) => !e.isBuilding && ctx.buildings.some((b) => dist(b, e) < 14));
    const rally = walk({
      x: home.x + (foeStart.x - home.x) / (dist(home, foeStart) || 1) * 9,
      y: home.y + (foeStart.y - home.y) / (dist(home, foeStart) || 1) * 9
    }) ?? home;
    if (raiders.length > 0) {
      mem.goal = ctx.math.centroid(raiders) ?? home;
    } else {
      if (mem.state !== "attack" && armySupply >= 26) mem.state = "attack";
      else if (mem.state === "attack" && armySupply < 8) mem.state = "build";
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
    const movers = [];
    for (const u of army) {
      const nearFoe = ctx.math.nearest(u, ctx.enemies);
      if (u.type === "shellnut" && nearFoe && dist(u, nearFoe) <= 3 && !u.stunned && !(u.cooldowns["taunt"] ?? 0)) {
        u.cast("taunt");
      } else if (u.type === "tumblepea" && nearFoe && dist(u, nearFoe) <= 12 && me.upgrades.includes("rapid-volley") && !u.stunned && !(u.cooldowns["volley"] ?? 0)) {
        u.cast("volley");
      } else if (u.type === "duskcap" && nearFoe && dist(u, nearFoe) <= 3 && !u.stunned && !(u.cooldowns["sporeFog"] ?? 0)) {
        u.cast("sporeFog");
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
