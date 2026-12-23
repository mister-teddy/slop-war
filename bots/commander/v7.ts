// users/mister-teddy/bots/commander/index.ts
import { defineBot as defineBot2 } from "@slopwar/api";

// users/mister-teddy/bots/commander/brain.ts
import {
  defineBot
} from "@slopwar/api";
var d2 = (a, b) => {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
};
var dist = (a, b) => Math.sqrt(d2(a, b));
var sourcesOf = (u) => u.morphFrom ? [u.morphFrom] : u.mergeFrom ? [...u.mergeFrom] : [];
var grown = (u) => !!u && sourcesOf(u).length > 0;
var REVIVE = 0.6;
var CAMP_WORTH = { small: 650, medium: 1400, large: 2800 };
var DETOUR = 20;
var ALTAR_AT = 30;
var SECOND_AT = 26;
var GUARDED = 144;
function buildProfile(ctx) {
  const race = ctx.data.race();
  if (!race) return null;
  const eggs = race.mechanics.production === "eggs";
  const bd = (k) => ctx.data.building(k);
  const allB = ctx.data.allBuildings();
  const allU = ctx.data.allUnits();
  const upgradeOf = {};
  for (const b of allB) for (const m of b.morphs) if (!upgradeOf[m]) upgradeOf[m] = b.type;
  const unitByKey = {};
  for (const u of allU) unitByKey[u.type] = u;
  const needsOf = (u, seen, depth) => {
    const out = [];
    const addB = (id) => {
      if (seen[id] || !bd(id)) return;
      seen[id] = true;
      out.push(id);
      const b = bd(id);
      if (!b) return;
      for (const r of b.requires) addB(r);
      const up = upgradeOf[id];
      if (up) addB(up);
    };
    for (const r of u.requires) addB(r);
    if (!eggs && u.from.length) {
      const p = u.from.find((f) => !bd(f)?.townhall && !upgradeOf[f]) ?? u.from[0];
      if (p) addB(p);
    }
    if (depth < 4) {
      for (const k of sourcesOf(u)) {
        const src = unitByKey[k];
        if (src) {
          for (const x of needsOf(src, seen, depth + 1)) if (out.indexOf(x) < 0) out.push(x);
        }
      }
    }
    return out;
  };
  const isMode = (k) => !!ctx.data.ability(k)?.mode;
  const comp = [];
  const needs = {};
  const growth = [];
  const toggles = {};
  const spells = {};
  let detectorUnit = "";
  let detTier = 9;
  for (const u of allU) {
    const on = u.abilities.find((a) => isMode(a) && ctx.data.ability(a)?.mode !== "base");
    const off = u.abilities.find((a) => ctx.data.ability(a)?.mode === "base");
    if (on && off) toggles[u.type] = [on, off];
    if (u.worker) continue;
    if (!u.trainable && !grown(u)) continue;
    needs[u.type] = needsOf(u, {}, 0);
    if (grown(u)) growth.push([sourcesOf(u), u.type]);
    spells[u.type] = u.abilities.filter((a) => !isMode(a) && a !== "gather" && a !== "return" && a !== "repair" && a !== "build");
    const armed = u.weapons.length > 0 || u.modes.some((md) => md.weapons.length > 0);
    if (u.detector && !armed) {
      if (u.tier < detTier) {
        detTier = u.tier;
        detectorUnit = u.type;
      }
      continue;
    }
    if (!armed && !(spells[u.type] ?? []).length) continue;
    const e = { unit: u.type, support: !armed, core: false, max: 999, tier: u.tier };
    if (!armed) e.max = 3;
    if (u.weapons.some((w) => w.suicide)) e.max = 12;
    if (u.limit) e.max = Math.min(e.max, u.limit);
    if (u.hero) e.max = 1;
    if (u.attributes.indexOf("massive") >= 0 && u.supply >= 8) e.max = 1;
    comp.push(e);
  }
  const mix = { air: 0.2, armored: 0.35, light: 0.4 };
  const bestEff = [0, 0, 0, 0];
  let bestAA = "";
  let bestAAEff = 0;
  for (const c of comp) {
    const u = unitByKey[c.unit];
    if (!u || c.support) continue;
    const ef = unitEff(ctx, u, mix);
    for (let t = c.tier; t < bestEff.length; t++) if (ef.eff > bestEff[t]) bestEff[t] = ef.eff;
    if (ef.air > 0 && ef.eff > bestAAEff) {
      bestAAEff = ef.eff;
      bestAA = c.unit;
    }
  }
  for (const c of comp) {
    const u = unitByKey[c.unit];
    if (!u) continue;
    c.core = u.hero || c.unit === bestAA || !c.support && unitEff(ctx, u, mix).eff >= bestEff[c.tier] * (c.tier === 1 ? 0.3 : 0.45);
  }
  const techs = allB.filter((b) => b.role === "tech").sort((a, b) => a.minerals + a.gas - (b.minerals + b.gas) || (a.type < b.type ? -1 : 1));
  const producers = allB.filter((b) => b.trains.length > 0 && !b.townhall && !upgradeOf[b.type]).map((b) => b.type);
  let firstProd = "";
  const effOf = (k) => {
    const u = unitByKey[k];
    return u ? unitEff(ctx, u, mix).eff : 0;
  };
  const t1 = comp.filter((c) => c.tier === 1 && c.core && !grown(unitByKey[c.unit]) && (unitByKey[c.unit]?.weapons ?? []).some((w) => w.targets !== "air")).sort((a, b) => effOf(b.unit) - effOf(a.unit) || (a.unit < b.unit ? -1 : 1));
  const openNow = (b) => (bd(b)?.requires ?? []).every((r) => !!bd(r)?.townhall || r === race.supplyBuilding);
  for (const c of t1) {
    const u = unitByKey[c.unit];
    if (!u) continue;
    const prod = eggs ? void 0 : u.from.find((b) => !bd(b)?.townhall && !upgradeOf[b]);
    const unlock = u.requires.filter((b) => !bd(b)?.townhall && !upgradeOf[b]);
    if (unlock.length > 1 || prod && unlock.length && unlock[0] !== prod) continue;
    const pick = prod ?? unlock[0];
    if (pick && openNow(pick)) {
      firstProd = pick;
      break;
    }
  }
  const abilityUnlocks = {};
  for (const u of allU) for (const a of u.abilities) {
    const ad = ctx.data.ability(a);
    if (ad?.requires) abilityUnlocks[ad.requires] = true;
  }
  const research = race.research.map((k) => ctx.data.research(k)).filter((r) => !!r).sort((a, b) => (abilityUnlocks[a.key] ? 0 : 1) - (abilityUnlocks[b.key] ? 0 : 1) || a.minerals + a.gas - (b.minerals + b.gas) || (a.key < b.key ? -1 : 1)).map((r) => r.key);
  const researchB = allB.filter((b) => b.role === "research").map((b) => b.type);
  const defs = allB.filter((b) => b.role === "defense" && b.minerals > 0);
  const defense = defs.filter((b) => b.gas === 0 && b.minerals >= 120).sort((a, b) => a.minerals - b.minerals)[0]?.type ?? defs.sort((a, b) => a.minerals - b.minerals)[0]?.type ?? "";
  const detectors = defs.filter((b) => b.detector && b.minerals <= 260).map((b) => b.type);
  return {
    eggs,
    construct: race.mechanics.build === "construct" || race.mechanics.build === "crew",
    heroes: comp.filter((c) => unitByKey[c.unit]?.hero).map((c) => c.unit).sort((a, b) => cost(unitByKey[a]) - cost(unitByKey[b]) || (a < b ? -1 : 1)),
    freeHeroes: race.mechanics.heroes === "free",
    worker: race.worker,
    hall: race.townhall,
    supply: race.supplyBuilding ?? "",
    gas: race.refineryBuilding ?? "",
    comp,
    needs,
    firstProd,
    tech2: techs[0]?.type ?? "",
    tech3: techs[1]?.type ?? "",
    producers,
    research,
    researchB,
    defense,
    detectors,
    detectorUnit,
    growth,
    upgradeOf,
    toggles,
    spells
  };
}
function unitDps(u, mix) {
  let ground = 0;
  let air = 0;
  const sets = [u.weapons];
  for (const md of u.modes) sets.push(md.weapons);
  for (const ws of sets) {
    let g = 0;
    let a = 0;
    for (const w of ws) {
      const bonus = (w.bonus.armored ?? 0) * mix.armored + (w.bonus.light ?? 0) * mix.light;
      const hit = Math.max(0.5, w.damage + bonus - 1);
      let dps = w.suicide ? hit * w.hits * 0.35 : hit * w.hits / Math.max(0.1, w.cooldown);
      dps *= 1 + 0.6 * w.splashRadius;
      if (w.range <= 1) dps *= 0.6;
      else if (w.range >= 5) dps *= 1.15;
      if (w.targets !== "air") g += dps;
      if (w.targets !== "ground") a += dps;
    }
    if (ws !== u.weapons) {
      g *= 0.8;
      a *= 0.8;
    }
    if (g + a > ground + air) {
      ground = g;
      air = a;
    }
  }
  return { ground, air };
}
function unitEff(ctx, u, mix) {
  const d = unitDps(u, mix);
  const dps = d.ground * (1 - mix.air) + d.air * mix.air;
  const hp = (u.hp + u.shields) * (1 + u.armor * 0.08);
  const costOf = (x, depth) => {
    let c2 = x.minerals + 0.8 * x.gas;
    if (depth < 4) for (const k of sourcesOf(x)) {
      const src = ctx.data.unit(k);
      if (src) c2 += costOf(src, depth + 1);
    }
    return c2;
  };
  const c = Math.max(10, costOf(u, 0));
  return { eff: dps * hp * 100 / (c * c), air: d.air };
}
function cost(u) {
  return u ? u.minerals + u.gas : 1e9;
}
function makeOpening(ctx, p) {
  const op = [];
  const step = (s, id) => {
    if (id) op.push({ s, build: id });
  };
  const hallFirst = !p.eggs && ctx.data.race()?.mechanics.build === "morph";
  if (hallFirst) op.push({ s: 15, expand: true });
  step(15, p.firstProd);
  step(16, p.gas);
  if (!hallFirst) op.push({ s: p.eggs ? 17 : 19, expand: true });
  const altar = p.heroes.length ? ctx.data.unit(p.heroes[0])?.from[0] ?? "" : "";
  step(21, p.gas);
  step(26, p.tech2);
  if (altar !== p.firstProd) step(ALTAR_AT, altar);
  op.push({ s: 42, expand: true });
  step(66, p.tech3);
  op.push({ s: 80, expand: true });
  return op;
}
function initMem(ctx, lv) {
  const raw = ctx.memory;
  if (raw.v === 1 && raw.prof) return raw;
  const prof = buildProfile(ctx);
  if (!prof) return null;
  const m = {
    v: 1,
    prof,
    op: makeOpening(ctx, prof),
    step: 0,
    state: "gather",
    attackSupply: lv.attackSupply,
    attackStrength: 0,
    target: null,
    lastAmove: -1e3,
    enemyMem: {},
    enemyAir: 0,
    enemyLight: 0,
    enemyArmored: 0,
    enemyArmy: 0,
    enemyValue: 0,
    foes: {},
    foesSeen: 0,
    cloakSeen: false,
    ghostHits: 0,
    scoutId: 0,
    scoutDone: false,
    peekId: 0,
    peekAt: 0,
    retreatAt: -1e4,
    expandWorker: 0,
    expandTries: {},
    baseDist: [],
    searchIdx: 0,
    bad: {},
    modeIdle: {},
    badTiles: {},
    noSpot: {},
    sky: false,
    camp: -1,
    expandBase: -1,
    expandAt: 0,
    defStart: 0,
    defPeak: 0
  };
  Object.assign(ctx.memory, m);
  return ctx.memory;
}
function techHas(ctx, k) {
  return (ctx.me.tech[k] ?? 0) > 0;
}
function techMet(ctx, req) {
  for (const r of req) if (!techHas(ctx, r)) return false;
  return true;
}
function afford(s, m, g) {
  return s.minerals >= m && s.gas >= g;
}
function spend(s, m, g) {
  s.minerals -= m;
  s.gas -= g;
}
var supplyCache = {};
function enemySupply(ctx, e) {
  const k = e.defId;
  let v = supplyCache[k];
  if (v === void 0) {
    const d = ctx.data.unit(e.type, e.race);
    v = d ? Math.max(0.5, d.supply) : 1;
    supplyCache[k] = v;
  }
  return v;
}
function snapshot(ctx, m, lv) {
  const p = m.prof;
  const halls = [];
  const builtHalls = [];
  const workers = [];
  const army = [];
  const walkers2 = [];
  const unitCount = {};
  const bCount = {};
  const bDone = {};
  let armySupply = 0;
  let pendingSupply = 0;
  const gasOf = {};
  const inc = (r, k, n = 1) => {
    r[k] = (r[k] ?? 0) + n;
  };
  for (const b of ctx.buildings) {
    if (b.role === "townhall" || ctx.data.building(b.type)?.townhall) {
      halls.push(b);
      if (b.built) builtHalls.push(b);
    }
    let t = b.type;
    let guard = 0;
    while (t && guard++ < 6) {
      inc(bCount, t);
      if (b.built) inc(bDone, t);
      t = p.upgradeOf[t];
    }
    if (!b.built && (b.type !== p.hall || b.progress > 0.75)) pendingSupply += ctx.data.building(b.type)?.providesSupply ?? 0;
    for (const q of b.queue) {
      if (q.kind === "unit") inc(unitCount, q.id);
      else if (q.kind === "morph") inc(bCount, q.id);
    }
  }
  const unitData = (k) => ctx.data.unit(k);
  const refineries = {};
  for (const r of ctx.resources) if (r.kind === "refinery" && r.owner === ctx.me.index) refineries[String(r.id)] = true;
  for (const u of ctx.units) {
    inc(unitCount, u.type);
    if (u.morphingTo) inc(unitCount, u.morphingTo);
    if (u.worker) {
      workers.push(u);
      const g = u.inside || (u.order.kind === "gather" ? u.order.targetId ?? 0 : 0);
      if (g && refineries[String(g)]) gasOf[String(u.id)] = g;
      else if (u.carrying === "gas" && u.order.kind === "return") gasOf[String(u.id)] = -1;
      if (u.order.kind === "build" && u.order.buildType) {
        inc(bCount, u.order.buildType);
        if (u.order.buildType !== p.hall) pendingSupply += ctx.data.building(u.order.buildType)?.providesSupply ?? 0;
      }
      continue;
    }
    if (u.rootsAs) {
      walkers2.push(u);
      inc(bCount, u.rootsAs);
      if (m.state === "attack" && ctx.data.building(u.rootsAs)?.role === "defense") army.push(u);
    } else if (p.needs[u.type] !== void 0 || u.detector) {
      army.push(u);
      if (!m.sky || u.air) armySupply += unitData(u.type)?.supply ?? 1;
    } else {
      const d = unitData(u.type);
      if (d && d.weapons.length && d.summonedBy.length) army.push(u);
    }
  }
  for (const e of ctx.eggs) if (e.hatching) inc(unitCount, e.hatching);
  const keepOut = [];
  for (const h of halls) {
    let x0 = h.tx;
    let y0 = h.ty;
    let x1 = h.tx + h.tw;
    let y1 = h.ty + h.th;
    for (const r of ctx.resources) {
      if (r.kind === "refinery") continue;
      if (d2(r, h) > 121) continue;
      if (r.tx < x0) x0 = r.tx;
      if (r.ty < y0) y0 = r.ty;
      if (r.tx + 2 > x1) x1 = r.tx + 2;
      if (r.ty + 2 > y1) y1 = r.ty + 2;
    }
    keepOut.push({ x0: x0 - 1, y0: y0 - 1, x1: x1 + 1, y1: y1 + 1 });
  }
  let main;
  let bd = 1e18;
  for (const h of builtHalls) {
    const dd = d2(h, ctx.me.startPos);
    if (dd < bd) {
      bd = dd;
      main = h;
    }
  }
  const es = ctx.map.enemyStarts[0];
  const enemyStart = es ? { x: es.x, y: es.y } : { x: ctx.map.width / 2, y: ctx.map.height / 2 };
  return {
    halls,
    builtHalls,
    workers,
    army,
    walkers: walkers2,
    armySupply,
    unitCount,
    bCount,
    bDone,
    pendingSupply,
    gasOf,
    cmds: 0,
    placements: 0,
    keepOut,
    main,
    enemyStart,
    gatherPt: ctx.me.startPos,
    minerals: ctx.me.minerals,
    gas: ctx.me.gas,
    held: 0,
    lv,
    acts: 0
  };
}
function observe(ctx, m, s) {
  const seen = {};
  for (const e of ctx.enemies) {
    if (e.isBuilding) {
      const hall = !!ctx.data.building(e.type, e.race)?.townhall;
      m.enemyMem[String(e.id)] = { x: e.x, y: e.y, hall };
      seen[String(e.id)] = true;
      continue;
    }
    if (e.worker) continue;
    const d = ctx.data.unit(e.type, e.race);
    if (!d || !d.weapons.length && !d.modes.some((md) => md.weapons.length) && !d.abilities.length) continue;
    m.foes[String(e.id)] = {
      s: enemySupply(ctx, e),
      v: d.minerals + d.gas + 25,
      t: ctx.tick,
      air: e.air,
      light: e.attributes.indexOf("light") >= 0,
      armored: e.attributes.indexOf("armored") >= 0
    };
    if (e.cloaked) m.cloakSeen = true;
    m.foesSeen = ctx.tick;
  }
  for (const ev of ctx.events) {
    if (ev.kind !== "enemyKilled") continue;
    delete m.foes[String(ev.id)];
    delete m.enemyMem[String(ev.id)];
  }
  for (const k in m.enemyMem) {
    const em = m.enemyMem[k];
    if (!em) continue;
    if (!seen[k] && ctx.map.visible(em.x, em.y)) delete m.enemyMem[k];
  }
  let air = 0;
  let light = 0;
  let armored = 0;
  let armyS = 0;
  let value = 0;
  for (const k in m.foes) {
    const f = m.foes[k];
    if (!f) continue;
    if (ctx.tick - f.t > 3600) {
      delete m.foes[k];
      continue;
    }
    armyS += f.s;
    value += f.v;
    if (f.air) air += f.s;
    if (f.light) light += f.s;
    if (f.armored) armored += f.s;
  }
  m.enemyAir = air;
  m.enemyLight = light;
  m.enemyArmored = armored;
  m.enemyArmy = armyS;
  m.enemyValue = value;
  for (const ev of ctx.events) {
    if (ev.kind !== "unitLost" || ev.isBuilding) continue;
    let near = false;
    for (const e of [...ctx.enemies, ...ctx.wild]) if (d2(e, ev) < 121) near = true;
    if (!near && ctx.time > 240) m.ghostHits++;
  }
  if (m.ghostHits >= 3) m.cloakSeen = true;
  void s;
}
function patches(ctx, s) {
  const out = [];
  for (const r of ctx.resources) {
    if (r.kind !== "mineral" || r.amount <= 0) continue;
    for (const h of s.builtHalls) {
      if (d2(r, h) <= 100) {
        out.push({ r, hall: h });
        break;
      }
    }
  }
  return out;
}
function mineralLoad(s) {
  const load = {};
  for (const w of s.workers) {
    if (w.order.kind === "gather" && w.order.targetId !== void 0) {
      const k = String(w.order.targetId);
      load[k] = (load[k] ?? 0) + 1;
    }
  }
  return load;
}
function bestMineral(ps, load, w, cap) {
  let best;
  let bs = 1e18;
  for (const p of ps) {
    const l = load[String(p.r.id)] ?? 0;
    if (l >= cap) continue;
    const sc = l * 1e3 + dist(p.r, w) * 0.05 + dist(p.r, p.hall) * 0.5;
    if (sc < bs) {
      bs = sc;
      best = p.r;
    }
  }
  return best;
}
function workerTarget(ctx, s, ps) {
  let refs = 0;
  for (const r of ctx.resources) if (r.kind === "refinery" && r.owner === ctx.me.index && r.amount > 0) refs++;
  return Math.min(s.lv.maxWorkers, 4 + ps.length * 2 + refs * 3);
}
function isFree(m, w) {
  return w.id !== m.scoutId && w.id !== m.expandWorker && !w.morphingTo && !w.inside;
}
function pickWorker(m, s, at) {
  let best;
  let bd = 1e18;
  for (const w of s.workers) {
    if (!isFree(m, w)) continue;
    const k = w.order.kind;
    if (k !== "gather" && k !== "return" && k !== "idle") continue;
    if (s.gasOf[String(w.id)]) continue;
    const dd = dist(w, at) + (w.carrying ? 2 : 0);
    if (dd < bd) {
      bd = dd;
      best = w;
    }
  }
  return best;
}
function economy(ctx, m, s) {
  const p = m.prof;
  const ps = patches(ctx, s);
  const load = mineralLoad(s);
  for (const w of s.workers) {
    if (!w.idle || !isFree(m, w)) continue;
    const r = bestMineral(ps, load, w, 3);
    if (r) {
      w.gather(r);
      load[String(r.id)] = (load[String(r.id)] ?? 0) + 1;
    }
  }
  if (ctx.tick % 100 === 0) {
    let moved = 0;
    for (const w of s.workers) {
      if (moved >= 6) break;
      if (w.order.kind !== "gather" || w.order.targetId === void 0 || !isFree(m, w)) continue;
      const k = String(w.order.targetId);
      if ((load[k] ?? 0) < 3) continue;
      const r = bestMineral(ps, load, w, 2);
      if (!r) break;
      w.gather(r);
      load[k] = (load[k] ?? 1) - 1;
      load[String(r.id)] = (load[String(r.id)] ?? 0) + 1;
      moved++;
    }
  }
  let perGas = s.lv.gasPer;
  if (s.gas > 500 && s.gas > s.minerals * 1.5) perGas = 1;
  else if (s.gas > 200 && s.gas > s.minerals * 0.8) perGas = Math.min(perGas, 2);
  for (const r of ctx.resources) {
    if (r.kind !== "refinery" || r.owner !== ctx.me.index || r.amount <= 0) continue;
    const ref = ctx.buildings.find((b) => b.id === r.id);
    if (!ref || !ref.built) continue;
    const mine = s.workers.filter((w) => s.gasOf[String(w.id)] === r.id);
    if (mine.length > perGas) {
      for (const w of mine.slice(perGas)) {
        if (w.inside) continue;
        const mr = bestMineral(ps, load, w, 3);
        if (mr) w.gather(mr);
        delete s.gasOf[String(w.id)];
      }
      continue;
    }
    for (let i = mine.length; i < perGas; i++) {
      let best;
      let bd = 1e18;
      for (const w of s.workers) {
        if (!isFree(m, w) || s.gasOf[String(w.id)]) continue;
        if (w.order.kind !== "gather" && w.order.kind !== "idle") continue;
        if (w.carrying) continue;
        const dd = d2(w, r);
        if (dd < bd) {
          bd = dd;
          best = w;
        }
      }
      if (!best) break;
      best.gather(r.id);
      s.gasOf[String(best.id)] = r.id;
    }
  }
  if (!p.eggs) {
    const target = workerTarget(ctx, s, ps);
    let total = s.workers.length + (s.unitCount[p.worker] ?? 0) - countType(s.workers, p.worker);
    const wd = ctx.data.unit(p.worker);
    const needArmy = s.lv.armyFirst && ctx.time > 240 && total >= 14 * s.builtHalls.length && shortOfArmy(ctx, m, s, total * 25);
    if (needArmy && s.minerals < 400) total = target;
    for (const h of s.builtHalls) {
      if (total >= target) break;
      if (h.queue.length >= 1) continue;
      if (!wd || !afford(s, wd.minerals, 0)) break;
      if (ctx.me.supplyUsed + wd.supply > ctx.me.supplyMax) break;
      h.train(p.worker);
      spend(s, wd.minerals, 0);
      total++;
    }
  }
  if (p.construct && ctx.tick % 20 === 0) {
    for (const b of ctx.buildings) {
      if (b.built) continue;
      const busy = s.workers.some((w2) => w2.order.targetId === b.id && (w2.order.kind === "construct" || w2.order.kind === "repair"));
      if (busy) continue;
      const w = pickWorker(m, s, b);
      if (w) w.repair(b);
    }
  }
}
function shortOfArmy(ctx, m, s, floor) {
  let worth = 0;
  for (const u of s.army) worth += ownValue(ctx, u);
  return worth < Math.max(floor, m.enemyValue * 0.8);
}
function countType(us, t) {
  let n = 0;
  for (const u of us) if (u.type === t) n++;
  return n;
}
function awayFromMinerals(ctx, h) {
  let mx = 0;
  let my = 0;
  let n = 0;
  for (const r of ctx.resources) {
    if (r.kind === "refinery" || d2(r, h) > 100) continue;
    mx += r.x;
    my += r.y;
    n++;
  }
  if (!n) return { x: 0, y: 1 };
  const dx = h.x - mx / n;
  const dy = h.y - my / n;
  const l = Math.sqrt(dx * dx + dy * dy) || 1;
  return { x: dx / l, y: dy / l };
}
function inKeepOut(s, tx, ty, w, h) {
  for (const k of s.keepOut) if (tx < k.x1 && tx + w > k.x0 && ty < k.y1 && ty + h > k.y0) return true;
  return false;
}
function findSpot(ctx, m, s, bd, defensive) {
  const main = s.main ?? s.builtHalls[0];
  const last = m.noSpot[bd.type];
  const tried = last && ctx.tick - last.tick < 200 ? last : { tick: ctx.tick, passes: 0 };
  const pass = ["strict", "roomy", "tight"][tried.passes];
  if (!main || !pass) return null;
  m.noSpot[bd.type] = { tick: tried.tick, passes: tried.passes + 1 };
  const anchors = [];
  const away = awayFromMinerals(ctx, main);
  if (defensive) {
    const front = frontBase(s) ?? main;
    const dd = dist(front, s.enemyStart) || 1;
    anchors.push({ x: front.x + (s.enemyStart.x - front.x) / dd * 7, y: front.y + (s.enemyStart.y - front.y) / dd * 7 });
  }
  if (bd.needsPower) {
    for (const b of ctx.buildings) if (b.built && (ctx.data.building(b.type)?.powerRadius ?? 0) > 0) anchors.push(b);
  }
  anchors.push({ x: main.x + away.x * 7, y: main.y + away.y * 7 });
  anchors.push({ x: main.x + away.y * 7, y: main.y - away.x * 7 });
  anchors.push({ x: main.x - away.y * 7, y: main.y + away.x * 7 });
  for (const h2 of s.builtHalls) {
    if (h2 === main) continue;
    const aw = awayFromMinerals(ctx, h2);
    anchors.push({ x: h2.x + aw.x * 6, y: h2.y + aw.y * 6 });
  }
  const powerSpots = [];
  if (bd.powerRadius > 0) {
    for (const b of ctx.buildings) if ((ctx.data.building(b.type)?.powerRadius ?? 0) > 0) powerSpots.push(b);
  }
  const [w, h] = bd.size;
  const accept = (p) => !inKeepOut(s, p.x, p.y, w, h) && m.badTiles[p.x + "," + p.y] === void 0 && !(pass === "strict" && powerSpots.some((q) => d2(q, { x: p.x + w / 2, y: p.y + h / 2 }) < 25));
  for (const a of anchors.slice(0, 6)) {
    const spot = ctx.map.findPlacement(bd.type, a, pass === "strict" ? 9 : 12, accept, pass === "tight" ? 1 : 2);
    if (spot) {
      delete m.noSpot[bd.type];
      return spot;
    }
  }
  return null;
}
function freeGeyser(ctx, s) {
  for (const r of ctx.resources) {
    if (r.kind !== "geyser" || r.hasRefinery || r.amount <= 0) continue;
    let near = false;
    for (const h of s.builtHalls) if (d2(r, h) <= 169) near = true;
    if (!near) continue;
    if (s.workers.some((w) => w.order.kind === "build" && w.order.x === r.tx && w.order.y === r.ty)) continue;
    return r;
  }
  return void 0;
}
function buildStructure(ctx, m, s, type, defensive = false) {
  const bd = ctx.data.building(type);
  if (!bd || !afford(s, bd.minerals, bd.gas) || !techMet(ctx, bd.requires)) return false;
  if (s.placements >= 2) return false;
  let spot = null;
  if (bd.refinery) {
    const g = freeGeyser(ctx, s);
    if (g) spot = { x: g.tx, y: g.ty };
  } else {
    s.placements++;
    spot = findSpot(ctx, m, s, bd, defensive);
  }
  if (!spot) {
    return false;
  }
  const w = pickWorker(m, s, { x: spot.x + bd.size[0] / 2, y: spot.y + bd.size[1] / 2 });
  if (!w) return false;
  w.build(type, spot);
  spend(s, bd.minerals, bd.gas);
  s.bCount[type] = (s.bCount[type] ?? 0) + 1;
  s.pendingSupply += bd.providesSupply;
  w.order = { kind: "build", buildType: type, x: spot.x, y: spot.y };
  s.cmds++;
  return true;
}
function obtain(ctx, m, s, id) {
  const bd = ctx.data.building(id);
  if (!bd || !techMet(ctx, bd.requires) || !afford(s, bd.minerals, bd.gas)) return false;
  const from = m.prof.upgradeOf[id];
  if (from) {
    const src = ctx.buildings.find((b) => b.built && b.type === from && b.queue.length === 0);
    if (!src) return false;
    src.morph(id);
    spend(s, bd.minerals, bd.gas);
    s.bCount[id] = (s.bCount[id] ?? 0) + 1;
    return true;
  }
  if (bd.townhall) return expand(ctx, m, s);
  return buildStructure(ctx, m, s, id);
}
function baseTaken(ctx, m, b) {
  for (const h of [...ctx.buildings, ...ctx.map.enemyStarts]) if (d2(h, b) < 25) return true;
  for (const k in m.enemyMem) {
    const e = m.enemyMem[k];
    if (e && d2(e, b) < 196) return true;
  }
  return false;
}
var guarded = (ctx, b) => ctx.map.camps.some((c) => !c.cleared && d2(c, b) < GUARDED);
function freeBases(ctx, m) {
  const out = [];
  ctx.map.bases.forEach((b, i) => {
    if ((m.expandTries[String(i)] ?? 0) <= 40 && (m.baseDist[i] ?? 1e9) < 1e8 && !baseTaken(ctx, m, b)) out.push(i);
  });
  return out.sort((a, b) => (m.baseDist[a] ?? 1e9) - (m.baseDist[b] ?? 1e9) || a - b);
}
var openBase = (ctx, m) => freeBases(ctx, m).find((i) => !guarded(ctx, ctx.map.bases[i]));
function expand(ctx, m, s) {
  const p = m.prof;
  const builder = s.workers.find((w2) => w2.order.kind === "build" && w2.order.buildType === p.hall);
  if (builder) {
    if (ctx.tick - m.expandAt < 1200 || m.expandBase < 0) return true;
    builder.stop();
    m.expandTries[String(m.expandBase)] = 99;
    m.expandBase = -1;
    return false;
  }
  const hd = ctx.data.building(p.hall);
  if (!hd || !afford(s, hd.minerals, 0)) return false;
  const bases = ctx.map.bases;
  const i = openBase(ctx, m);
  if (i === void 0) return false;
  const b = bases[i];
  if (!b) return false;
  let w = ctx.units.find((u) => u.id === m.expandWorker && u.worker);
  if (!w) {
    w = pickWorker(m, s, b);
    if (!w) return false;
    m.expandWorker = w.id;
  }
  const key = String(i);
  if (!ctx.map.explored(b.tx, b.ty) || !ctx.map.explored(b.tx + 4, b.ty + 4)) {
    if (w.order.kind !== "move") {
      w.move(b);
      m.expandTries[key] = (m.expandTries[key] ?? 0) + 2;
    }
    return true;
  }
  if (!ctx.map.canPlace(p.hall, b.tx, b.ty)) {
    m.expandTries[key] = (m.expandTries[key] ?? 0) + 3;
    return false;
  }
  w.build(p.hall, { x: b.tx, y: b.ty });
  m.expandTries[key] = (m.expandTries[key] ?? 0) + 1;
  m.expandBase = i;
  m.expandAt = ctx.tick;
  spend(s, hd.minerals, 0);
  m.expandWorker = 0;
  return true;
}
function measureBases(ctx, m) {
  const n = m.baseDist.length;
  const b = ctx.map.bases[n];
  if (!b) return;
  const start = ctx.me.startPos;
  const es = ctx.map.enemyStarts[0];
  if (n === 0 && es) m.sky = ctx.map.pathDistance({ x: start.x, y: start.y + 3.5 }, { x: es.x, y: es.y + 3.5 }) === null;
  let d = dist(start, b);
  if (d > 2) {
    const pd = ctx.map.pathDistance({ x: start.x, y: start.y + 3.5 }, { x: b.x, y: b.y + 3.5 });
    d = pd ?? ctx.map.pathDistance({ x: start.x + 3.5, y: start.y }, { x: b.x + 3.5, y: b.y });
    if (d === null) d = m.sky ? 1e9 : dist(start, b) * 1.6;
  }
  m.baseDist.push(d);
}
function supply(ctx, m, s) {
  const p = m.prof;
  if (!p.supply || ctx.me.supplyMax >= 200) return;
  let prod = s.halls.length;
  for (const b of ctx.buildings) if (p.producers.indexOf(b.type) >= 0) prod++;
  const used = ctx.me.supplyUsed;
  const buffer = used < 30 ? 1 + prod : 3 + prod * 2 + (used > 80 ? 6 : 0);
  if (ctx.me.supplyMax + s.pendingSupply - used >= buffer) return;
  buildStructure(ctx, m, s, p.supply);
}
function targetTier(ctx, s, sky) {
  const sup = ctx.me.supplyUsed * (sky ? 1.5 : 1) / s.lv.slow;
  const t = ctx.time / s.lv.slow;
  if (sup >= 70 || t > 660) return 3;
  if (sup >= 26 || t > 330) return 2;
  return 1;
}
function hallCount(s, m) {
  return s.bCount[m.prof.hall] ?? 0;
}
function doStep(ctx, m, s, st, idx) {
  const used = ctx.me.supplyUsed;
  if (st.expand) {
    let wanted = 1;
    for (let i = 0; i <= idx; i++) if (m.op[i]?.expand) wanted++;
    if (s.halls.length >= wanted || s.halls.length >= s.lv.maxBases || used < s.lv.expandSupply || openBase(ctx, m) === void 0) return "done";
    expand(ctx, m, s);
    return used > st.s + 14 ? "done" : "wait";
  }
  if (st.build) {
    const id = st.build;
    const bd = ctx.data.building(id);
    if (!bd) return "done";
    let wanted = 0;
    for (let i = 0; i <= idx; i++) if (m.op[i]?.build === id) wanted++;
    const have = ctx.buildings.filter((b) => b.type === id || m.prof.upgradeOf[b.type] === id || m.prof.upgradeOf[m.prof.upgradeOf[b.type] ?? ""] === id).length;
    if (have >= wanted) return "done";
    if (!techMet(ctx, bd.requires)) return used > st.s + 20 ? "done" : "wait";
    if (bd.refinery && !freeGeyser(ctx, s) && !s.workers.some((w) => w.order.buildType === id)) return "done";
    if ((s.bCount[id] ?? 0) >= wanted) return "wait";
    obtain(ctx, m, s, id);
    return "wait";
  }
  return "done";
}
function buildOrder(ctx, m, s) {
  let guard = 0;
  while (m.step < m.op.length && guard++ < 10) {
    const st = m.op[m.step];
    if (!st) break;
    if (ctx.me.supplyUsed < st.s * s.lv.slow && !(s.minerals > 500 && st.build)) break;
    if (doStep(ctx, m, s, st, m.step) === "wait") break;
    m.step++;
  }
}
function wantExpand(ctx, m, s) {
  if (m.state === "defend" || s.workers.length < 12 || ctx.me.supplyUsed < s.lv.expandSupply) return false;
  const t = ctx.time;
  let want = 1 + (t >= 150 ? 1 : 0) + (t >= 360 ? 1 : 0) + (t >= 540 ? 1 : 0) + (t >= 720 ? 1 : 0) + (t >= 900 ? 1 : 0);
  want = Math.min(want, s.lv.maxBases + 1 + Math.floor(t / 600));
  let active = 0;
  for (const h of s.halls) if (!h.built || mineralsNear(ctx, h) >= 4) active++;
  if (active >= want) return false;
  return openBase(ctx, m) !== void 0;
}
function reserve(ctx, m, s) {
  if (wantExpand(ctx, m, s)) return { m: ctx.data.building(m.prof.hall)?.minerals ?? 400, g: 0 };
  const st = m.op[m.step];
  if (!st || m.step > 2 && !st.expand || ctx.me.supplyUsed < st.s * s.lv.slow) return { m: 0, g: 0 };
  if (st.build) {
    const bd = ctx.data.building(st.build);
    return bd ? { m: bd.minerals, g: bd.gas } : { m: 0, g: 0 };
  }
  const hd = ctx.data.building(m.prof.hall);
  return { m: hd?.minerals ?? 0, g: 0 };
}
function mineralsNear(ctx, h) {
  let n = 0;
  for (const r of ctx.resources) if (r.kind === "mineral" && r.amount > 0 && d2(r, h) <= 100) n++;
  return n;
}
function macro(ctx, m, s) {
  const p = m.prof;
  if (p.gas && s.gas < 100 && s.minerals >= 300 && ctx.time > 200) {
    let refs = 0;
    for (const b of ctx.buildings) if (b.type === p.gas) refs++;
    for (const w of s.workers) if (w.order.buildType === p.gas) refs++;
    const want = Math.min(s.builtHalls.length * 2, 1 + Math.floor(s.workers.length / 14));
    if (refs < want && freeGeyser(ctx, s) && buildStructure(ctx, m, s, p.gas)) return;
  }
  const tier = targetTier(ctx, s, m.sky);
  const used = ctx.me.supplyUsed;
  const wanted = [];
  const add = (b) => {
    if (b && wanted.indexOf(b) < 0) wanted.push(b);
  };
  for (const c of p.comp) {
    if (c.tier > tier || !(m.sky ? ctx.data.unit(c.unit)?.air : c.core) || used < ALTAR_AT && !p.freeHeroes && p.heroes.includes(c.unit)) continue;
    for (const b of p.needs[c.unit] ?? []) add(b);
  }
  if (tier >= 2) {
    add(p.tech2);
    for (const r of p.researchB) add(r);
  }
  if (tier >= 3) add(p.tech3);
  const rank = (b) => b === p.tech3 ? 3 : b === p.tech2 ? 2 : 1;
  const order = wanted.slice().sort((a, b) => {
    const da = ctx.data.building(a);
    const db = ctx.data.building(b);
    return rank(a) - rank(b) || cost(da) - cost(db) || (a < b ? -1 : 1);
  });
  const second = !p.eggs && !p.freeHeroes && used >= SECOND_AT && (s.bCount[p.firstProd] ?? 0) === 1;
  for (const id of order) {
    if ((s.bCount[id] ?? 0) > 0 || second && p.producers.includes(id)) continue;
    if (obtain(ctx, m, s, id)) return;
  }
  if (!p.eggs) {
    const bank = s.minerals > 500 ? 1 + Math.floor((s.minerals - 500) / 300) : 0;
    for (const id of p.producers) {
      if (wanted.indexOf(id) < 0) continue;
      const th = p.producers.length === 1 ? [0, 18, 30, 46, 66, 90, 115, 140] : id === p.firstProd ? [0, SECOND_AT, 40, 70, 110] : [0, 70, 120];
      let want = 0;
      for (const t of th) if (used >= t) want++;
      want = Math.max(1, Math.round(want * s.lv.prodScale)) + (id === p.firstProd ? bank : 0);
      const bd = ctx.data.building(id);
      if (!bd) continue;
      if (bd.trains.every((u) => ctx.data.unit(u)?.hero)) want = Math.min(want, Math.ceil(bd.trains.length / 3));
      if ((s.bCount[id] ?? 0) < Math.min(10, want) && techMet(ctx, bd.requires) && s.minerals >= bd.minerals) {
        if (buildStructure(ctx, m, s, id)) return;
      }
    }
  }
  let active = 0;
  for (const h of s.halls) if (mineralsNear(ctx, h) >= 4) active++;
  const maxBases = s.lv.maxBases + Math.floor(ctx.time / 600);
  const hd = ctx.data.building(p.hall);
  if (hd && active < Math.min(maxBases, 2 + Math.floor(ctx.time / 420)) && s.halls.length < maxBases + 2 && s.minerals >= hd.minerals) {
    if (expand(ctx, m, s)) return;
  }
  if (p.eggs && s.minerals > 450 && s.halls.length < s.lv.maxBases + 3) {
    let eggs = 0;
    for (const h of s.builtHalls) eggs += h.eggs;
    if (eggs < 2 && (expand(ctx, m, s) || buildStructure(ctx, m, s, p.hall))) return;
  }
  const bases = hallCount(s, m);
  if (bases < s.lv.maxBases && (s.minerals > 600 && used > 50 || used > 90 && bases < 3)) {
    if (expand(ctx, m, s)) return;
  }
  if (p.gas && s.gas < 150 && s.minerals > 400 && freeGeyser(ctx, s)) {
    let refs = 0;
    for (const b of ctx.buildings) if (b.type === p.gas) refs++;
    if (refs < s.halls.length * 2 && buildStructure(ctx, m, s, p.gas)) return;
  }
  if (s.lv.defense && ctx.time > 270 && p.defense) {
    const bd = ctx.data.building(p.defense);
    const want = ctx.time > 600 ? 3 : 1;
    if (bd && (s.bCount[p.defense] ?? 0) < want && techMet(ctx, bd.requires) && s.minerals > bd.minerals + 100) {
      if (buildStructure(ctx, m, s, p.defense, true)) return;
    }
  }
  if (m.cloakSeen) {
    if (p.detectorUnit) {
      for (const r of p.needs[p.detectorUnit] ?? []) if ((s.bCount[r] ?? 0) === 0 && obtain(ctx, m, s, r)) return;
    } else {
      for (const d of p.detectors) {
        const bd = ctx.data.building(d);
        if (!bd) continue;
        if ((s.bCount[d] ?? 0) >= Math.min(3, s.halls.length)) continue;
        if (!techMet(ctx, bd.requires)) {
          for (const r of bd.requires) if ((s.bCount[r] ?? 0) === 0 && obtain(ctx, m, s, r)) return;
          continue;
        }
        if (buildStructure(ctx, m, s, d, true)) return;
      }
    }
  }
  if (s.minerals > 250 && s.gas > 150 || s.minerals > 150 && s.gas > 300) researchStep(ctx, m, s);
}
function researchStep(ctx, m, s) {
  const busy = {};
  for (const b of ctx.buildings) for (const q of b.queue) if (q.kind === "research") busy[q.id] = true;
  for (const k of m.prof.research) {
    if (ctx.me.upgrades.indexOf(k) >= 0 || busy[k] || (m.bad["r:" + k] ?? 0) > 4) continue;
    const rd = ctx.data.research(k);
    if (!rd || !afford(s, rd.minerals, rd.gas) || !techMet(ctx, rd.requires)) continue;
    let caster = "";
    for (const u of ctx.data.allUnits()) {
      for (const a of u.abilities) if (ctx.data.ability(a)?.requires === k) caster = u.type;
    }
    if (caster && (s.unitCount[caster] ?? 0) < 2) continue;
    const at = ctx.buildings.find((b) => b.built && b.powered && b.queue.length === 0 && (b.type === rd.at || m.prof.upgradeOf[b.type] === rd.at));
    if (!at) continue;
    at.research(k);
    spend(s, rd.minerals, rd.gas);
    return;
  }
}
var FLYERS = { air: 1, armored: 0.35, light: 0.4 };
function trainHeroes(ctx, m, s) {
  const p = m.prof;
  const next = p.heroes.filter((h) => !s.unitCount[h] && (!m.sky || !!ctx.data.unit(h)?.air)).sort((a, b) => (ctx.me.fallen[b] ?? 0) - (ctx.me.fallen[a] ?? 0));
  let room = p.freeHeroes ? next.length : ctx.me.techLevel - p.heroes.filter((h) => s.unitCount[h]).length;
  for (const b of ctx.buildings) {
    if (room <= 0 || !next.length) return;
    if (!b.built || !b.powered || (p.eggs ? !b.eggs : b.queue.length)) continue;
    const trains = ctx.data.building(b.type)?.trains ?? [];
    const i = next.findIndex((h) => trains.indexOf(h) >= 0 && techMet(ctx, ctx.data.unit(h)?.requires ?? []));
    const d = ctx.data.unit(next[i] ?? "");
    if (!d || ctx.me.supplyUsed + d.supply > ctx.me.supplyMax) continue;
    const k = ctx.me.fallen[d.type] ? REVIVE : 1;
    if (!afford(s, d.minerals * k, d.gas * k)) {
      if (m.state !== "defend" || p.freeHeroes) spend(s, d.minerals * k, d.gas * k);
      return;
    }
    b.train(d.type);
    spend(s, d.minerals * k, d.gas * k);
    s.unitCount[d.type] = 1;
    s.armySupply += d.supply;
    next.splice(i, 1);
    room--;
  }
}
function pickUnit(ctx, m, s, options) {
  const p = m.prof;
  let onFoot = 0;
  if (m.sky) {
    for (const u of s.army) if (!u.air) onFoot += ctx.data.unit(u.type)?.supply ?? 0;
  }
  const avail = [];
  for (const c of p.comp) {
    const u = ctx.data.unit(c.unit);
    if (!u || u.hero || grown(u) || !techMet(ctx, u.requires)) continue;
    if (m.sky && !u.air && (c.support || onFoot >= m.enemyAir || unitDps(u, FLYERS).air <= 0)) continue;
    if (!p.eggs && !u.from.some((b) => techHas(ctx, b))) continue;
    if ((m.bad["u:" + c.unit] ?? 0) > 6) continue;
    avail.push(c);
  }
  const army = Math.max(6, m.enemyArmy);
  const mix = m.enemyArmy > 3 ? { air: m.enemyAir / army, armored: m.enemyArmored / army, light: m.enemyLight / army } : { air: 0.15, armored: 0.35, light: 0.4 };
  const effs = {};
  let bestEff = 0;
  const gasRate = Math.max(0.35, Math.min(1.6, (s.minerals + 150) / (s.gas + 150)));
  for (const c of avail) {
    const d = ctx.data.unit(c.unit);
    if (!d || c.support) continue;
    const listed = Math.max(1, d.minerals + d.gas);
    const ef = unitEff(ctx, d, mix).eff * (listed / Math.max(1, d.minerals + d.gas * gasRate)) ** 2;
    effs[c.unit] = ef;
    if (ef > bestEff) bestEff = ef;
  }
  const weights = {};
  let totalW = 0;
  for (const c of avail) {
    let w = c.support ? 0.08 : ((effs[c.unit] ?? 0) / Math.max(1e-6, bestEff)) ** 2;
    if (!c.support && w < 0.12) continue;
    weights[c.unit] = w;
    totalW += w;
  }
  if (mix.air > 0.05) {
    let aaShare = 0;
    for (const u of s.army) {
      const d = ctx.data.unit(u.type);
      if (d && unitDps(d, mix).air > 0) aaShare += d.supply;
    }
    aaShare /= Math.max(1, s.armySupply);
    if (aaShare < mix.air * 1.3) {
      for (const c of avail) {
        const d = ctx.data.unit(c.unit);
        if (!d || c.support || unitDps(d, mix).air <= 0) continue;
        const w = 0.5 + (effs[c.unit] ?? 0) / Math.max(1e-6, bestEff);
        totalW += w - (weights[c.unit] ?? 0);
        weights[c.unit] = w;
      }
    }
  }
  const det = p.detectorUnit;
  const mate = p.growth.some(([from, to]) => from.length > 1 && from.indexOf(det) >= 0 && techMet(ctx, p.needs[to] ?? []) && from.every((x) => x === det || s.unitCount[x]));
  if (det && options.indexOf(det) >= 0 && (s.unitCount[det] ?? 0) < scouts(m) + (mate ? 1 : 0)) {
    const dd = ctx.data.unit(det);
    if (dd && techMet(ctx, dd.requires) && (p.eggs || dd.from.some((b) => techHas(ctx, b)))) return det;
  }
  let best = null;
  let bestDef = -1e9;
  const total = Math.max(1, s.armySupply);
  for (const u of options) {
    const w = weights[u];
    if (!w) continue;
    const c = p.comp.find((x) => x.unit === u);
    if (!c) continue;
    const have = s.unitCount[u] ?? 0;
    if (have >= c.max) continue;
    const share = have * (ctx.data.unit(u)?.supply ?? 1) / total;
    const deficit = w / totalW - share + ctx.rng.next() * 0.04;
    if (deficit > bestDef) {
      bestDef = deficit;
      best = u;
    }
  }
  return best;
}
function production(ctx, m, s) {
  if (m.prof.eggs) {
    eggProduction(ctx, m, s);
    return;
  }
  const res = { m: 0, g: 0 };
  for (const b of ctx.buildings) {
    if (!b.built || !b.powered || b.role === "townhall") continue;
    if (m.prof.producers.indexOf(b.type) < 0) continue;
    if (b.queue.length >= s.lv.queue) continue;
    if (s.acts >= s.lv.apm) return;
    const bd = ctx.data.building(b.type);
    if (!bd) continue;
    const opts = bd.trains.filter((x) => x !== m.prof.worker);
    let u = pickUnit(ctx, m, s, opts);
    if (!u) continue;
    let d = ctx.data.unit(u);
    if (!d) continue;
    if (s.gas - res.g < d.gas && s.minerals - res.m > 300) {
      const alt = pickUnit(ctx, m, s, opts.filter((x) => (ctx.data.unit(x)?.gas ?? 1e9) <= s.gas - res.g));
      if (alt) {
        u = alt;
        d = ctx.data.unit(u);
        if (!d) continue;
      }
    }
    if (s.minerals - res.m < d.minerals || s.gas - res.g < d.gas) continue;
    if (ctx.me.supplyUsed + d.supply > ctx.me.supplyMax) return;
    b.train(u);
    s.acts++;
    spend(s, d.minerals, d.gas);
    s.unitCount[u] = (s.unitCount[u] ?? 0) + 1;
    s.armySupply += d.supply;
  }
}
function eggProduction(ctx, m, s) {
  const p = m.prof;
  const ps = patches(ctx, s);
  const target = workerTarget(ctx, s, ps);
  const res = { m: 0, g: 0 };
  const hives = s.builtHalls.filter((h) => h.eggs > 0);
  const eggsLeft = hives.map((h) => h.eggs);
  let workers = s.workers.length;
  const wd = ctx.data.unit(p.worker);
  const threatened = m.state === "defend";
  let supplyUsed = ctx.me.supplyUsed;
  const opts = p.comp.filter((c) => !grown(ctx.data.unit(c.unit))).map((c) => c.unit);
  if (p.detectorUnit && m.cloakSeen) opts.push(p.detectorUnit);
  const hatch = (unit) => {
    for (let i = 0; i < hives.length; i++) {
      const h = hives[i];
      if (!h || (eggsLeft[i] ?? 0) <= 0) continue;
      h.train(unit);
      s.acts++;
      eggsLeft[i] = (eggsLeft[i] ?? 1) - 1;
      return true;
    }
    return false;
  };
  for (let guard = 0; guard < 12 && s.acts < s.lv.apm; guard++) {
    if (supplyUsed + 1 > ctx.me.supplyMax) break;
    const wantWorker = wd && workers < target && (!threatened || workers < 16) && (workers < 20 || !shortOfArmy(ctx, m, s, s.lv.armyFirst ? workers * (ctx.time > 300 ? 35 : 20) : 0));
    if (wantWorker && wd) {
      if (s.minerals + s.held < wd.minerals) return;
      if (!hatch(p.worker)) return;
      spend(s, wd.minerals, 0);
      supplyUsed += wd.supply;
      workers++;
      continue;
    }
    const u = pickUnit(ctx, m, s, opts);
    if (!u) break;
    const d = ctx.data.unit(u);
    if (!d) break;
    if (s.minerals - res.m < d.minerals || s.gas - res.g < d.gas || supplyUsed + d.supply > ctx.me.supplyMax) {
      let cheap;
      for (const x of opts) {
        const xd = ctx.data.unit(x);
        if (!xd || !xd.weapons.length || !techMet(ctx, xd.requires) || xd.gas > s.gas - res.g) continue;
        if ((m.bad["u:" + x] ?? 0) > 6) continue;
        if (!cheap || xd.minerals < cheap.minerals) cheap = xd;
      }
      if (cheap && s.minerals - res.m > cheap.minerals + 100 && supplyUsed + cheap.supply <= ctx.me.supplyMax) {
        if (!hatch(cheap.type)) return;
        spend(s, cheap.minerals, cheap.gas);
        supplyUsed += cheap.supply;
        s.armySupply += cheap.supply;
        s.unitCount[cheap.type] = (s.unitCount[cheap.type] ?? 0) + 1;
        continue;
      }
      break;
    }
    if (!hatch(u)) break;
    spend(s, d.minerals, d.gas);
    supplyUsed += d.supply;
    s.armySupply += d.supply;
    s.unitCount[u] = (s.unitCount[u] ?? 0) + 1;
  }
}
var scouts = (m) => m.cloakSeen ? 2 : 0;
function growUnits(ctx, m, s) {
  for (const [from, to] of m.prof.growth) {
    const c = m.prof.comp.find((x) => x.unit === to);
    if (!c) continue;
    const d = ctx.data.unit(to);
    if (!d || !techMet(ctx, d.requires) || !afford(s, d.minerals + 35, d.gas + 15)) continue;
    const have = s.unitCount[to] ?? 0;
    if (have >= c.max) continue;
    if (from.length > 1) {
      if (from.indexOf(m.prof.detectorUnit) >= 0 && (s.unitCount[m.prof.detectorUnit] ?? 0) <= scouts(m)) continue;
      if (mergeUnits(ctx, s, from, to, have)) {
        spend(s, d.minerals, d.gas);
        s.unitCount[to] = have + 1;
      }
      continue;
    }
    const src = ctx.units.filter((u) => u.type === from[0] && !u.morphingTo);
    if (have >= src.length * 0.35) continue;
    const pick = src.slice(0, c.max < 5 ? 1 : 2);
    if (!pick.length) continue;
    for (const u of pick) u.morph(to);
    spend(s, d.minerals * pick.length, d.gas * pick.length);
    s.unitCount[to] = have + pick.length;
  }
}
function mergeUnits(ctx, s, recipe, to, have) {
  const free = ctx.units.filter((u) => recipe.indexOf(u.type) >= 0 && !u.morphingTo && !u.inside && !u.stunned && u.order.kind !== "ability").sort((a, b) => a.energy - b.energy || a.id - b.id);
  if (have >= Math.floor(free.length / recipe.length)) return false;
  const groupAt = (lead2, r) => {
    const used = [lead2.id];
    const out = [lead2];
    for (let i = 1; i < recipe.length; i++) {
      const mate = free.find((u) => used.indexOf(u.id) < 0 && u.type === recipe[i] && d2(u, lead2) <= r * r);
      if (!mate) return null;
      used.push(mate.id);
      out.push(mate);
    }
    return out;
  };
  for (const lead2 of free) {
    if (lead2.type !== recipe[0]) continue;
    if (groupAt(lead2, 3.5)) {
      lead2.morph(to);
      return true;
    }
  }
  const lead = free.find((u) => u.type === recipe[0]);
  const group = lead && groupAt(lead, 1e4);
  if (lead && group) {
    const ids = group.slice(1).map((u) => u.id);
    ctx.act.move(ids, { x: lead.x, y: lead.y });
    s.cmds++;
  }
  return false;
}
function frontBase(s) {
  let best;
  let bd = 1e18;
  for (const h of s.halls) {
    const dd = d2(h, s.enemyStart);
    if (dd < bd) {
      bd = dd;
      best = h;
    }
  }
  return best;
}
function walkableNear(ctx, p) {
  const cx = Math.floor(p.x);
  const cy = Math.floor(p.y);
  for (let r = 0; r <= 6; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        if (ctx.map.walkable(cx + dx, cy + dy) && ctx.map.buildable(cx + dx, cy + dy)) return { x: cx + dx + 0.5, y: cy + dy + 0.5 };
      }
    }
  }
  return p;
}
function mobile(m, u) {
  return !u.mode && !u.morphingTo && !u.inside && u.speed > 0 && !(u.order.kind === "ability" && !!m.prof.toggles[u.type]);
}
function military(ctx, m, s) {
  const hc = centroid(s.halls);
  if (hc) {
    const dd = dist(hc, s.enemyStart) || 1;
    s.gatherPt = walkableNear(ctx, { x: hc.x + (s.enemyStart.x - hc.x) / dd * 7, y: hc.y + (s.enemyStart.y - hc.y) / dd * 7 });
  }
  let tx = 0;
  let ty = 0;
  let tn = 0;
  let threat = 0;
  let threatVal = 0;
  for (const e of ctx.enemies) {
    if (e.isBuilding) continue;
    let close = false;
    for (const b of ctx.buildings) {
      if (d2(b, e) < 256) {
        close = true;
        break;
      }
    }
    if (!close) continue;
    tx += e.x;
    ty += e.y;
    tn++;
    threat += e.worker ? 0.5 : enemySupply(ctx, e);
    threatVal += foeValue(ctx, e);
  }
  const home = s.main ?? s.gatherPt;
  const hurt = s.army.filter((u) => u.hero && mobile(m, u) && u.hp < u.maxHp * (m.state !== "defend" && d2(u, home) < 100 ? 0.75 : 0.35));
  const away = hurt.filter((u) => u.idle ? d2(u, home) > 49 : u.order.kind !== "move");
  if (away.length) ctx.act.move(away, home);
  let army = s.army.filter((u) => mobile(m, u) && u.id !== m.peekId && !hurt.includes(u));
  if (tn > 0 && (m.state !== "attack" || threat > s.armySupply * 0.4)) {
    if (m.state === "attack") m.attackSupply += 6;
    if (m.state !== "defend") {
      m.defStart = s.armySupply;
      m.defPeak = 0;
    }
    if (threat > m.defPeak) m.defPeak = threat;
    m.state = "defend";
    const tp = { x: tx / tn, y: ty / tn };
    const main = s.main ?? s.builtHalls[0];
    let ours = 0;
    for (const u of s.army) ours += ownValue(ctx, u);
    for (const b of ctx.buildings) if (b.built && b.role === "defense" && d2(b, tp) < 144) ours += 250;
    const nearHome = !main || d2(main, tp) < 196;
    if (ours >= threatVal * 0.8 || nearHome || !main) {
      if (ctx.tick - m.lastAmove >= 40 && army.length) {
        ctx.act.amove(army, tp);
        m.lastAmove = ctx.tick;
      } else {
        const idle = army.filter((u) => u.idle);
        if (idle.length) ctx.act.amove(idle, tp);
      }
    } else if (ctx.tick - m.lastAmove >= 40 && army.length) {
      ctx.act.move(army.filter((u) => d2(u, main) > 64), { x: main.x, y: main.y });
      m.lastAmove = ctx.tick;
    }
    if (s.lv.pull && s.armySupply < threat * 0.5 && threat >= 3 && ctx.tick % 40 < 4) {
      const pull = s.workers.filter((w) => isFree(m, w) && d2(w, tp) < 144).slice(0, Math.ceil(threat * 2));
      if (pull.length) ctx.act.amove(pull, tp);
      for (const w of pull) arm(m, w, true);
    }
    return;
  }
  if (m.sky) army = army.filter((u) => u.air);
  let mineV = 0;
  for (const u of army) mineV += ownValue(ctx, u);
  const maxed = ctx.me.supplyUsed >= 180;
  if (m.state === "defend") {
    m.state = "gather";
    const beaten = m.defPeak >= Math.max(8, m.defStart * 0.5);
    if (beaten && ctx.time >= s.lv.firstAttack && s.armySupply >= 16 && mineV >= m.enemyValue * 1.6 + 400) startAttack(ctx, m, s);
    else if (army.length) ctx.act.move(army, s.gatherPt);
    const back = s.workers.filter((w) => w.order.kind === "amove");
    if (back.length) ctx.act.stop(back);
    for (const w of s.workers) arm(m, w, false);
    return;
  }
  const c0 = centroid(army);
  const fight = c0 ? localFight(ctx, s, c0, 14) : null;
  if (m.state === "gather") {
    if (fight && fight.n > 0 && fight.foe <= fight.mine * 1.3 + 150) {
      if (ctx.tick - m.lastAmove >= 20) {
        ctx.act.amove(army, fight.at);
        m.lastAmove = ctx.tick;
      }
      return;
    }
    const known = m.foesSeen > 0 && ctx.tick - m.foesSeen < 1200;
    const foeV = known ? m.enemyValue : Math.max(m.enemyValue, mineV * 0.9);
    const ahead = s.lv.cautious && s.armySupply >= 30 && mineV >= foeV * 1.35 + 300;
    const big = s.armySupply >= m.attackSupply && (!s.lv.cautious || mineV >= foeV * 1.05);
    const rested = ctx.tick - m.retreatAt > 400;
    if (ctx.time >= s.lv.firstAttack && rested && (ahead || big) || maxed) startAttack(ctx, m, s);
    else if (!clearCamp(ctx, m, s, army.filter((u) => !ctx.data.unit(u.type)?.weapons.some((w) => w.suicide)), mineV)) {
      const posted = takeBeacons(ctx, s, army);
      const idle = army.filter((u) => u.idle && d2(u, s.gatherPt) > 49 && !posted.includes(u));
      if (idle.length) ctx.act.amove(idle, s.gatherPt);
    }
    return;
  }
  const contact = inContact(ctx, army);
  if (!maxed && (s.armySupply < m.attackStrength * 0.3 || s.lv.cautious && !contact && mineV < m.enemyValue * 0.8)) {
    m.state = "gather";
    m.retreatAt = ctx.tick;
    m.attackSupply = Math.min(110, m.attackSupply + 12);
    if (army.length) ctx.act.move(army, s.gatherPt);
    return;
  }
  const t0 = m.target;
  const idleAt = !!t0 && army.length > 0 && army.filter((u) => u.idle).length > army.length * 0.6 && army.some((u) => d2(u, t0) < 64);
  if (!t0 || targetCleared(ctx, m, t0) || idleAt) m.target = pickTarget(ctx, m, s);
  const t = m.target ? walkableNear(ctx, m.target) : null;
  if (!t || !c0) return;
  const homeD = dist(s.gatherPt, t);
  const front = army.filter((u) => dist(u, t) < homeD * 0.75 || d2(u, s.gatherPt) > 400);
  const lead = centroid(front.length ? front : army) ?? c0;
  const group = front.length ? front : army;
  const rest = front.length ? army.filter((u) => front.indexOf(u) < 0) : [];
  if (rest.length) {
    let restSup = 0;
    for (const u of rest) restSup += ctx.data.unit(u.type)?.supply ?? 1;
    if (restSup >= 8 || front.length < 3) {
      if (ctx.tick % 40 === 0) ctx.act.amove(rest, walkableNear(ctx, lead));
    } else {
      const idle = rest.filter((u) => u.idle && d2(u, s.gatherPt) > 49);
      if (idle.length) ctx.act.move(idle, s.gatherPt);
    }
  }
  const lf = localFight(ctx, s, lead, 14);
  if (!maxed && s.lv.cautious && lf.n > 0 && lf.foe > (contact ? lf.mine * 3 : lf.mine * 1.4) + 200) {
    m.state = "gather";
    m.retreatAt = ctx.tick;
    m.attackSupply = Math.min(110, Math.max(m.attackSupply, s.armySupply) + 10);
    ctx.act.move(army, s.gatherPt);
    return;
  }
  if (lf.n === 0 && s.armySupply >= 40 && m.enemyArmy <= 8 && mineV > m.enemyValue * 4 + 1500) {
    spreadAttack(ctx, m, group);
    return;
  }
  if (lf.n > 0) {
    if (ctx.tick - m.lastAmove >= 20) {
      const send = group.filter((u) => u.order.kind !== "attack");
      if (send.length) ctx.act.amove(send, lf.at);
      m.lastAmove = ctx.tick;
    }
    return;
  }
  if (ctx.tick - m.lastAmove > 40 && group.length) {
    let far = 0;
    for (const u of group) if (d2(u, lead) > 144) far++;
    if (far > group.length * 0.35 && d2(lead, t) > 400 && ctx.tick % 240 < 80) {
      ctx.act.amove(group, walkableNear(ctx, lead));
    } else {
      const send = group.filter((u) => u.order.kind !== "attack");
      if (send.length) ctx.act.amove(send, t);
    }
    m.lastAmove = ctx.tick;
  } else {
    const idle = group.filter((u) => u.idle);
    if (idle.length && !hitNearby(ctx, idle)) ctx.act.amove(idle, t);
  }
}
function spreadAttack(ctx, m, army) {
  if (ctx.tick - m.lastAmove < 40) {
    const idle = army.filter((u) => u.idle);
    if (idle.length) hitNearby(ctx, idle);
    return;
  }
  m.lastAmove = ctx.tick;
  const spots = [];
  for (const k2 in m.enemyMem) {
    const e = m.enemyMem[k2];
    if (!e || spots.some((p) => d2(p, e) < 144)) continue;
    spots.push({ x: e.x, y: e.y });
  }
  if (!spots.length) {
    for (const b of ctx.map.bases) if (!ctx.map.visible(b.x, b.y)) spots.push({ x: b.x, y: b.y });
  }
  if (!spots.length) return;
  const k = Math.min(spots.length, 4, Math.max(1, Math.floor(army.length / 6)));
  const c = centroid(army) ?? spots[0];
  const targets = spots.sort((a, b) => d2(a, c) - d2(b, c)).slice(0, k);
  const cap = Math.ceil(army.length / k);
  const load = targets.map(() => 0);
  const groups = targets.map(() => []);
  for (const u of army) {
    let bi = -1;
    let bd = 1e18;
    for (let i = 0; i < targets.length; i++) {
      const dd = d2(u, targets[i]);
      if ((load[i] ?? 0) < cap && dd < bd) {
        bd = dd;
        bi = i;
      }
    }
    if (bi < 0) continue;
    load[bi] = (load[bi] ?? 0) + 1;
    groups[bi].push(u);
  }
  for (let i = 0; i < targets.length; i++) {
    const g = groups[i].filter((u) => u.order.kind !== "attack");
    const idle = g.filter((u) => u.idle);
    const go = idle.length && hitNearby(ctx, idle) ? g.filter((u) => !u.idle) : g;
    if (go.length) ctx.act.amove(go, walkableNear(ctx, targets[i]));
  }
}
function hitNearby(ctx, idle) {
  let any = false;
  if (!ctx.enemies.length) return false;
  for (const u of idle) {
    let best;
    let bs = 1e18;
    for (const e of ctx.enemies) {
      const dd = d2(e, u) + (e.isBuilding ? 100 : 0);
      if (dd < bs && dd < 400) {
        bs = dd;
        best = e;
      }
    }
    if (!best) continue;
    any = true;
    if (best.isBuilding) u.attack(best);
    else u.amove(best);
  }
  return any;
}
function inContact(ctx, army) {
  for (const e of ctx.enemies) {
    if (e.isBuilding || e.worker) continue;
    for (const u of army) if (d2(u, e) < 49) return true;
  }
  return false;
}
function arm(m, w, fight) {
  const tg = m.prof.toggles[w.type];
  if (tg && !!w.mode !== fight && !w.cooldowns[tg[fight ? 0 : 1]]) w.cast(tg[fight ? 0 : 1]);
}
function clearCamp(ctx, m, s, army, worth) {
  const camps = ctx.map.camps;
  const cur = camps[m.camp];
  if (cur && !cur.cleared && worth < CAMP_WORTH[cur.size] * 0.6) {
    m.camp = -1;
    m.retreatAt = ctx.tick;
    ctx.act.move(army, s.gatherPt);
    return true;
  }
  if (!cur || cur.cleared) {
    m.camp = -1;
    if (ctx.tick - m.retreatAt < 400 || ctx.tick % 40 >= 4 || !army.length) return false;
    const home = s.main ?? ctx.me.startPos;
    const from = walkableNear(ctx, centroid(army) ?? home);
    const way = (a, b) => m.sky ? dist(a, b) : ctx.map.pathDistance(a, b) ?? 1e9;
    const strong = m.sky ? [] : camps.filter((c) => !c.cleared && worth < CAMP_WORTH[c.size]);
    const next = ctx.map.bases[freeBases(ctx, m)[0] ?? -1];
    let best = 1e9;
    camps.forEach((c, i) => {
      if (c.cleared || worth < CAMP_WORTH[c.size] || dist(c, home) > dist(c, s.enemyStart)) return;
      const d = way(from, c);
      const score = d - (next && d2(c, next) < GUARDED ? 100 : 0);
      if (score >= best || strong.some((o) => way(o, from) + way(o, c) <= d + DETOUR)) return;
      best = score;
      m.camp = i;
    });
  }
  const camp = camps[m.camp];
  if (!camp) return false;
  if (ctx.tick - m.lastAmove >= 40) {
    const send = army.filter((u) => u.order.kind !== "attack" && (u.idle || d2(u, camp) > 25));
    if (send.length) ctx.act.amove(send, walkableNear(ctx, camp));
    m.lastAmove = ctx.tick;
  }
  return true;
}
function takeBeacons(ctx, s, army) {
  const home = s.main ?? ctx.me.startPos;
  const posted = [];
  for (const b of ctx.map.beacons) {
    if (b.holder === "me" || b.holder === "ally" || dist(b, home) > dist(b, s.enemyStart) * 1.1) continue;
    const on = army.filter((u) => d2(u.idle ? u : { x: u.order.x ?? 0, y: u.order.y ?? 0 }, b) < 9);
    if (on.length < 3 && ctx.tick % 40 < 4) {
      const next = army.filter((u) => u.idle && !on.includes(u) && !posted.includes(u)).sort((p, q) => d2(p, b) - d2(q, b)).slice(0, 3 - on.length);
      if (next.length) ctx.act.amove(next, b);
      on.push(...next);
    }
    posted.push(...on);
  }
  return posted;
}
function walkers(ctx, m, s) {
  const base = ctx.map.bases[openBase(ctx, m) ?? -1];
  for (const b of ctx.buildings) {
    if (!b.built || b.queue.length || !ctx.data.building(b.type)?.uproot) continue;
    if (b.role === "defense" ? m.state === "attack" && !m.sky : base && ctx.data.building(b.type)?.townhall && s.builtHalls.length > 1 && !mineralsNear(ctx, b)) b.uproot();
  }
  for (const u of s.walkers) {
    const bd = ctx.data.building(u.rootsAs ?? "");
    if (!bd || u.order.kind === "root" || m.state === "attack" && bd.role === "defense") continue;
    if (!bd.townhall) {
      const spot = findSpot(ctx, m, s, bd, bd.role === "defense");
      if (spot) u.root(spot);
    } else if (base) {
      if (ctx.map.canPlace(bd.type, base.tx, base.ty)) u.root({ x: base.tx, y: base.ty });
      else if (u.order.kind !== "move") u.move(base);
    }
  }
}
function startAttack(ctx, m, s) {
  m.state = "attack";
  m.camp = -1;
  m.attackStrength = s.armySupply;
  m.target = pickTarget(ctx, m, s);
  m.lastAmove = -1e3;
}
function foeValue(ctx, e) {
  if (e.worker) return 25;
  const d = ctx.data.unit(e.type, e.race);
  const v = d ? d.minerals + d.gas + 25 : 100;
  return v * (0.3 + 0.7 * (e.hp + e.shields) / Math.max(1, e.maxHp + e.maxShields));
}
function ownValue(ctx, u) {
  const d = ctx.data.unit(u.type);
  const v = d ? d.minerals + d.gas + 25 : 100;
  return v * (0.3 + 0.7 * (u.hp + u.shields) / Math.max(1, u.maxHp + u.maxShields));
}
function localFight(ctx, s, c, r) {
  let foe = 0;
  let n = 0;
  let x = 0;
  let y = 0;
  const rr = r * r;
  for (const e of ctx.enemies) {
    if (e.worker || d2(e, c) > rr) continue;
    if (e.isBuilding) {
      if (e.built && ctx.data.building(e.type, e.race)?.role === "defense") foe += 250;
      continue;
    }
    foe += foeValue(ctx, e);
    n++;
    x += e.x;
    y += e.y;
  }
  let mine = 0;
  for (const u of s.army) if (d2(u, c) < rr * 1.6) mine += ownValue(ctx, u);
  return { foe, mine, n, at: n ? { x: x / n, y: y / n } : c };
}
function centroid(us) {
  if (!us.length) return null;
  let x = 0;
  let y = 0;
  for (const u of us) {
    x += u.x;
    y += u.y;
  }
  return { x: x / us.length, y: y / us.length };
}
function targetCleared(ctx, m, t) {
  if (!ctx.map.visible(t.x, t.y)) return false;
  for (const k in m.enemyMem) {
    const e = m.enemyMem[k];
    if (e && d2(e, t) < 100) return false;
  }
  return true;
}
function pickTarget(ctx, m, s) {
  const from = centroid(s.army) ?? s.main ?? ctx.me.startPos;
  let best = null;
  let bd = 1e18;
  for (const k in m.enemyMem) {
    const e = m.enemyMem[k];
    if (!e) continue;
    const dd = dist(e, from) - (e.hall ? 6 : 0);
    if (dd < bd) {
      bd = dd;
      best = { x: e.x, y: e.y };
    }
  }
  if (best) return best;
  for (const st of ctx.map.enemyStarts) if (!ctx.map.explored(st.x, st.y)) return { x: st.x, y: st.y };
  const bases = ctx.map.bases;
  for (let k = 0; k < bases.length; k++) {
    const b = bases[(m.searchIdx + k) % bases.length];
    if (b && !ctx.map.visible(b.x, b.y)) {
      m.searchIdx = (m.searchIdx + k + 1) % bases.length;
      return { x: b.x, y: b.y };
    }
  }
  const es = ctx.map.enemyStarts[0];
  return es ? { x: es.x, y: es.y } : null;
}
function nearestFoe(u, foes, r) {
  let best;
  let bd = r * r;
  for (const e of foes) {
    const dd = d2(e, u);
    if (dd < bd) {
      bd = dd;
      best = e;
    }
  }
  return best;
}
function engageIdle(ctx, s, foes) {
  if (!foes.length) return;
  for (const u of s.army) {
    if (!u.idle || u.mode || u.speed <= 0 || u.morphingTo || u.inside) continue;
    const near = nearestFoe(u, foes, 14);
    if (near) ctx.act.amove([u.id], { x: near.x, y: near.y });
  }
}
function micro(ctx, m, s) {
  let casts = 0;
  const foes = ctx.enemies.filter((e) => !e.isBuilding);
  if (m.camp >= 0) foes.push(...ctx.wild);
  engageIdle(ctx, s, foes);
  if (!ctx.enemies.length && !foes.length) {
    for (const u of s.army) if (u.mode && m.prof.toggles[u.type]) modeIdleTick(ctx, m, s, u, false);
    return;
  }
  casts += steerBursts(ctx, foes);
  const dodged = dodgeBursts(ctx, s, foes);
  for (const u of s.army) {
    if (casts >= Math.min(10, s.lv.apm * 2)) return;
    if (u.stunned || u.morphingTo || u.inside || dodged.has(u.id)) continue;
    const tg = m.prof.toggles[u.type];
    if (tg && !u.cooldowns[tg[u.mode ? 1 : 0]]) {
      const d = ctx.data.unit(u.type);
      const baseW = d?.weapons ?? [];
      const modeW = d?.modes.find((md) => md.key === ctx.data.ability(tg[0])?.mode)?.weapons ?? [];
      const r = baseW.reduce((a, w) => Math.max(a, w.range), 0) + 3;
      const near = Math.max(r, 8);
      let n = 0;
      for (const e of foes) if (d2(e, u) < near * near) n++;
      let bld = false;
      if (!modeW.length || modeW.some((w) => w.targets !== "air")) {
        for (const e of ctx.enemies) if (e.isBuilding && d2(e, u) < 81) bld = true;
      }
      const modeVal = modeW.length ? volley(modeW, u, foes) : 1;
      const baseVal = modeW.length ? volley(baseW, u, foes) : 0;
      if (u.mode) {
        if (n > 0 && baseVal > modeVal) {
          u.cast(tg[1]);
          m.modeIdle[String(u.id)] = 0;
          casts++;
          continue;
        }
        if (modeIdleTick(ctx, m, s, u, n > 0 || bld)) casts++;
        continue;
      }
      if ((n >= 2 || n >= 1 && baseW.length === 0 || bld) && (n === 0 || modeVal > baseVal)) {
        u.cast(tg[0]);
        m.modeIdle[String(u.id)] = 0;
        casts++;
        continue;
      }
    }
    if (u.order.kind === "ability") continue;
    for (const k of m.prof.spells[u.type] ?? []) {
      if (planCast(ctx, u, k, foes, s)) {
        casts++;
        break;
      }
    }
  }
}
function volley(ws, u, foes) {
  let t = 0;
  for (const w of ws) {
    const r = w.range + 3;
    for (const e of foes) {
      if (w.targets !== "both" && w.targets === "air" !== e.air) continue;
      if (d2(e, u) > r * r) continue;
      let dmg = w.damage;
      for (const a of e.attributes) dmg += w.bonus[a] ?? 0;
      t += dmg * Math.max(1, w.hits) / Math.max(0.1, w.cooldown);
    }
  }
  return t;
}
function friendsNear(ctx, p, r, skip = 0) {
  let n = 0;
  for (const o of ctx.units) if (o.id !== skip && d2(o, p) <= r * r) n += o.worker ? 0.5 : 1;
  for (const b of ctx.buildings) if (d2(b, p) <= (r + 1) * (r + 1)) n += 0.5;
  return n;
}
function steerBursts(ctx, foes) {
  let n = 0;
  for (const u of ctx.units) {
    const d = ctx.data.unit(u.type);
    const burst = d?.onDeath;
    if (!d || !burst || d.weapons.length || u.speed <= 0) continue;
    const r = burst.radius + 0.3;
    const mine = burst.affects === "all";
    let best;
    let bs = 0;
    for (const c of foes) {
      if (d2(c, u) > 144) continue;
      let sc = 0;
      for (const o of foes) if (d2(o, c) <= r * r) sc += o.worker ? 0.5 : 1;
      if (mine) sc -= friendsNear(ctx, c, r + 0.5, u.id) * 1.5;
      sc -= dist(c, u) * 0.05;
      if (sc > bs) {
        bs = sc;
        best = c;
      }
    }
    if (best) {
      ctx.act.move([u.id], { x: best.x, y: best.y });
      n++;
    }
  }
  return n;
}
function dodgeBursts(ctx, s, foes) {
  const out = /* @__PURE__ */ new Set();
  for (const e of foes) {
    const burst = ctx.data.unit(e.type, e.race)?.onDeath;
    if (!burst || burst.affects === "allies") continue;
    const r = burst.radius + 1.2;
    for (const u of s.army) {
      if (out.has(u.id) || u.speed <= 0 || u.inside || d2(u, e) > r * r) continue;
      const d = dist(u, e) || 1;
      const to = { x: e.x + (u.x - e.x) / d * (r + 1), y: e.y + (u.y - e.y) / d * (r + 1) };
      ctx.act.move([u.id], { x: ctx.math.clamp(to.x, 1, ctx.map.width - 2), y: ctx.math.clamp(to.y, 1, ctx.map.height - 2) });
      out.add(u.id);
    }
  }
  return out;
}
function allowed(ab, e) {
  const o = ab.only;
  if (!o) return true;
  if (o.units && e.isBuilding) return false;
  if ((o.air !== void 0 || o.ground !== void 0) && (e.air ? !o.air : !o.ground)) return false;
  if (o.attributes?.length && !o.attributes.some((a) => e.attributes.indexOf(a) >= 0)) return false;
  return true;
}
function modeIdleTick(ctx, m, s, u, busy) {
  const k = String(u.id);
  const t = busy ? 0 : (m.modeIdle[k] ?? 0) + ctx.stepInterval;
  m.modeIdle[k] = t;
  const tg = m.prof.toggles[u.type];
  if (tg && t > 100 && (m.state === "attack" || d2(u, s.gatherPt) > 100)) {
    u.cast(tg[1]);
    m.modeIdle[k] = 0;
    return true;
  }
  return false;
}
function planCast(ctx, u, key, foes, s) {
  const ab = ctx.data.ability(key);
  if (!ab) return false;
  if (ab.requires && ctx.me.upgrades.indexOf(ab.requires) < 0) return false;
  if ((u.cooldowns[key] ?? 0) > 0 || u.energy < ab.energy || (u.hero?.level ?? 1) < ab.level) return false;
  if (ab.usesCorpses && !ctx.corpses.some((c) => d2(c, u) <= 16)) return false;
  if (ab.autocast && u.autocast) return false;
  const reach = ab.range + 2;
  const mine = ab.affects === "all";
  if (ab.target === "self") {
    const big = ab.energy >= 75;
    const R = big ? 7 : 6;
    let n = 0;
    for (const e of foes) if (!e.worker && allowed(ab, e) && d2(e, u) < R * R) n++;
    if (mine && ab.radius > 0) n -= friendsNear(ctx, u, ab.radius, u.id) * 1.5;
    if (n >= (big ? 3 : 2)) {
      u.cast(key);
      return true;
    }
    return false;
  }
  if (ab.target === "ally") {
    let best2;
    let bs2 = 0.15;
    for (const a of s.army) {
      if (a.id === u.id || d2(a, u) > reach * reach) continue;
      const lost = 1 - (a.hp + a.shields) / Math.max(1, a.maxHp + a.maxShields);
      if (lost > bs2) {
        bs2 = lost;
        best2 = a;
      }
    }
    if (best2) {
      u.cast(key, best2);
      return true;
    }
    return false;
  }
  if (ab.target === "point") {
    const cands = foes.filter((e) => allowed(ab, e) && d2(e, u) <= (reach + 2) * (reach + 2));
    if (!cands.length) return false;
    const R = ab.radius > 0 ? ab.radius + 0.5 : 2.5;
    let best2;
    let bn = 0;
    for (const c of cands) {
      let n = 0;
      for (const o of cands) if (d2(o, c) <= R * R) n += o.worker ? 0.5 : 1;
      if (mine) n -= friendsNear(ctx, c, R + (ab.duration > 0 ? 1 : 0)) * 1.5;
      if (n > bn) {
        bn = n;
        best2 = c;
      }
    }
    const need = ab.energy >= 50 ? 3 : 2;
    if (best2 && bn >= need) {
      u.cast(key, { x: best2.x, y: best2.y });
      return true;
    }
    return false;
  }
  const drains = ab.effects.indexOf("energy") >= 0 && ab.effects.indexOf("damage") < 0;
  let best;
  let bs = -1;
  for (const e of foes) {
    const dd = dist(e, u);
    if (dd > reach || !allowed(ab, e)) continue;
    if (drains && e.energy < Math.max(25, ab.energy * 0.5)) continue;
    let sc = (drains ? e.energy * 3 : e.hp + e.shields) + (e.worker ? 0 : 40) - dd * 2;
    if (mine && ab.radius > 0) sc -= friendsNear(ctx, e, ab.radius) * 60;
    if (sc > bs) {
      bs = sc;
      best = e;
    }
  }
  if (!best && ab.energy === 0) {
    for (const e of ctx.enemies) if (e.isBuilding && allowed(ab, e) && dist(e, u) <= ab.range + 1) best = e;
  }
  if (!best) return false;
  if (ab.energy >= 100 && !drains && best.hp + best.shields < 100) return false;
  u.cast(key, best.id);
  return true;
}
function scout(ctx, m, s) {
  if (m.scoutDone || m.sky) return;
  if (!m.scoutId) {
    if (ctx.me.supplyUsed < 15 || !ctx.map.enemyStarts.length || ctx.time > 300) return;
    const w2 = pickWorker(m, s, ctx.me.startPos);
    if (!w2) return;
    m.scoutId = w2.id;
  }
  const w = s.workers.find((u) => u.id === m.scoutId);
  if (!w) {
    if (!ctx.units.some((u) => u.id === m.scoutId)) m.scoutDone = true;
    return;
  }
  const next = ctx.map.enemyStarts.find((st) => !ctx.map.explored(st.x, st.y));
  let found = false;
  for (const k in m.enemyMem) if (m.enemyMem[k]) found = true;
  if (!next || found) {
    m.scoutDone = true;
    m.scoutId = 0;
    w.stop();
    return;
  }
  if (w.order.kind !== "move") w.move(next);
}
function peek(ctx, m, s) {
  const cur = m.peekId ? s.army.find((u) => u.id === m.peekId) : void 0;
  if (cur) {
    if (m.state !== "gather" || ctx.tick - m.foesSeen < 40 || ctx.tick - m.peekAt > 1800) {
      cur.move(s.gatherPt);
      m.peekId = 0;
      return;
    }
    if (cur.idle) {
      const bases = ctx.map.bases.filter((b2) => !ctx.map.visible(b2.x, b2.y));
      bases.sort((a, b2) => d2(a, s.enemyStart) - d2(b2, s.enemyStart));
      const b = bases[0];
      if (b) cur.move(b);
    }
    return;
  }
  m.peekId = 0;
  if (m.state !== "gather" || ctx.time < 240 || ctx.tick - m.foesSeen < 900 || ctx.tick - m.peekAt < 900) return;
  let best;
  let bs = -1e9;
  for (const u of s.army) {
    if (!mobile(m, u) || u.hero || m.sky && !u.air) continue;
    const d = ctx.data.unit(u.type);
    const sc = u.speed * 100 - (d ? d.minerals + d.gas : 100);
    if (sc > bs) {
      bs = sc;
      best = u;
    }
  }
  if (!best) return;
  m.peekId = best.id;
  m.peekAt = ctx.tick;
  const es = ctx.map.enemyStarts[0];
  let nat;
  let nd = 1e18;
  for (const b of ctx.map.bases) {
    if (!es || b.isStart) continue;
    const dd = d2(b, es);
    if (dd < nd) {
      nd = dd;
      nat = b;
    }
  }
  best.move(nat ?? s.enemyStart);
}
function learn(ctx, m) {
  for (const e of ctx.lastErrors) {
    const head = /^'(train|research|build) ([^']+)'/.exec(e.message);
    if (!head) continue;
    if (head[1] === "build") {
      const at = /at \((-?\d+), (-?\d+)\)/.exec(e.message);
      if (at && e.code === "SW8008") {
        m.badTiles[at[1] + "," + at[2]] = ctx.tick;
        const bi = ctx.map.bases.findIndex((b) => String(b.tx) === at[1] && String(b.ty) === at[2]);
        if (bi >= 0) m.expandTries[String(bi)] = (m.expandTries[String(bi)] ?? 0) + 25;
      }
      continue;
    }
    if (e.code === "SW8007") continue;
    const key = head[2] ?? "";
    const k = (head[1] === "train" ? "u:" : "r:") + key.slice(key.indexOf(":") + 1);
    m.bad[k] = (m.bad[k] ?? 0) + 1;
  }
  for (const k in m.badTiles) if (ctx.tick - (m.badTiles[k] ?? 0) > 1200) delete m.badTiles[k];
  if (ctx.tick % 1200 === 0) for (const k in m.bad) m.bad[k] = Math.floor((m.bad[k] ?? 0) / 2);
}
function commander(lv, meta) {
  const every = Math.max(1, Math.round(lv.think / 4));
  return defineBot({
    ...meta,
    onStep(ctx) {
      const m = initMem(ctx, lv);
      if (!m) return;
      learn(ctx, m);
      if (m.baseDist.length < ctx.map.bases.length) measureBases(ctx, m);
      const s = snapshot(ctx, m, lv);
      observe(ctx, m, s);
      const k = Math.floor(ctx.tick / ctx.stepInterval);
      if ((k + ctx.me.index) % every !== 0) return;
      const phase = every > 1 ? 0 : k % 2;
      military(ctx, m, s);
      if (lv.micro) micro(ctx, m, s);
      if (phase === 0) {
        supply(ctx, m, s);
        buildOrder(ctx, m, s);
      }
      economy(ctx, m, s);
      if (phase === 0 && wantExpand(ctx, m, s)) expand(ctx, m, s);
      const hold = reserve(ctx, m, s);
      spend(s, hold.m, hold.g);
      s.held = hold.m;
      if (m.prof.heroes.length) trainHeroes(ctx, m, s);
      if (phase === 0) {
        walkers(ctx, m, s);
        if (m.step >= 3 || s.minerals > 400) macro(ctx, m, s);
        if (m.prof.growth.length) growUnits(ctx, m, s);
      }
      production(ctx, m, s);
      if (lv.scout) {
        scout(ctx, m, s);
        peek(ctx, m, s);
      }
    }
  });
}

// users/mister-teddy/bots/commander/index.ts
var params = {
  think: 4,
  maxWorkers: 70,
  attackSupply: 60,
  firstAttack: 180,
  micro: true,
  scout: true,
  maxBases: 4,
  slow: 1,
  prodScale: 1,
  apm: 16,
  queue: 2,
  gasPer: 3,
  armyFirst: true,
  expandSupply: 0,
  defense: true,
  pull: true,
  cautious: true
};
var index_default = defineBot2(commander(params, { id: "commander", name: "Commander", desc: "Macro, tech, counter, push", avatar: "bears:ursa-major" }));
export {
  index_default as default,
  params
};
