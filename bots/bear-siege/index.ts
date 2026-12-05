// Race-typed Bears bot demonstrating compile-time per-unit ability & per-building train autocomplete.
// Narrowing `if (u.type === 'kodiak')` ONLY autocompletes `'brace' | 'unbrace'` on `u.cast(...)`,
// and narrowing `if (b.type === 'bunkhouse')` ONLY autocompletes bunkhouse units on `b.train(...)`.

import { defineBot } from '@slopwar/api';
import type bears from '../../races/bears/index.ts';

export default defineBot<typeof bears>({
  id: 'bear-siege',
  name: 'Bear Siege',
  desc: 'Race-typed Bears bot: Ranger + Honey Rush + Braced Kodiak timing push.',
  race: 'bears',

  onStep(ctx) {
    const workers = ctx.units.filter((u) => u.type === 'hardhat');
    const army = ctx.units.filter((u) => u.type !== 'hardhat');
    const halls = ctx.buildings.filter((b) => b.type === 'grand-lodge' && b.built);
    const home = halls[0] ?? ctx.me.startPos;

    // 1. Keep hardhats harvesting minerals (and 3 on gas once refinery is up)
    const minerals = ctx.resources.filter((r) => r.kind === 'mineral' && r.amount > 0);
    const refinery = ctx.resources.find((r) => r.kind === 'refinery' && r.owner === ctx.me.index);
    let gasWorkers = workers.filter((w) => w.order.kind === 'gather' && refinery && w.order.targetId === refinery.id).length;

    for (const w of workers) {
      if (w.idle) {
        if (refinery && gasWorkers < 3) {
          w.gather(refinery);
          gasWorkers++;
        } else if (minerals.length) {
          const m = ctx.math.nearest(w, minerals);
          if (m) w.gather(m);
        }
      }
    }

    // 2. Train hardhats from grand-lodge (narrowed: only 'hardhat' autocompletes!)
    for (const b of ctx.buildings) {
      if (b.type === 'grand-lodge' && b.built && b.queue.length === 0 && workers.length < 18 && ctx.me.minerals >= 50) {
        b.train('hardhat');
      }
    }

    // 3. Build Larders when supply headroom <= 4
    const buildingLarder =
      ctx.buildings.some((b) => b.type === 'larder' && !b.built) ||
      workers.some((w) => w.order.kind === 'build' && w.order.buildType === 'larder');
    if (!buildingLarder && ctx.me.supplyMax - ctx.me.supplyUsed <= 4 && ctx.me.minerals >= 100 && workers.length) {
      const spot = ctx.map.findPlacement('larder', home, 16);
      if (spot) workers[0]!.build('larder', spot);
    }

    // 4. Tech path: 2 Bunkhouses -> Refinery -> Workshop -> Steamworks + Armory
    const count = (t: string) =>
      ctx.buildings.filter((b) => b.type === t).length +
      workers.filter((w) => w.order.kind === 'build' && w.order.buildType === t).length;

    const tryBuild = (bType: 'bunkhouse' | 'refinery' | 'workshop' | 'steamworks' | 'armory', minM: number, minG = 0) => {
      if (ctx.me.minerals < minM || ctx.me.gas < minG || !workers.length) return false;
      const spot = ctx.map.findPlacement(bType, home, 18);
      if (!spot) return false;
      const w = ctx.math.nearest(spot, workers);
      if (!w) return false;
      w.build(bType, spot);
      return true;
    };

    if (count('bunkhouse') < 2) tryBuild('bunkhouse', 150);
    else if (count('refinery') < 1) tryBuild('refinery', 75);
    else if (count('workshop') < 1) tryBuild('workshop', 150);
    else if (count('armory') < 1) tryBuild('armory', 150, 100);
    else if (count('steamworks') < 1) tryBuild('steamworks', 150, 100);

    // 5. Research Honey Rush & Long Scopes at Workshop; produce Rangers & Kodiaks
    for (const b of ctx.buildings) {
      if (!b.built || b.queue.length > 0) continue;
      if (b.type === 'workshop') {
        if (!ctx.me.upgrades.includes('honey-rush') && ctx.me.minerals >= 100 && ctx.me.gas >= 100) {
          b.research('honey-rush');
        } else if (!ctx.me.upgrades.includes('long-scopes') && ctx.me.minerals >= 100 && ctx.me.gas >= 100) {
          b.research('long-scopes');
        }
      } else if (b.type === 'steamworks' && (ctx.me.tech['armory'] ?? 0) > 0 && ctx.me.minerals >= 150 && ctx.me.gas >= 100) {
        b.train('kodiak');
      } else if (b.type === 'bunkhouse' && ctx.me.minerals >= 60 && ctx.me.supplyUsed + 1 <= ctx.me.supplyMax) {
        b.train('ranger');
      }
    }

    // 6. Unit-narrowed micro: Rangers pop Honey Rush; Kodiaks brace at artillery range!
    for (const u of ctx.units) {
      if (u.type === 'ranger') {
        const threat = ctx.math.nearest(u, ctx.enemies);
        if (
          threat &&
          ctx.math.dist(u, threat) < 7 &&
          ctx.me.upgrades.includes('honey-rush') &&
          u.hp > u.maxHp * 0.55 &&
          !((u.cooldowns['honey-rush'] ?? 0) > 0)
        ) {
          u.cast('honey-rush');
        }
      } else if (u.type === 'kodiak') {
        const threat = ctx.math.nearest(u, ctx.enemies);
        const d = threat ? ctx.math.dist(u, threat) : Infinity;
        if (u.mode !== 'braced' && d <= 11.5 && d >= 4) {
          u.cast('brace');
        } else if (u.mode === 'braced' && (!threat || d > 13.5)) {
          u.cast('unbrace');
        }
      }
    }

    // 7. Attack wave logic
    if (!army.length) return;
    const target = ctx.enemies[0] ?? ctx.map.enemyStarts[0] ?? ctx.map.bases[0];
    if (!target) return;

    const nearHome = ctx.math.nearest(home, ctx.enemies);
    if (nearHome && ctx.math.dist(home, nearHome) < 22) {
      ctx.act.amove(army.filter((u) => u.mode !== 'braced'), nearHome);
      return;
    }
    if (army.length >= 10) ctx.memory.pushing = true;
    else if (army.length <= 3) ctx.memory.pushing = false;

    if (ctx.memory.pushing) {
      const mobileArmy = army.filter((u) => u.mode !== 'braced' && (u.idle || ctx.tick % 40 === 0));
      if (mobileArmy.length) ctx.act.amove(mobileArmy, target);
    }
  },
});
