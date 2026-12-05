// Starter race-agnostic macro bot: uses `ctx.data` so it plays ANY built-in or custom race.
// Safe to copy as a template for vibe-coded bots.

import { defineBot } from '@slopwar/api';

export default defineBot({
  id: 'starter-macro',
  name: 'Starter Macro',
  desc: 'Race-agnostic macro bot: builds workers, supply, production, and launches timed attack waves.',

  onStep(ctx) {
    const race = ctx.data.race();
    if (!race) return;

    const workers = ctx.units.filter((u) => u.worker);
    const army = ctx.units.filter((u) => !u.worker);
    const halls = ctx.buildings.filter((b) => b.role === 'townhall' && b.built);
    const home = halls[0] ?? ctx.me.startPos;

    // 1. Send idle workers to nearest mineral patch
    const minerals = ctx.resources.filter((r) => r.kind === 'mineral' && r.amount > 0);
    for (const w of workers) {
      if (w.idle && minerals.length) {
        const m = ctx.math.nearest(w, minerals);
        if (m) w.gather(m);
      }
    }

    // 2. Train workers up to 16 per townhall
    const workerData = ctx.data.unit(race.worker);
    if (workerData && workers.length < Math.max(14, halls.length * 16) && ctx.me.minerals >= workerData.minerals) {
      for (const h of halls) {
        if (h.queue.length === 0) {
          h.train(race.worker);
          break;
        }
      }
    }

    // 3. Build supply whenever headroom <= 3
    const supplyKey = race.supplyBuilding;
    const supplyData = supplyKey ? ctx.data.building(supplyKey) : undefined;
    const buildingSupply =
      ctx.buildings.some((b) => b.type === supplyKey && !b.built) ||
      workers.some((w) => w.order.kind === 'build' && w.order.buildType === supplyKey);

    if (
      supplyKey &&
      supplyData &&
      !buildingSupply &&
      ctx.me.supplyMax < 200 &&
      ctx.me.supplyMax - ctx.me.supplyUsed <= 3 &&
      ctx.me.minerals >= supplyData.minerals &&
      workers.length > 0
    ) {
      const spot = ctx.map.findPlacement(supplyKey, home, 16);
      if (spot) {
        const builder = ctx.math.nearest(spot, workers);
        if (builder) builder.build(supplyKey, spot);
      }
    }

    // 4. Build up to 2 tier-1 production structures (or unlock buildings for eggs races)
    const prodDefs = ctx.data
      .allBuildings()
      .filter((b) => (b.role === 'production' || b.trains.length > 0) && !b.townhall && b.requires.every((r) => (ctx.me.tech[r] ?? 0) > 0));
    const firstProd = prodDefs[0];
    if (firstProd) {
      const existing = ctx.buildings.filter((b) => b.type === firstProd.type);
      const buildingProd = workers.some((w) => w.order.kind === 'build' && w.order.buildType === firstProd.type);
      if (existing.length < 2 && !buildingProd && ctx.me.minerals >= firstProd.minerals && ctx.me.gas >= firstProd.gas && workers.length > 0) {
        const spot = ctx.map.findPlacement(firstProd.type, home, 18);
        if (spot) {
          const builder = ctx.math.nearest(spot, workers);
          if (builder) builder.build(firstProd.type, spot);
        }
      }

      // 5. Train cheapest combat unit from idle production buildings
      const combatUnits = ctx.data
        .allUnits()
        .filter((u) => !u.worker && u.weapons.length > 0 && u.requires.every((r) => (ctx.me.tech[r] ?? 0) > 0))
        .sort((a, b) => a.minerals + a.gas - (b.minerals + b.gas));
      const pickUnit = combatUnits[0];
      if (pickUnit && ctx.me.minerals >= pickUnit.minerals && ctx.me.gas >= pickUnit.gas && ctx.me.supplyUsed + pickUnit.supply <= ctx.me.supplyMax) {
        if (race.mechanics.production === 'eggs') {
          for (const h of halls) {
            if (h.eggs > 0) {
              h.train(pickUnit.type);
              break;
            }
          }
        } else {
          for (const b of ctx.buildings) {
            if (b.built && b.powered && b.queue.length < 2 && firstProd.trains.includes(pickUnit.type) && b.type === firstProd.type) {
              b.train(pickUnit.type);
              break;
            }
          }
        }
      }
    }

    // 6. Defend base if enemies are spotted nearby, otherwise launch wave at 8+ army units
    if (army.length === 0) return;
    const nearEnemy = ctx.math.nearest(home, ctx.enemies);
    if (nearEnemy && ctx.math.dist(home, nearEnemy) < 22) {
      ctx.act.amove(army, nearEnemy);
      return;
    }

    const attacking = Boolean(ctx.memory.attacking);
    if (!attacking && army.length >= 8) {
      ctx.memory.attacking = true;
    } else if (attacking && army.length <= 2) {
      ctx.memory.attacking = false;
    }

    if (ctx.memory.attacking) {
      const target = ctx.enemies[0] ?? ctx.map.enemyStarts[0] ?? ctx.map.bases[0];
      if (target) {
        const idleArmy = army.filter((u) => u.idle || ctx.tick % 40 === 0);
        if (idleArmy.length) ctx.act.amove(idleArmy, target);
      }
    }
  },
});
