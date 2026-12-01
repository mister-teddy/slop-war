import { describe, expect, it } from 'vitest';
import { area, cone, damage, line, status, wall, zone } from '@slopwars/api';
import { TICK_RATE } from '../src/constants.ts';
import { ABILITY_DEFS, DEFS } from '../src/data/index.ts';
import { measureUnit } from '../src/measure.ts';
import { maxHp } from '../src/stats.ts';
import { TILE, ability, arena, dist, run, spawn } from './helpers.ts';

describe('modes', () => {
  it('a braced Kodiak switches def over its switch time, can\'t move, and outranges', () => {
    const g = arena('bears', 'birds');
    const k = spawn(g, 'bears:kodiak', 0, 20, 20);
    run(g, 2, ability(k, 'brace'));
    expect(k.morphTo).toBe('bears:kodiak@braced');
    run(g, 2.7 * TICK_RATE);
    expect(k.def.id).toBe('bears:kodiak@braced');
    expect(k.def.speed).toBe(0);
    // Mode.art overrides the unit's sprite while braced and restores it when unbraced.
    expect(k.def.sprite).not.toBe(DEFS['bears:kodiak']!.sprite);
    const foe = spawn(g, 'birds:magpie', 1, 31, 20);
    run(g, 3 * TICK_RATE);
    expect(foe.hp).toBeLessThan(80);
    run(g, 3 * TICK_RATE, ability(k, 'unbrace'));
    expect(k.def.id).toBe('bears:kodiak');
    expect(k.def.sprite).toBe(DEFS['bears:kodiak']!.sprite);
  });

  it('a dug-in Sapper is hidden and only fights dug in', () => {
    const g = arena('bears', 'birds');
    const s = spawn(g, 'bears:sapper', 0, 20, 20);
    expect(s.def.weapons).toBeUndefined();
    run(g, 2, ability(s, 'dig-in'));
    run(g, 2.2 * TICK_RATE);
    expect(s.def.id).toBe('bears:sapper@dug-in');
    expect(s.def.cloaked).toBe(true);
    const foe = spawn(g, 'birds:woodpecker', 1, 23, 20);
    run(g, 40);
    expect(foe.hp).toBeLessThan(220);
    // a mode that changes nothing ('surface') is the base form
    run(g, 2 * TICK_RATE, ability(s, 'dig-out'));
    expect(s.def.id).toBe('bears:sapper');
  });
});

describe('effect blocks', () => {
  it('autocast heal: a Honey Medic patches up hurt allies with energy', () => {
    const g = arena('bears', 'birds');
    const m = spawn(g, 'bears:honey-medic', 0, 20, 20);
    const r = spawn(g, 'bears:ranger', 0, 22, 20);
    r.hp = 10;
    const e0 = m.energy;
    run(g, 2 * TICK_RATE);
    expect(r.hp).toBeGreaterThan(10);
    expect(m.energy).toBeLessThan(e0);
  });

  it('area status: Timber Roar slows enemies around the caster', () => {
    const g = arena('bears', 'birds');
    const gz = spawn(g, 'bears:grizzly', 0, 20, 20);
    const near = spawn(g, 'birds:flitterling', 1, 22, 20, false);
    const far = spawn(g, 'birds:flitterling', 1, 30, 20, false);
    run(g, 1); // spatial hashes are rebuilt each tick
    run(g, 2, ability(gz, 'roar'));
    expect(near.mSpeed).toBeCloseTo(0.6);
    expect(far.mSpeed).toBe(1);
    expect(gz.cooldowns['bears:grizzly#roar']).toBeGreaterThan(20 * TICK_RATE);
    run(g, 3.5 * TICK_RATE);
    expect(near.mSpeed).toBe(1);
  });

  it('self buffs need their research', () => {
    const g = arena('bears', 'birds');
    const r = spawn(g, 'bears:ranger', 0, 20, 20);
    run(g, 2, ability(r, 'honey-rush'));
    expect(r.mAtk).toBe(1);
    g.players[0]!.upgrades['bears:honey-rush'] = 1;
    run(g, 2, ability(r, 'honey-rush'));
    expect(r.mAtk).toBeCloseTo(1.4);
    expect(r.mSpeed).toBeCloseTo(1.4);
  });

  it('channel: Lock On ticks damage and breaks past its leash', () => {
    const g = arena('bears', 'birds');
    const t = spawn(g, 'bears:tracker', 0, 20, 20);
    t.def = { ...t.def, weapons: undefined }; // isolate the channel from the cannon
    const foe = spawn(g, 'birds:woodpecker', 1, 24, 20);
    run(g, 3.2 * TICK_RATE, ability(t, 'lock-on', foe.x, foe.y, foe));
    const after3 = foe.hp;
    expect(220 - after3).toBeGreaterThanOrEqual(3 * 14);
    foe.x = 60 * TILE; // beyond the leash
    run(g, 3 * TICK_RATE);
    expect(foe.hp).toBeGreaterThanOrEqual(after3); // (birds regenerate)
    expect(g.channels.length).toBe(0);
  });

  it('delay: the Grand Cannon lands after its charge', () => {
    const g = arena('bears', 'plants');
    const m = spawn(g, 'bears:iron-mama', 0, 20, 20);
    m.def = { ...m.def, weapons: undefined };
    g.players[0]!.upgrades['bears:grand-cannon'] = 1;
    const foe = spawn(g, 'plants:treant', 1, 26, 20);
    run(g, 1 * TICK_RATE, ability(m, 'grand-cannon', foe.x, foe.y, foe));
    expect(foe.hp).toBe(1150);
    run(g, 1 * TICK_RATE);
    expect(foe.hp).toBeLessThan(1150 - 200);
  });

  it('sequence with push: Hammer Ram damages and knocks back', () => {
    const g = arena('fish', 'birds');
    const h = spawn(g, 'fish:hammerhead', 0, 20, 20);
    h.def = { ...h.def, weapons: undefined };
    const foe = spawn(g, 'birds:woodpecker', 1, 21.5, 20);
    const d0 = dist(h, foe);
    run(g, 2, ability(h, 'ram', foe.x, foe.y, foe));
    expect(foe.hp).toBeLessThan(220);
    expect(dist(h, foe) - d0).toBeGreaterThan(2 * TILE);
  });

  it('area pull + status: Undertow drags enemies toward the centre and slows them', () => {
    const g = arena('fish', 'birds');
    const t = spawn(g, 'fish:turtle', 0, 10, 20);
    t.def = { ...t.def, weapons: undefined };
    const foe = spawn(g, 'birds:magpie', 1, 19, 20, false);
    run(g, 2, ability(t, 'undertow', 17 * TILE, 20 * TILE));
    expect(foe.x).toBeLessThan(18 * TILE);
    expect(foe.mSpeed).toBeCloseTo(0.5);
  });

  it('summon: a Brood Whale releases timed minnows that use no supply', () => {
    const g = arena('fish', 'birds');
    const w = spawn(g, 'fish:whale', 0, 20, 20);
    g.updateSupplyAndTech();
    const before = g.players[0]!.supplyUsed;
    run(g, 2, ability(w, 'shoal'));
    const minnows = g.entities.filter((e) => e.def.id === 'fish:minnow' && e.alive);
    expect(minnows.length).toBe(4);
    expect(minnows.every((m) => m.summoned && m.lifeT > 0)).toBe(true);
    g.updateSupplyAndTech();
    expect(g.players[0]!.supplyUsed).toBe(before);
    run(g, 21 * TICK_RATE);
    expect(g.entities.filter((e) => e.def.id === 'fish:minnow' && e.alive).length).toBe(0);
  });

  it('stun: Waterspout stops a unit from moving and attacking', () => {
    const g = arena('fish', 'plants');
    const f = spawn(g, 'fish:flyingfish', 0, 20, 20);
    const foe = spawn(g, 'plants:thornspitter', 1, 24, 20);
    run(g, 2, ability(f, 'spout', foe.x, foe.y, foe));
    expect(foe.stunned).toBe(true);
    run(g, 3.2 * TICK_RATE);
    expect(foe.stunned).toBe(false);
  });

  it('barrier and blind: Nacre Ward shields allies, Ink Cloud blinds enemies', () => {
    const g = arena('fish', 'birds');
    const o = spawn(g, 'fish:octopus', 0, 20, 20);
    const ally = spawn(g, 'fish:crab', 0, 22, 20);
    run(g, 2, ability(o, 'ward', ally.x, ally.y));
    expect(ally.bubble).toBe(50);
    const foe = spawn(g, 'birds:magpie', 1, 26, 20);
    o.energy = 200;
    run(g, 2, ability(o, 'ink', foe.x, foe.y));
    expect(foe.blindT).toBeGreaterThan(0);
  });

  it('blink + area: Stoop drops the hawk on a point and strikes there', () => {
    const g = arena('birds', 'bears');
    const h = spawn(g, 'birds:hawk', 0, 20, 20);
    h.def = { ...h.def, weapons: undefined };
    const foe = spawn(g, 'bears:ranger', 1, 24.5, 20);
    run(g, 2, ability(h, 'stoop', foe.x, foe.y));
    expect(dist(h, foe)).toBeLessThan(1.5 * TILE);
    expect(foe.hp).toBeLessThan(45);
  });

  it('reveal: Alarm Call detects cloaked units in an area', () => {
    const g = arena('birds', 'fish');
    const c = spawn(g, 'birds:crow', 0, 20, 20, false);
    c.def = { ...c.def, detector: undefined }; // only the spell detects here
    const eel = spawn(g, 'fish:eel', 1, 40, 25);
    run(g, 5);
    expect(g.vision.detectedAt(0, eel.x, eel.y)).toBe(false);
    run(g, 4 * TICK_RATE, ability(c, 'alarm', 40 * TILE, 25 * TILE)); // flies into cast range first
    expect(g.vision.detectedAt(0, eel.x, eel.y)).toBe(true);
  });

  it('suicide weapons: a Blastdove dies when it bursts', () => {
    const g = arena('birds', 'bears');
    const b = spawn(g, 'birds:blastdove', 0, 20, 20, false);
    const foe = spawn(g, 'bears:ranger', 1, 21, 20);
    run(g, 3 * TICK_RATE);
    expect(b.alive).toBe(false);
    expect(foe.alive).toBe(false);
  });
});

describe('research and limits', () => {
  it('research stats apply to the unit and its modes', () => {
    const g = arena('bears', 'birds');
    const r = spawn(g, 'bears:ranger', 0, 20, 20);
    const p = g.players[0]!;
    const lab = g.placeBuilding('bears:workshop', 0, 30, 4, true);
    p.minerals = p.gas = 1000;
    g.step([{ p: 0, c: { c: 'research', ids: [lab.id], r: 'bears:long-scopes' } }]);
    run(g, 61 * TICK_RATE);
    expect(p.has('bears:long-scopes')).toBe(true);
    expect(p.bonus['bears:ranger']!.range).toBe(1);
    const gz = g.placeBuilding('bears:armory', 0, 40, 4, true);
    void gz;
    const thick = g.placeBuilding('bears:workshop', 0, 30, 10, true);
    const griz = spawn(g, 'bears:grizzly', 0, 22, 22);
    g.step([{ p: 0, c: { c: 'research', ids: [thick.id], r: 'bears:thick-fur' } }]);
    run(g, 81 * TICK_RATE);
    expect(maxHp(griz, p)).toBe(DEFS['bears:grizzly']!.hp + 20);
    expect(griz.hp).toBe(DEFS['bears:grizzly']!.hp + 20);
    void r;
  });

  it('flagships respect their limit', () => {
    const g = arena('bears', 'birds');
    const p = g.players[0]!;
    p.minerals = p.gas = 5000;
    g.placeBuilding('bears:science-lab', 0, 40, 4, true);
    const air = g.placeBuilding('bears:airfield', 0, 30, 4, true);
    g.updateSupplyAndTech();
    g.step([{ p: 0, c: { c: 'train', ids: [air.id], d: 'bears:iron-mama' } }]);
    g.step([{ p: 0, c: { c: 'train', ids: [air.id], d: 'bears:iron-mama' } }]);
    expect(air.queue.length).toBe(1);
  });
});

describe('weapons, passives, zones, force-field walls, and Layer 2 measure', () => {
  it('cone, bounce, onHit, and fireWhileMoving execute deterministically', () => {
    const g = arena('bears', 'plants');
    const rider = spawn(g, 'bears:tracker', 0, 18, 20, false);
    rider.def = {
      ...rider.def,
      turret: true,
      weapons: [{
        name: 'Chain Lance', dmg: 20, cd: 0.5, range: 6, targets: 'both', fx: 'beam',
        bounce: { n: 2, falloff: 1 / 0.7, range: 4 },
        onHit: { status: { armor: -2 }, dur: 4 },
        fireWhileMoving: true,
      }],
    };
    const f1 = spawn(g, 'plants:ironbark', 1, 21, 20);
    const f2 = spawn(g, 'plants:ironbark', 1, 23, 20.5);
    const x0 = rider.x;
    // Issue a pure move order past the enemies: rider keeps moving AND fires + chains + shreds armor.
    run(g, 1.5 * TICK_RATE, [{ p: 0, c: { c: 'move', ids: [rider.id], x: 28 * TILE, y: 20 * TILE } }]);
    expect(rider.x).toBeGreaterThan(x0 + 2 * TILE);
    expect(f1.hp).toBeLessThan(220);
    expect(f2.hp).toBeLessThan(220);
    expect(f1.mArmor).toBe(-2);

    // Forward cone hits clustered targets in front and spares targets behind.
    const coner = spawn(g, 'bears:grizzly', 0, 20, 30);
    coner.def = {
      ...coner.def,
      weapons: [{ name: 'Flame Cone', dmg: 30, cd: 1, range: 4, targets: 'ground', fx: 'flame', cone: { halfRad: 0.7 } }],
    };
    const frontA = spawn(g, 'plants:thornspitter', 1, 22.5, 29.5);
    const frontB = spawn(g, 'plants:thornspitter', 1, 22.5, 30.5);
    const behind = spawn(g, 'plants:thornspitter', 1, 17, 30);
    coner.target = frontA.id;
    run(g, 15);
    expect(frontA.hp).toBeLessThan(80);
    expect(frontB.hp).toBeLessThan(80);
    expect(behind.hp).toBe(80);
  });

  it('onDeath triggers on kill and continuous aura buffs nearby allies', () => {
    const g = arena('bears', 'birds');
    const martyr = spawn(g, 'bears:ranger', 0, 20, 20);
    martyr.def = { ...martyr.def, onDeath: area(2.5, 'enemies', damage(40)) };
    const enemy = spawn(g, 'birds:magpie', 1, 21, 20);
    enemy.def = { ...enemy.def, weapons: undefined };
    run(g, 1); // rebuild spatial hash before triggering kill directly
    g.kill(martyr, enemy);
    expect(enemy.hp).toBeLessThan(80 - 30);

    const totem = spawn(g, 'bears:grizzly', 0, 30, 20);
    totem.def = { ...totem.def, weapons: undefined, aura: { radius: 4, affects: 'allies', status: { speed: 0.3, armor: 1 } } };
    const ally = spawn(g, 'bears:ranger', 0, 32, 20);
    run(g, 15);
    expect(ally.mSpeed).toBeCloseTo(1.3);
    expect(ally.mArmor).toBe(1);
    ally.x = 50 * TILE;
    run(g, 20);
    expect(ally.mSpeed).toBe(1);
  });

  it('zone pulses over time and wall blocks ground pathing until expiry', () => {
    const g = arena('fish', 'bears');
    const caster = spawn(g, 'fish:octopus', 0, 18, 20);
    caster.energy = 200;
    ABILITY_DEFS['test#storm'] = {
      id: 'test#storm', key: 'storm', name: 'Storm', desc: '', target: 'point', range: 9, cooldown: 5,
      icon: 'storm', effect: zone(2.5, 2.5, 'enemies', damage(12), 0.5), race: 'fish',
    };
    ABILITY_DEFS['test#ff'] = {
      id: 'test#ff', key: 'ff', name: 'Force Field', desc: '', target: 'point', range: 9, cooldown: 5,
      icon: 'ff', effect: wall(2, 2), race: 'fish',
    };
    ABILITY_DEFS['test#beam'] = {
      id: 'test#beam', key: 'beam', name: 'Line Beam', desc: '', target: 'point', range: 9, cooldown: 5,
      icon: 'beam', effect: line(6, 1.2, 'enemies', status({ blind: true }, 3)), race: 'fish',
    };
    ABILITY_DEFS['test#breath'] = {
      id: 'test#breath', key: 'breath', name: 'Breath', desc: '', target: 'point', range: 6, cooldown: 5,
      icon: 'breath', effect: cone(4, 90, 'enemies', damage(20)), race: 'fish',
    };
    caster.def = { ...caster.def, abilities: ['test#storm', 'test#ff', 'test#beam', 'test#breath'] };

    const victim = spawn(g, 'bears:grizzly', 1, 22, 20);
    victim.def = { ...victim.def, weapons: undefined };
    run(g, 2, [{ p: 0, c: { c: 'ability', ids: [caster.id], a: 'test#storm', x: 22 * TILE, y: 20 * TILE } }]);
    const hpAfterPulse1 = victim.hp;
    expect(hpAfterPulse1).toBeLessThan(DEFS['bears:grizzly']!.hp);
    run(g, 1.2 * TICK_RATE);
    expect(victim.hp).toBeLessThan(hpAfterPulse1 - 15);

    // Line & cone effect blocks hit victim along the aim axis.
    run(g, 2, [{ p: 0, c: { c: 'ability', ids: [caster.id], a: 'test#beam', x: 22 * TILE, y: 20 * TILE } }]);
    expect(victim.blindT).toBeGreaterThan(0);
    const hpBeforeCone = victim.hp;
    caster.x = 20 * TILE;
    run(g, 2, [{ p: 0, c: { c: 'ability', ids: [caster.id], a: 'test#breath', x: 22 * TILE, y: 20 * TILE } }]);
    expect(victim.hp).toBeLessThan(hpBeforeCone);

    // Force Field wall pushes ground units out, blocks the centre cells, then unblocks after 2s.
    const stood = spawn(g, 'bears:ranger', 1, 28, 20, false);
    stood.def = { ...stood.def, weapons: undefined };
    run(g, 2, [{ p: 0, c: { c: 'ability', ids: [caster.id], a: 'test#ff', x: 26 * TILE, y: 20 * TILE } }]);
    // Wait until caster walks in range (if needed) or cast immediately (dist is 6 tiles < range 9).
    expect(g.grid.passableAt(26 * TILE, 20 * TILE, 1)).toBe(false);
    // Standing unit pushed outside when wall lands right on top of it:
    caster.cooldowns['test#ff'] = 0;
    run(g, 2, [{ p: 0, c: { c: 'ability', ids: [caster.id], a: 'test#ff', x: stood.x, y: stood.y } }]);
    expect(Math.hypot(stood.x - 28 * TILE, stood.y - 20 * TILE)).toBeGreaterThan(1.5 * TILE);
    run(g, 2.5 * TICK_RATE);
    expect(g.grid.passableAt(26 * TILE, 20 * TILE, 1)).toBe(true);
  });

  it('Layer 2 measureUnit is deterministic and calibrates against reference squads', () => {
    const m1 = measureUnit('fish', 'manta');
    const m2 = measureUnit('fish', 'manta');
    expect(m1).toEqual(m2);
    expect(m1.role).toBe('combat');
    expect(m1.ratio).toBeGreaterThan(0.75);
    expect(m1.ratio).toBeLessThan(1.3);
    expect(measureUnit('bears', 'hardhat').role).toBe('skipped');
  });
});
