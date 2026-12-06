// Vine Raid: a race-typed Plants bot that plays hit-and-run with two units. Reedpaws (fast,
// flying, shoot on the move) raid far from the enemy army; Volley Sprouts (12-tile range)
// hold home behind Podspitters. Everyone kites what shoots shorter, pulls back when hurt or
// outnumbered, regrows (plants regenerate) and comes back.
//
// Race typing at work: narrowing `if (b.type === 'potting-grove')` ONLY autocompletes grove
// units on `b.train(...)`, `if (b.type === 'sunbloom-heart')` ONLY offers 'elder-sunbloom' on
// `b.morph(...)`, and `if (u.type === 'tumblepea')` ONLY autocompletes 'volley' on `u.cast(...)`.

import { defineBot, type EnemyView, type Vec2 } from '@slopwar/api';
import type plants from '../../races/plants/index.ts';

interface Mem {
  state?: 'gather' | 'raid';
  /** enemy fighters seen lately: id -> value, where and when */
  foes?: Record<string, { v: number; x: number; y: number; t: number }>;
  /** when the raid last fell back */
  backAt?: number;
  /** enemy structures we have seen: where, whether it is a hall, whether it shoots */
  seen?: Record<string, { x: number; y: number; hall: boolean; guns: boolean }>;
  /** where the raid is headed, and since when */
  goal?: Vec2;
  goalAt?: number;
  /** the Sproutling sent to the next base */
  walker?: number;
  /** the base we last ordered a hall at */
  tried?: { tx: number; ty: number; x: number; y: number };
  /** bases a hall was refused at (an enemy building we never saw), by "tx,ty": until which tick to skip them */
  skip?: Record<string, number>;
}

type Place = 'sunbulb' | 'nectar-well' | 'potting-grove' | 'podspitter';

export default defineBot<typeof plants>({
  id: 'vine-raid',
  name: 'Vine Raid',
  desc: 'Reedpaws raid, Volley Sprouts hold, all regrow',
  race: 'plants',
  avatar: 'reedpaw',

  onStep(ctx) {
    const mem = ctx.memory as Mem;
    const me = ctx.me;
    const workers = ctx.units.filter((u) => u.type === 'sproutling' && !u.inside);
    const army = ctx.units.filter((u) => u.type === 'reedpaw' || u.type === 'tumblepea');
    const halls = ctx.buildings.filter((b) => b.type === 'sunbloom-heart' || b.type === 'elder-sunbloom' || b.type === 'solstice-crown');
    const home: Vec2 = halls[0] ?? me.startPos;
    const has = (t: string): number =>
      ctx.buildings.filter((b) => b.type === t).length + workers.filter((w) => w.order.kind === 'build' && w.order.buildType === t).length;
    const built = (t: string): boolean => ctx.buildings.some((b) => b.type === t && b.built);
    const elder = built('elder-sunbloom') || built('solstice-crown');
    const sup = me.supplyUsed;
    let minerals = me.minerals;
    let gas = me.gas;

    // ---- what we know about the enemy
    const seen = (mem.seen ??= {});
    for (const e of ctx.enemies) {
      if (!e.isBuilding) continue;
      const d = ctx.data.building(e.type, e.race);
      seen[String(e.id)] = { x: e.x, y: e.y, hall: d?.role === 'townhall', guns: (d?.weapons.length ?? 0) > 0 };
    }
    for (const ev of ctx.events) if (ev.kind === 'enemyKilled' && ev.isBuilding) delete seen[String(ev.id)];
    for (const k in seen) {
      const s = seen[k]!;
      if (ctx.map.visible(Math.floor(s.x), Math.floor(s.y)) && !ctx.enemies.some((e) => String(e.id) === k)) delete seen[k];
    }

    // ---- economy: mine, 3 per nectar cup (1 while gas piles up), 16 sproutlings a hall
    const mins = ctx.resources.filter((r) => r.kind === 'mineral' && r.amount > 0 && halls.some((h) => ctx.math.dist(h, r) < 10));
    const mineral = new Set(ctx.resources.filter((r) => r.kind === 'mineral').map((r) => r.id));
    const cups = ctx.resources.filter((r) => r.kind === 'refinery' && r.owner === me.index && r.amount > 0 && ctx.buildings.some((b) => b.id === r.id && b.built));
    for (const r of cups) {
      const on = workers.filter((w) => w.order.kind === 'gather' && w.order.targetId === r.id).length + ctx.units.filter((w) => w.inside === r.id).length;
      const per = gas > 400 ? 1 : 3;
      if (on > per) {
        for (const w of workers.filter((x) => x.order.kind === 'gather' && x.order.targetId === r.id && !x.carrying).slice(0, on - per)) {
          const m = ctx.math.nearest(w, mins);
          if (m) w.gather(m);
        }
      }
      const free = workers.filter((w) => w.idle || (w.order.kind === 'gather' && mineral.has(w.order.targetId ?? -1) && !w.carrying));
      for (let i = on; i < per && free.length; i++) free.splice(free.indexOf(ctx.math.nearest(r, free)!), 1)[0]!.gather(r);
    }
    for (const w of workers) {
      if (!w.idle) continue;
      const m = ctx.math.nearest(w, mins);
      if (m) w.gather(m);
    }
    const wantWorkers = Math.min(50, halls.filter((h) => h.built).length * 16 + cups.length * 3);
    for (const h of halls) {
      if (h.built && h.queue.length === 0 && workers.length < wantWorkers && minerals >= 50 && sup < me.supplyMax) {
        h.train('sproutling');
        minerals -= 50;
      }
    }

    // ---- buildings: behind the hall, away from its minerals, so workers are never walled in;
    // Podspitters at the front hall, facing the enemy
    const field = ctx.resources.filter((r) => r.kind !== 'refinery' && ctx.math.dist(r, home) < 10);
    const fc = ctx.math.centroid(field) ?? { x: home.x, y: home.y + 1 };
    const away = ctx.math.dist(home, fc) || 1;
    const yard: Vec2 = { x: home.x + ((home.x - fc.x) / away) * 6, y: home.y + ((home.y - fc.y) / away) * 6 };
    const foe = ctx.map.enemyStarts[0] ?? home;
    const frontHall = halls.slice().sort((a, b) => ctx.math.dist(a, foe) - ctx.math.dist(b, foe))[0] ?? home;
    const fd = ctx.math.dist(frontHall, foe) || 1;
    const front: Vec2 = { x: frontHall.x + ((foe.x - frontHall.x) / fd) * 4, y: frontHall.y + ((foe.y - frontHall.y) / fd) * 4 };
    const builder = (): (typeof workers)[number] | undefined =>
      workers.find((w) => w.order.kind === 'gather' && !w.carrying && w.id !== mem.walker) ?? workers.find((w) => w.idle);
    const place = (t: Place): boolean => {
      const d = ctx.data.building(t);
      if (!d || minerals < d.minerals || gas < d.gas) return false;
      const w = builder();
      const spot = ctx.map.findPlacement(t, t === 'nectar-well' ? home : t === 'podspitter' ? front : yard, 16);
      if (!w || !spot) return false;
      w.build(t, spot);
      minerals -= d.minerals;
      gas -= d.gas;
      return true;
    };
    const producers = has('potting-grove');
    const bulbs = ctx.buildings.filter((b) => b.type === 'sunbulb' && !b.built).length + workers.filter((w) => w.order.buildType === 'sunbulb').length;
    if (me.supplyMax < 200 && me.supplyMax - sup <= 3 + producers * 2 && bulbs < 1 + (sup > 60 ? 1 : 0)) place('sunbulb');

    // more halls on a schedule: the raiders live on minerals
    const hallsWanted = sup >= 80 ? 4 : sup >= 40 ? 3 : sup >= 20 ? 2 : 1;
    const skip = (mem.skip ??= {});
    if (mem.tried) {
      const t = mem.tried;
      mem.tried = undefined;
      const accepted = workers.some((w) => w.order.buildType === 'sunbloom-heart') || halls.some((h) => ctx.math.dist(h, t) < 8);
      if (!accepted) skip[`${t.tx},${t.ty}`] = ctx.tick + 3600;
    }
    const expanding = halls.length < hallsWanted && !workers.some((w) => w.order.buildType === 'sunbloom-heart');
    if (expanding && minerals >= 400) {
      // nearest base nobody holds; one still in the fog gets a walk first (placing needs explored ground)
      const taken = (b: Vec2): boolean => ctx.buildings.some((x) => ctx.math.dist(x, b) < 8) || Object.values(seen).some((x) => ctx.math.dist(x, b) < 8);
      const open = ctx.map.bases.filter(
        (b) => !taken(b) && (skip[`${b.tx},${b.ty}`] ?? -1) < ctx.tick && (!ctx.map.explored(b.tx, b.ty) || ctx.map.canPlace('sunbloom-heart', b.tx, b.ty)),
      );
      // explored but blocked right now (units in the way): try a neighbouring tile
      const spotAt = (b: { tx: number; ty: number }): Vec2 | null => {
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (ctx.map.canPlace('sunbloom-heart', b.tx + dx, b.ty + dy)) return { x: b.tx + dx, y: b.ty + dy };
        return null;
      };
      const base = open.sort((a, b) => (ctx.map.pathDistance(home, a) ?? 1e9) - (ctx.map.pathDistance(home, b) ?? 1e9))[0];
      const w = workers.find((x) => x.id === mem.walker) ?? builder();
      if (base && w) {
        mem.walker = w.id;
        const spot = ctx.map.explored(base.tx, base.ty) ? spotAt(base) : null;
        if (spot) {
          w.build('sunbloom-heart', spot);
          mem.tried = { tx: base.tx, ty: base.ty, x: base.x, y: base.y };
        }
        else if (w.order.kind !== 'move' && ctx.math.dist(w, base) > 3) w.move(base);
        minerals -= 400;
      }
    }
    // the main hall grows into an Elder Sunbloom for Reedpaws
    if (sup >= 22 && !elder && built('potting-grove')) {
      for (const h of halls) {
        if (h.type === 'sunbloom-heart' && h.built && h.queue.length === 0 && h === halls[0]) {
          const d = ctx.data.building('elder-sunbloom');
          if (d && minerals >= d.minerals && gas >= d.gas) {
            h.morph('elder-sunbloom');
            minerals -= d.minerals;
            gas -= d.gas;
          }
        }
      }
    }
    const plan: [Place, number, number][] = [
      ['potting-grove', 1, 13],
      ['nectar-well', 1, 15],
      ['potting-grove', 2, 24],
      ['nectar-well', 2, 28],
      ['podspitter', 2, 30],
      ['potting-grove', 3, 34],
      ['podspitter', 4, 44],
      ['potting-grove', 4, 48],
      ['nectar-well', 3, 56],
      ['potting-grove', 5, 64],
      ['nectar-well', 4, 72],
    ];
    for (const [t, n, at] of plan) {
      if (sup < at || has(t) >= n || (expanding && minerals < 550)) continue;
      if (t === 'nectar-well' && !ctx.resources.some((r) => r.kind === 'geyser' && halls.some((h) => h.built && ctx.math.dist(h, r) < 10))) continue;
      place(t);
      break;
    }
    if (minerals > 600 && has('potting-grove') < 7) place('potting-grove');

    // ---- research and production
    const sprouts = army.filter((u) => u.type === 'tumblepea').length;
    const reeds = army.length - sprouts;
    const learned = (r: string): boolean => me.upgrades.includes(r) || ctx.buildings.some((b) => b.queue.some((q) => q.kind === 'research' && q.id === r));
    for (const b of ctx.buildings) {
      if (b.type !== 'potting-grove' || !b.built || b.queue.length > 0) continue;
      if (!learned('rapid-volley') && sprouts >= 4 && minerals >= 100 && gas >= 100) {
        b.research('rapid-volley');
        minerals -= 100;
        gas -= 100;
        continue;
      }
      if (elder && reeds >= 4 && !learned('lily-breeze') && minerals >= 150 && gas >= 150) {
        b.research('lily-breeze');
        minerals -= 150;
        gas -= 150;
        continue;
      }
      const reed = ctx.data.unit('reedpaw');
      const sprout = ctx.data.unit('tumblepea');
      if (elder && reed && minerals >= reed.minerals && gas >= reed.gas && sup + reed.supply <= me.supplyMax && sprouts * 2 >= reeds) {
        b.train('reedpaw');
        minerals -= reed.minerals;
        gas -= reed.gas;
      } else if (sprout && minerals >= sprout.minerals && gas >= sprout.gas && sprouts < 24 && sup + 1 <= me.supplyMax && (!elder || gas < 60 || sprouts * 2 < reeds)) {
        b.train('tumblepea');
        minerals -= sprout.minerals;
        gas -= sprout.gas;
      }
    }

    // ---- fighting
    if (!army.length) return;
    const range = (e: EnemyView, air: boolean): number => {
      const d = e.isBuilding ? ctx.data.building(e.type, e.race) : ctx.data.unit(e.type, e.race);
      let r = -1;
      for (const w of d?.weapons ?? []) if (w.targets === 'both' || (w.targets === 'air') === air) r = Math.max(r, w.range);
      return r;
    };
    const value = (e: { type: string; race: string }, bld: boolean): number => {
      const d = bld ? ctx.data.building(e.type, e.race) : ctx.data.unit(e.type, e.race);
      return d ? d.minerals + d.gas * 1.5 : 100;
    };
    const fighters = ctx.enemies.filter((e) => !e.worker && (e.isBuilding ? e.built && range(e, false) >= 0 : range(e, false) >= 0 || range(e, true) >= 0));
    // Reedpaws raid (everyone once the army is big); Volley Sprouts hold home until then
    const strike = army.length >= 24 ? army : army.filter((u) => u.type === 'reedpaw');
    let ours = 0;
    for (const u of strike) ours += value(u, false) * (u.hp / u.maxHp);
    const center = ctx.math.centroid(strike) ?? home;
    // their army, as last seen: raid where it is not
    const foes = (mem.foes ??= {});
    for (const e of fighters) if (!e.isBuilding) foes[String(e.id)] = { v: value(e, false), x: e.x, y: e.y, t: ctx.tick };
    for (const ev of ctx.events) if (ev.kind === 'enemyKilled') delete foes[String(ev.id)];
    let foeV = 0;
    const foeAt: Vec2[] = [];
    for (const k in foes) {
      const f = foes[k]!;
      if (ctx.tick - f.t > 2400) delete foes[k];
      else {
        foeV += f.v;
        if (ctx.tick - f.t < 600) foeAt.push(f);
      }
    }
    const foeCenter = ctx.math.centroid(foeAt);

    // enemies at our buildings: everyone home
    const raiders = ctx.enemies.filter((e) => !e.isBuilding && !e.worker && ctx.buildings.some((b) => ctx.math.dist(b, e) < 12));
    const guard: Vec2 | null = ctx.math.centroid(raiders);
    let goal: Vec2 | null = null;
    if (guard) {
      goal = guard;
      mem.state = 'gather';
    } else {
      // outnumbered where the raid stands, or their army is far bigger: fall back and come again
      let theirs = 0;
      const air = strike.length > 0 && strike.every((u) => u.air);
      for (const e of ctx.math.inRange(center, fighters, 12)) if (range(e, air) >= 0) theirs += value(e, e.isBuilding) * (e.isBuilding ? 1.5 : 1);
      if (mem.state === 'raid' && (theirs > ours * 0.9 || ours < foeV * 0.4)) {
        mem.state = 'gather';
        mem.backAt = ctx.tick;
      }
      const healthy = strike.filter((u) => u.hp > u.maxHp * 0.7).length;
      const ready = strike.length >= 6 && healthy >= strike.length * 0.75 && ctx.tick - (mem.backAt ?? -1e9) > 300;
      if (mem.state !== 'raid' && ready && (ours >= foeV * 0.6 || sup > 150)) mem.state = 'raid';
      if (mem.state !== 'raid') mem.goal = undefined;
      else {
        // keep one target until it is cleared; then a hall far from their army, else any
        // structure, else a base we have not looked at
        const cur = mem.goal;
        const cleared = cur && ctx.math.dist(center, cur) < 6 && !ctx.enemies.some((e) => ctx.math.dist(e, cur) < 10);
        if (!cur || cleared || ctx.tick - (mem.goalAt ?? 0) > 1200) {
          if (cur && cleared) for (const k in seen) if (ctx.math.dist(seen[k]!, cur) < 10) delete seen[k];
          let best: Vec2 | null = null;
          let bestD = 1e9;
          for (const k in seen) {
            const s = seen[k]!;
            // stay off defended ground until the army is big enough to break it
            let guarded = 0;
            if (sup < 150) for (const j in seen) if (seen[j]!.guns && ctx.math.dist(seen[j]!, s) < 9) guarded++;
            const d = ctx.math.dist(center, s) * 0.5 - (s.hall ? 20 : 0) - (foeCenter ? ctx.math.dist(foeCenter, s) : 0) + guarded * 40;
            if (d < bestD) {
              bestD = d;
              best = s;
            }
          }
          const unseen = ctx.map.bases.filter((b) => !ctx.map.visible(Math.floor(b.x), Math.floor(b.y)) && ctx.math.dist(b, home) > 20);
          const pick = best ?? ctx.map.enemyStarts.find((b) => !ctx.map.explored(b.tx, b.ty)) ?? ctx.rng.pick(unseen) ?? null;
          mem.goal = pick ? { x: pick.x, y: pick.y } : undefined;
          mem.goalAt = ctx.tick;
        }
        goal = mem.goal ?? null;
      }
    }
    const rally: Vec2 = { x: (frontHall.x + front.x) / 2, y: (frontHall.y + front.y) / 2 };
    const raid = new Set(strike.map((u) => u.id));

    for (const u of army) {
      // hurt: pull back to regrow
      if (u.hp < u.maxHp * 0.4 && !guard) {
        if (ctx.math.dist(u, rally) > 6) u.move(rally);
        continue;
      }
      let threat: EnemyView | undefined;
      let td = 1e9;
      for (const e of fighters) {
        const r = range(e, u.air);
        if (r < 0) continue;
        const d = ctx.math.dist(u, e) - r;
        if (d < td) {
          td = d;
          threat = e;
        }
      }
      // raiders do not stand and trade: leave when what can hit them nearby outweighs them
      if (raid.has(u.id) && !guard && threat && td < 3) {
        let danger = 0;
        for (const e of ctx.math.inRange(u, fighters, 9)) if (range(e, u.air) >= 0) danger += value(e, e.isBuilding) * (e.isBuilding ? 1.5 : 1);
        let mates = 0;
        for (const x of ctx.math.inRange(u, strike, 9)) mates += value(x, false) * (x.hp / x.maxHp);
        if (danger > mates * 0.8) {
          u.move(rally);
          continue;
        }
      }
      // kite whatever shoots shorter than we do
      const mine = u.type === 'tumblepea' ? 12 : 6;
      if (threat && td < 1.5 && range(threat, u.air) < mine) {
        const d = ctx.math.dist(u, threat) || 1;
        const x = ctx.math.clamp(u.x + ((u.x - threat.x) / d) * 3, 1, ctx.map.width - 2);
        const y = ctx.math.clamp(u.y + ((u.y - threat.y) / d) * 3, 1, ctx.map.height - 2);
        u.move({ x, y });
        continue;
      }
      if (u.type === 'tumblepea' && threat && td < 6 && me.upgrades.includes('rapid-volley') && !(u.cooldowns['volley'] ?? 0)) {
        u.cast('volley');
      }
      // in a mineral line: shoot workers first
      const prey = ctx.math.nearest(u, ctx.enemies.filter((e) => e.worker && ctx.math.dist(u, e) < mine + 1));
      if (prey && (!threat || td > 2)) {
        if (u.order.targetId !== prey.id) u.attack(prey);
        continue;
      }
      const to = (raid.has(u.id) ? goal : guard) ?? rally;
      if (u.idle || (u.order.kind === 'move' && ctx.tick % 40 === 0) || (ctx.tick % 80 === 0 && ctx.math.dist(u, to) > 8)) {
        if (ctx.math.dist(u, to) > 5) u.amove(to);
      }
    }
  },
});
