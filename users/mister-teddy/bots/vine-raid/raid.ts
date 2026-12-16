// The Plants raid both raid bots share: Shellnut Rollers (no attack) walk ahead and taunt
// whatever reaches the shooters, which focus fire and step back between shots. Everyone pulls
// back when hurt or outnumbered, regrows (plants regenerate) and comes back.
//
// Race typing at work: narrowing `if (b.type === 'potting-grove')` ONLY autocompletes grove
// units on `b.train(...)`, and `if (u.type === 'shellnut')` ONLY autocompletes 'taunt' on `u.cast(...)`.

import type { BotDef, EnemyView, Vec2 } from '@slopwar/api';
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
  /** army hp last step, to notice hits from nothing we can see */
  hp?: Record<string, number>;
  /** building types whose last placement was refused (units in the way): until which tick to wait */
  refused?: Record<string, number>;
  /** where something unseen (cloaked, burrowed, dug in) hurt us, and when */
  unseen?: { x: number; y: number; t: number }[];
}

type Place = 'sunbulb' | 'nectar-well' | 'potting-grove' | 'podspitter';
type Shooter = 'tumblepea' | 'cinderpod';

export interface Raid {
  /** what the raid is built around; until its tech is up, Volley Sprouts fill in */
  shooter: Shooter;
  /** hall upgrade the shooter needs */
  tech?: 'elder-sunbloom';
  /** supply at which the second Nectar Well goes down */
  wellAt: number;
}

export function raid(p: Raid, meta: Pick<BotDef<typeof plants>, 'id' | 'name' | 'desc'>): BotDef<typeof plants> {
  return {
  ...meta,
  race: 'plants',
  avatar: p.shooter,

  onStep(ctx) {
    const mem = ctx.memory as Mem;
    const me = ctx.me;
    const { dist } = ctx.math;
    const workers = ctx.units.filter((u) => u.type === 'sproutling' && !u.inside);
    const isShooter = (t: string): t is Shooter => t === p.shooter || t === 'tumblepea';
    const army = ctx.units.filter((u) => isShooter(u.type) || u.type === 'shellnut');
    const halls = ctx.buildings.filter((b) => b.type === 'sunbloom-heart' || b.type === 'elder-sunbloom' || b.type === 'solstice-crown');
    const home: Vec2 = halls[0] ?? me.startPos;
    const has = (t: string): number =>
      ctx.buildings.filter((b) => b.type === t).length + workers.filter((w) => w.order.kind === 'build' && w.order.buildType === t).length;
    const sup = me.supplyUsed;
    let minerals = me.minerals;
    let gas = me.gas;

    // ground moves only ever target walkable tiles inside the map
    const walk = (p: Vec2): Vec2 | null => {
      const x = ctx.math.clamp(p.x, 1, ctx.map.width - 2);
      const y = ctx.math.clamp(p.y, 1, ctx.map.height - 2);
      if (ctx.map.walkable(Math.floor(x), Math.floor(y))) return { x, y };
      for (let r = 1; r <= 4; r++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
            const tx = Math.floor(x) + dx;
            const ty = Math.floor(y) + dy;
            if (tx >= 1 && ty >= 1 && tx < ctx.map.width - 1 && ty < ctx.map.height - 1 && ctx.map.walkable(tx, ty)) return { x: tx + 0.5, y: ty + 0.5 };
          }
        }
      }
      return null;
    };
    // re-issue a move only when the current one heads somewhere else
    const heading = (u: { order: { kind: string; x?: number; y?: number } }, kind: string, p: Vec2, slack: number): boolean =>
      u.order.kind === kind && u.order.x !== undefined && u.order.y !== undefined && dist({ x: u.order.x, y: u.order.y }, p) < slack;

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

    // ---- economy: two sproutlings a patch at every finished hall, gas only as much as sprouts
    // and research need
    const ready = halls.filter((h) => h.built);
    const patches = new Map<number, number>();
    const fieldOf = new Map<number, number[]>();
    for (const h of ready) {
      const f = ctx.resources.filter((r) => r.kind === 'mineral' && r.amount > 0 && dist(h, r) < 9 && !patches.has(r.id));
      for (const r of f) patches.set(r.id, h.id);
      fieldOf.set(h.id, f.map((r) => r.id));
    }
    const onPatch = new Map<number, number>();
    const onHall = new Map<number, number>();
    for (const w of workers) {
      const t = w.order.kind === 'gather' ? w.order.targetId : undefined;
      if (t === undefined || !patches.has(t)) continue;
      onPatch.set(t, (onPatch.get(t) ?? 0) + 1);
      onHall.set(patches.get(t)!, (onHall.get(patches.get(t)!) ?? 0) + 1);
    }
    // the least-worked patch of the nearest hall with room, else the nearest patch at all
    const mine = (w: (typeof workers)[number]): void => {
      const open = ready.filter((h) => (onHall.get(h.id) ?? 0) < (fieldOf.get(h.id)?.length ?? 0) * 2);
      const h = ctx.math.nearest(w, open.length ? open : ready);
      if (!h) return;
      let best: number | undefined;
      for (const id of fieldOf.get(h.id) ?? []) if (best === undefined || (onPatch.get(id) ?? 0) < (onPatch.get(best) ?? 0)) best = id;
      if (best === undefined) return;
      const was = w.order.kind === 'gather' ? w.order.targetId : undefined;
      if (was !== undefined && patches.has(was)) {
        onPatch.set(was, (onPatch.get(was) ?? 1) - 1);
        onHall.set(patches.get(was)!, (onHall.get(patches.get(was)!) ?? 1) - 1);
      }
      onPatch.set(best, (onPatch.get(best) ?? 0) + 1);
      onHall.set(h.id, (onHall.get(h.id) ?? 0) + 1);
      w.gather(best);
    };
    const cups = ctx.resources.filter((r) => r.kind === 'refinery' && r.owner === me.index && r.amount > 0 && ctx.buildings.some((b) => b.id === r.id && b.built));
    const per = gas > 300 ? 0 : gas > 100 ? 2 : 3;
    for (const r of cups) {
      const on = workers.filter((w) => w.order.kind === 'gather' && w.order.targetId === r.id).length + ctx.units.filter((w) => w.inside === r.id).length;
      if (on > per) for (const w of workers.filter((x) => x.order.kind === 'gather' && x.order.targetId === r.id && !x.carrying).slice(0, on - per)) mine(w);
      const free = workers.filter((w) => w.order.kind === 'gather' && patches.has(w.order.targetId ?? -1) && !w.carrying && w.id !== mem.walker);
      for (let i = on; i < per && free.length; i++) free.splice(free.indexOf(ctx.math.nearest(r, free)!), 1)[0]!.gather(r);
    }
    for (const w of workers) if (w.idle && w.id !== mem.walker) mine(w);
    // a crowded hall hands its spare sproutlings to one with room
    if (ctx.tick % 100 === 0) {
      for (const h of ready) {
        const extra = (onHall.get(h.id) ?? 0) - (fieldOf.get(h.id)?.length ?? 0) * 2;
        if (extra <= 0) continue;
        const spare = workers.filter((w) => w.order.kind === 'gather' && patches.get(w.order.targetId ?? -1) === h.id && !w.carrying).slice(0, extra);
        for (const w of spare) mine(w);
      }
    }
    let room = 0;
    for (const h of ready) room += (fieldOf.get(h.id)?.length ?? 0) * 2;
    const wantWorkers = Math.min(42, room + cups.length * 3 + (halls.length < 3 ? 6 : 2));
    for (const h of ready) {
      if (h.queue.length === 0 && workers.length < wantWorkers && minerals >= 50 && sup < me.supplyMax) {
        h.train('sproutling');
        minerals -= 50;
      }
    }

    // ---- buildings: behind the hall, away from its minerals, so workers are never walled in
    const field = ctx.resources.filter((r) => r.kind !== 'refinery' && dist(r, home) < 10);
    const fc = ctx.math.centroid(field) ?? { x: home.x, y: home.y + 1 };
    const away = dist(home, fc) || 1;
    const yard: Vec2 = { x: home.x + ((home.x - fc.x) / away) * 6, y: home.y + ((home.y - fc.y) / away) * 6 };
    const foe = ctx.map.enemyStarts[0] ?? home;
    const builder = (): (typeof workers)[number] | undefined =>
      workers.find((w) => w.order.kind === 'gather' && !w.carrying && w.id !== mem.walker) ?? workers.find((w) => w.idle);
    // saving up for a hall: everything else waits on what is left above its price
    let reserve = 0;
    const refused = (mem.refused ??= {});
    for (const e of ctx.lastErrors) {
      const m = e.command === 'build' ? /'build ([a-z-]+)'/.exec(e.message) : null;
      if (m) refused[m[1]!] = ctx.tick + 60;
    }
    // a free tile ring around every building, so new sprouts never get walled in
    const blocks = [...ctx.buildings, ...ctx.resources.filter((r) => r.kind !== 'refinery')];
    const roomy = (t: Place, size: readonly [number, number], near: Vec2): Vec2 | null => {
      const [w, h] = size;
      const cx = Math.round(near.x - w / 2);
      const cy = Math.round(near.y - h / 2);
      for (let r = 0; r <= 10; r++) {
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
    const place = (t: Place, near?: Vec2): boolean => {
      const d = ctx.data.building(t);
      if (!d || minerals - reserve < d.minerals || gas < d.gas || (refused[t] ?? 0) > ctx.tick) return false;
      const w = builder();
      // the turf only spreads so far: fall back to other halls when the yard is full
      const anchors = near ? [near] : t === 'nectar-well' ? [home] : [yard, home, ...ready];
      let spot: Vec2 | null = null;
      for (const a of anchors) if ((spot = t === 'nectar-well' ? ctx.map.findPlacement(t, a, 12) : roomy(t, d.size, a))) break;
      if (!w || !spot) return false;
      w.build(t, spot);
      minerals -= d.minerals;
      gas -= d.gas;
      return true;
    };
    const groves = has('potting-grove');
    const bulbs = ctx.buildings.filter((b) => b.type === 'sunbulb' && !b.built).length + workers.filter((w) => w.order.buildType === 'sunbulb').length;
    // supply comes first: if a Sunbulb is due but unaffordable, nothing else spends its price
    let bulbDue = 0;
    if (me.supplyMax < 200 && me.supplyMax - sup <= 2 + groves + ready.length && bulbs < Math.max(1 + Math.floor(groves / 4), Math.ceil((sup + 2 + groves - me.supplyMax) / 8)) && !place('sunbulb')) bulbDue = ctx.data.building('sunbulb')?.minerals ?? 100;

    // more halls on a schedule: the raiders live on minerals
    const hallsWanted = sup >= 100 ? 4 : sup >= 56 ? 3 : sup >= 22 ? 2 : 1;
    const skip = (mem.skip ??= {});
    if (mem.tried) {
      const t = mem.tried;
      mem.tried = undefined;
      const accepted = workers.some((w) => w.order.buildType === 'sunbloom-heart') || halls.some((h) => dist(h, t) < 8);
      if (!accepted) skip[`${t.tx},${t.ty}`] = ctx.tick + 3600;
    }
    const expanding = halls.length < hallsWanted && !workers.some((w) => w.order.buildType === 'sunbloom-heart');
    if (expanding && minerals >= 400) {
      // nearest base nobody holds; one still in the fog gets a walk first (placing needs explored ground)
      const taken = (b: Vec2): boolean => ctx.buildings.some((x) => dist(x, b) < 8) || Object.values(seen).some((x) => dist(x, b) < 8);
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
        } else if (w.order.kind !== 'move' && dist(w, base) > 3) {
          const to = walk(base);
          if (to) w.move(to);
        }
        minerals -= 400;
      }
    }
    reserve = (expanding && minerals < 400 ? 400 : 0) + bulbDue;
    // the first building we want but cannot afford yet holds back its price from production
    let held = false;
    const want = (t: Place, near?: Vec2): boolean => {
      if (place(t, near)) return true;
      const d = ctx.data.building(t);
      if (!held && d && minerals - reserve < d.minerals) {
        reserve += d.minerals;
        held = true;
      }
      return false;
    };
    // every outer hall grows two Podspitters on its enemy side; groves keep pace with income
    const spitters = (h: Vec2): number =>
      ctx.buildings.filter((b) => b.type === 'podspitter' && dist(b, h) < 9).length + workers.filter((w) => w.order.buildType === 'podspitter' && w.order.x !== undefined && dist({ x: w.order.x, y: w.order.y ?? 0 }, h) < 9).length;
    if (sup >= 34) {
      for (const h of ready) {
        if ((h === halls[0] && sup < 70) || spitters(h) >= 2) continue;
        const d = dist(h, foe) || 1;
        want('podspitter', { x: h.x + ((foe.x - h.x) / d) * 4, y: h.y + ((foe.y - h.y) / d) * 4 });
        break;
      }
    }
    const grovesWanted = sup < 12 ? 0 : Math.min(11, Math.max(1, Math.floor(workers.length / 6)));
    const plan: [Place, number, number][] = [
      ['potting-grove', 1, 12],
      ['nectar-well', 1, 14],
      ['potting-grove', grovesWanted, 0],
      ['nectar-well', 2, p.wellAt],
    ];
    for (const [t, n, at] of plan) {
      if (sup < at || has(t) >= n) continue;
      if (t === 'nectar-well' && !ctx.resources.some((r) => r.kind === 'geyser' && halls.some((h) => h.built && dist(h, r) < 10))) continue;
      want(t);
      break;
    }
    if (minerals - reserve > 400 && groves < 11) place('potting-grove');

    // ---- tech: the main hall grows into the one the shooter needs
    const teched = !p.tech || ctx.buildings.some((b) => b.built && (b.type === 'elder-sunbloom' || b.type === 'solstice-crown'));
    const upgrading = halls.some((h) => h.queue.some((q) => q.kind === 'morph'));
    if (p.tech && !teched && !upgrading && groves > 0 && sup >= 20) {
      const up = ctx.data.building(p.tech);
      const main = ready.find((h) => h.type === 'sunbloom-heart' && h.queue.length === 0);
      if (up && main?.type === 'sunbloom-heart') {
        if (minerals - reserve >= up.minerals && gas >= up.gas) {
          main.morph(p.tech);
          minerals -= up.minerals;
          gas -= up.gas;
        } else reserve += up.minerals;
      }
    }

    // ---- research and production: a Shellnut for every three sprouts
    const shooterSupply = (u: { type: string }): number => ctx.data.unit(u.type)?.supply ?? 1;
    let sprouts = 0;
    for (const u of army) if (isShooter(u.type)) sprouts += shooterSupply(u);
    const nuts = army.filter((u) => u.type === 'shellnut').length;
    const learned = (r: string): boolean => me.upgrades.includes(r) || ctx.buildings.some((b) => b.queue.some((q) => q.kind === 'research' && q.id === r));
    let queuedNuts = ctx.buildings.reduce((n, b) => n + b.queue.filter((q) => q.id === 'shellnut').length, 0);
    for (const b of ctx.buildings) {
      if (b.type !== 'potting-grove' || !b.built || b.queue.length > 0) continue;
      if (p.shooter === 'tumblepea' && !learned('rapid-volley') && sprouts >= 6 && minerals - reserve >= 100 && gas >= 100) {
        b.research('rapid-volley');
        minerals -= 100;
        gas -= 100;
        continue;
      }
      if (nuts >= 3 && !learned('hardened-rind') && minerals - reserve >= 100 && gas >= 100) {
        b.research('hardened-rind');
        minerals -= 100;
        gas -= 100;
        continue;
      }
      const nut = ctx.data.unit('shellnut');
      const sprout = ctx.data.unit(teched ? p.shooter : 'tumblepea');
      if (nut && sprouts >= 3 && (nuts + queuedNuts) * 3 < sprouts + 3 && nuts + queuedNuts < 10 && minerals - reserve >= nut.minerals && gas >= nut.gas && sup + nut.supply <= me.supplyMax) {
        b.train('shellnut');
        queuedNuts++;
        minerals -= nut.minerals;
        gas -= nut.gas;
      } else if (sprout && minerals - reserve >= sprout.minerals && gas >= sprout.gas && sup + sprout.supply <= me.supplyMax) {
        b.train(teched ? p.shooter : 'tumblepea');
        minerals -= sprout.minerals;
        gas -= sprout.gas;
      }
    }

    // ---- fighting
    if (!army.length) return;
    // a unit in another mode (braced, dug in...) fights with that mode's weapons
    const range = (e: EnemyView, air: boolean): number => {
      const d = e.isBuilding ? ctx.data.building(e.type, e.race) : ctx.data.unit(e.type, e.race);
      const mode = !e.isBuilding && e.defId.includes('@') ? ctx.data.unit(e.type, e.race)?.modes.find((m) => e.defId.endsWith(`@${m.key}`)) : undefined;
      let r = -1;
      for (const w of mode?.weapons ?? d?.weapons ?? []) if (w.targets === 'both' || (w.targets === 'air') === air) r = Math.max(r, w.range);
      return r;
    };
    const reach = (t: Shooter): number => Math.max(0, ...(ctx.data.unit(t, 'plants')?.weapons ?? []).map((w) => w.range));
    const value = (e: { type: string; race: string }, bld: boolean): number => {
      const d = bld ? ctx.data.building(e.type, e.race) : ctx.data.unit(e.type, e.race);
      return d ? d.minerals + d.gas * 1.5 : 100;
    };
    // what can hurt our (all ground) army
    const fighters = ctx.enemies.filter((e) => !e.worker && (e.isBuilding ? e.built : true) && range(e, false) >= 0);
    const fightersUnits = fighters.filter((e) => !e.isBuilding);
    // sprouts outrange nearly everything, so they count for more than their price
    const worth = (u: (typeof army)[number]): number => value(u, false) * (u.hp / u.maxHp) * (isShooter(u.type) ? 1.4 : 1);
    let ours = 0;
    for (const u of army) ours += worth(u);
    const shooters = army.filter((u) => isShooter(u.type));
    // the main body is around the median sprout: stragglers and new sprouts join it before it moves on
    const median = (xs: number[]): number => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
    const body = shooters.length ? shooters : army;
    const center: Vec2 = body.length ? { x: median(body.map((u) => u.x)), y: median(body.map((u) => u.y)) } : home;
    const together = body.filter((u) => dist(u, center) < 12).length >= body.length * 0.7;
    // their army, as last seen: raid where it is not
    const foes = (mem.foes ??= {});
    for (const e of fightersUnits) foes[String(e.id)] = { v: value(e, false), x: e.x, y: e.y, t: ctx.tick };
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

    // enemies at our buildings: everyone home. A siege line (braced, dug in: it cannot move) is
    // only charged when we clearly outweigh it; otherwise the raid goes for their bases instead
    const rooted = (e: EnemyView): boolean => !e.isBuilding && e.defId.includes('@') && !!ctx.data.unit(e.type, e.race)?.modes.some((m) => e.defId.endsWith(`@${m.key}`) && m.speed === 0);
    const raiders = ctx.enemies.filter((e) => !e.isBuilding && ctx.buildings.some((b) => dist(b, e) < 12) && (!e.worker || dist(e, home) < 14));
    const mobile = raiders.filter((e) => !rooted(e));
    const siege = raiders.filter((e) => rooted(e));
    let siegeV = 0;
    for (const e of ctx.math.inRange(ctx.math.centroid(siege) ?? home, fighters, 10)) siegeV += value(e, e.isBuilding) * 1.5;
    const guard: Vec2 | null = ctx.math.centroid(mobile) ?? (siege.length && ours > siegeV * 1.5 ? ctx.math.centroid(siege) : null);
    const besieged = siege.length > 0 && !guard;
    let goal: Vec2 | null = null;
    // what can shoot at the army where it stands
    let theirs = 0;
    for (const e of ctx.math.inRange(center, fighters, 14)) theirs += value(e, e.isBuilding) * (e.isBuilding ? 1.5 : 1);
    if (guard) {
      goal = guard;
      mem.state = 'gather';
    } else {
      // outnumbered where the raid stands, or their army is far bigger: fall back and come again
      if (mem.state === 'raid' && (theirs > ours * 1.6 || (ours < foeV * 0.4 && !besieged))) {
        mem.state = 'gather';
        mem.backAt = ctx.tick;
      }
      const healthy = army.filter((u) => u.hp > u.maxHp * 0.7).length;
      const ready = sprouts >= 20 && nuts >= 3 && healthy >= army.length * 0.75 && ctx.tick - (mem.backAt ?? -1e9) > 400;
      // their army unseen so far is not their army gone: go out bigger
      if (mem.state !== 'raid' && ready && (foeV > 0 || sprouts >= 30) && (ours >= foeV || sup > 120 || besieged)) mem.state = 'raid';
      if (mem.state !== 'raid') mem.goal = undefined;
      else {
        // keep one target until it is cleared; then a hall far from their army, else any
        // structure, else a base we have not looked at
        const cur = mem.goal;
        const cleared = cur && dist(center, cur) < 6 && !ctx.enemies.some((e) => dist(e, cur) < 10);
        if (!cur || cleared || ctx.tick - (mem.goalAt ?? 0) > 1200) {
          if (cur && cleared) for (const k in seen) if (dist(seen[k]!, cur) < 10) delete seen[k];
          let best: Vec2 | null = null;
          let bestD = 1e9;
          for (const k in seen) {
            const s = seen[k]!;
            // stay off defended ground until the army is big enough to break it
            let guarded = 0;
            if (sup < 130) for (const j in seen) if (seen[j]!.guns && dist(seen[j]!, s) < 9) guarded++;
            const d = dist(center, s) * 0.5 - (s.hall ? 20 : 0) - (foeCenter ? dist(foeCenter, s) : 0) + guarded * 25;
            if (d < bestD) {
              bestD = d;
              best = s;
            }
          }
          const unseen = ctx.map.bases.filter((b) => !ctx.map.visible(Math.floor(b.x), Math.floor(b.y)) && dist(b, home) > 20);
          const pick = best ?? ctx.map.enemyStarts.find((b) => !ctx.map.explored(b.tx, b.ty)) ?? ctx.rng.pick(unseen) ?? null;
          mem.goal = pick ? (walk(pick) ?? undefined) : undefined;
          mem.goalAt = ctx.tick;
        }
        goal = mem.goal ?? null;
      }
    }
    // hits from nothing we can see (cloaked, burrowed, dug in): remember the spot for a while and
    // keep off it; enemy spell areas count too while they last
    const lastHp = (mem.hp ??= {});
    const unseen = (mem.unseen ??= []);
    const mark = (p: Vec2): void => {
      const z = unseen.find((x) => dist(x, p) < 3);
      if (z) z.t = ctx.tick;
      else unseen.push({ x: p.x, y: p.y, t: ctx.tick });
    };
    const explained = (p: Vec2): boolean => fighters.some((e) => dist(p, e) <= range(e, false) + 2);
    // only sprout hits count: a Shellnut soaking a cloaked biter is doing its job
    for (const u of shooters) {
      const was = lastHp[String(u.id)];
      if (was !== undefined && u.hp < was - 1 && !explained(u)) mark(u);
    }
    for (const ev of ctx.events) if (ev.kind === 'unitLost' && !ev.isBuilding && isShooter(ev.type) && !explained(ev)) mark(ev);
    mem.hp = {};
    for (const u of army) mem.hp[String(u.id)] = u.hp;
    mem.unseen = unseen.filter((z) => ctx.tick - z.t < 800);
    const hazards: { x: number; y: number; r: number }[] = mem.unseen.map((z) => ({ x: z.x, y: z.y, r: 6 }));
    for (const f of ctx.effects) if (f.harmful && f.owner !== me.index && (f.kind === 'area' || f.kind === 'zone' || f.kind === 'marker')) hazards.push({ x: f.x, y: f.y, r: f.radius + 1 });
    const hazardAt = (p: Vec2): { x: number; y: number; r: number } | undefined => hazards.find((z) => dist(p, z) < z.r);
    // pushed out of any hazard, onto walkable ground
    const clear = (p: Vec2): Vec2 => {
      let q = p;
      for (const z of hazards) {
        const d = dist(q, z);
        if (d >= z.r + 1) continue;
        const k = d || 1;
        q = { x: z.x + ((q.x - z.x) / k) * (z.r + 1), y: z.y + ((q.y - z.y) / k) * (z.r + 1) };
      }
      return walk(q) ?? p;
    };

    // between the halls, a little toward the enemy: close to every base we hold
    const hc = ctx.math.centroid(halls) ?? home;
    const hd = dist(hc, foe) || 1;
    const rally: Vec2 = clear(walk({ x: hc.x + ((foe.x - hc.x) / hd) * 5, y: hc.y + ((foe.y - hc.y) / hd) * 5 }) ?? home);
    const retreating = !guard && mem.state !== 'raid';
    // a raid pushes through what it cannot see; holding and regrouping keep off it
    const raiding = mem.state === 'raid' && !guard;
    const dest: Vec2 = raiding ? (walk(goal ?? rally) ?? rally) : clear(walk(goal ?? rally) ?? rally);

    // step from `from` away from `threat` (and toward home when falling back), on walkable ground
    const stepAway = (from: Vec2, threat: Vec2, len: number): Vec2 | null => {
      const d = dist(from, threat) || 1;
      let ax = (from.x - threat.x) / d;
      let ay = (from.y - threat.y) / d;
      if (retreating) {
        const h = dist(from, rally) || 1;
        ax += ((rally.x - from.x) / h) * 0.7;
        ay += ((rally.y - from.y) / h) * 0.7;
      }
      const base = Math.atan2(ay, ax);
      for (const turn of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
        const x = from.x + Math.cos(base + turn) * len;
        const y = from.y + Math.sin(base + turn) * len;
        if (x < 1 || y < 1 || x > ctx.map.width - 2 || y > ctx.map.height - 2) continue;
        if (ctx.map.walkable(Math.floor(x), Math.floor(y))) return { x, y };
      }
      return null;
    };

    // Shellnuts: stand between the sprouts and the nearest danger, taunt what gets close
    const shells = army.filter((u) => u.type === 'shellnut');
    const danger = ctx.math.nearest(center, fightersUnits.filter((e) => dist(center, e) < 15));
    shells.forEach((u, i) => {
      if (u.type !== 'shellnut') return;
      const close = ctx.enemies.filter((e) => !e.isBuilding && !e.air && range(e, false) >= 0 && dist(u, e) < 2.8);
      if (close.length && !u.stunned && !(u.cooldowns['taunt'] ?? 0)) {
        u.cast('taunt');
        return;
      }
      if (u.hp < u.maxHp * 0.3 && !guard) {
        if (dist(u, rally) > 5 && !heading(u, 'move', rally, 3)) u.move(rally);
        return;
      }
      const toward = danger ?? (retreating ? null : dest);
      let spot: Vec2;
      if (toward) {
        const d = dist(center, toward) || 1;
        const lead = Math.min(danger ? 3.5 : 3, Math.max(0, d - 1));
        const ox = (toward.x - center.x) / d;
        const oy = (toward.y - center.y) / d;
        const side = (i - (shells.length - 1) / 2) * 1.6;
        spot = { x: center.x + ox * lead - oy * side, y: center.y + oy * lead + ox * side };
      } else spot = center;
      const to = walk(spot);
      if (to && dist(u, to) > 1.5 && !heading(u, 'move', to, 1.5)) u.move(to);
    });

    // Volley Sprouts: focus the weakest fighter in range, step back between shots from what shoots
    // shorter. A cloaked enemy in the list is detected, so fair game
    const hitList = ctx.enemies;
    const marching: (typeof shooters)[number][] = [];
    const priority = (e: EnemyView): number => {
      if (!e.isBuilding && !e.worker && range(e, false) >= 0) return 0;
      if (!e.isBuilding && !e.worker) return 1;
      if (e.worker) return 2;
      if (range(e, false) >= 0) return 3;
      return 4;
    };
    for (const u of shooters) {
      if (!isShooter(u.type)) continue;
      const sproutRange = reach(u.type);
      let threat: EnemyView | undefined;
      let gap = 1e9;
      for (const e of fighters) {
        const r = range(e, false);
        const g = dist(u, e) - r;
        if (g < gap) {
          gap = g;
          threat = e;
        }
      }
      let target: EnemyView | undefined;
      let best = 1e9;
      for (const e of hitList) {
        const d = dist(u, e);
        if (d > sproutRange + e.radius) continue;
        const s = priority(e) * 10000 + (e.hp + e.shields) + d * 2;
        if (s < best) {
          best = s;
          target = e;
        }
      }
      const hazard = raiding ? undefined : hazardAt(u);
      if (hazard) {
        const to = stepAway(u, hazard, 3);
        if (to && !heading(u, 'move', to, 1.5)) u.move(to);
        continue;
      }
      const hurt = u.hp < u.maxHp * 0.4 && !guard;
      const chased = threat && gap < 5 && range(threat, false) < sproutRange - 1;
      if (chased && threat && (u.weaponCooldown > 0.2 || !target || hurt)) {
        const to = stepAway(u, threat, 3);
        if (to && !heading(u, 'move', to, 1.5)) u.move(to);
        continue;
      }
      if (hurt) {
        if (dist(u, rally) > 5 && !heading(u, 'move', rally, 3)) u.move(rally);
        continue;
      }
      if (target) {
        if (u.type === 'tumblepea' && threat && gap < 6 && me.upgrades.includes('rapid-volley') && !u.stunned && !(u.cooldowns['volley'] ?? 0)) u.cast('volley');
        else if (u.order.targetId !== target.id) u.attack(target);
        continue;
      }
      if (retreating) {
        if (dist(u, rally) > 6 && !heading(u, 'move', rally, 3)) u.move(rally);
        continue;
      }
      if (dist(u, center) > 12) {
        const to = walk(center);
        if (to && !heading(u, 'amove', to, 5)) u.amove(to);
        continue;
      }
      if (together && dist(u, dest) > 4 && (u.idle || (u.order.kind === 'amove' && ctx.tick % 40 === 0) || (u.order.kind !== 'amove' && u.order.kind !== 'attack'))) marching.push(u);
    }
    // one order for the whole body, so the engine spreads them into a formation
    if (marching.length) ctx.act.amove(marching, dest);
  },
  };
}
