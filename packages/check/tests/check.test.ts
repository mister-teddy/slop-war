import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cone, damage, linearGradient, mode, status, wall, zone, type RaceDef } from '@slopwars/api';
import { checkRaceFile, priceUnit, type Issue } from '../src/index.ts';
import { Issues } from '../src/issues.ts';
import { checkRace } from '../src/rules.ts';
import { UNIT, validate } from '../src/schema.ts';
import mini from './fixtures/mini/index.ts';

const fixture = (name: string) => resolve(import.meta.dirname, 'fixtures', name, 'index.ts');
const errors = (issues: Issue[]) => issues.filter((i) => i.severity === 'error');

describe('valid race', () => {
  it('has no errors or warnings, and prices every unit', async () => {
    const res = await checkRaceFile(fixture('mini'));
    expect(res.issues.filter((i) => i.severity !== 'info')).toEqual([]);
    expect([...res.report!.prices.keys()].sort()).toEqual(['grunt', 'tank', 'titan', 'worker']);
    const grunt = res.report!.prices.get('grunt')!;
    expect(grunt.value).toBeGreaterThan(30);
    expect(grunt.value).toBeLessThan(90);
  });

  it('tier premium makes higher tiers cheaper for the same strength', async () => {
    const res = await checkRaceFile(fixture('mini'), { typecheck: false });
    const titan = res.report!.prices.get('titan')!;
    const raw = Object.values(titan.parts).reduce((a, b) => a + b, 0);
    expect(titan.value).toBeCloseTo(raw / 1.3, 5);
  });
});

describe('broken race', async () => {
  const res = await checkRaceFile(fixture('broken'), { typecheck: false });
  const errs = errors(res.issues);
  const find = (code: string, text: string) => errs.find((i) => i.code === code && i.message.includes(text));

  // Each case: code, a phrase from the message, the line it must point at, a phrase from the fix.
  const cases: [string, string, number, string][] = [
    ['SW1002', "'hp' in unit 'typo' must be a number", 21, 'without quotes'],
    ['SW1004', "Unknown field 'hitpoints'", 21, "Did you mean 'hp'?"],
    ['SW2002', "'cmap' isn't a building", 25, "Did you mean 'camp'?"],
    ['SW3002', "unit 'sneaky' declares tier: 3", 30, 'set tier: 1'],
    ['SW3004', "Size 'massive' isn't allowed at tier 1", 37, 'tier 3 only'],
    ['SW3007', "unit 'chonk' is worth", 37, 'Weaken it'],
    ['SW3009', "Ability 'zap'", 45, 'cooldown'],
    ['SW2018', "Ability 'drain' costs energy", 46, 'energy: { max'],
    ['SW1005', "'size' in unit 'dancer' is 'tiny'", 52, 'Allowed values'],
    ['SW2007', 'no tech-level-3 building', 56, "techLevel: 3"],
  ];
  for (const [code, text, line, fix] of cases) {
    it(`${code}: ${text}`, () => {
      const i = find(code, text);
      expect(i, `expected ${code} containing "${text}"; got:\n${errs.map((e) => `${e.code} ${e.message}`).join('\n')}`).toBeDefined();
      expect(i!.line).toBe(line);
      expect(i!.fix).toContain(fix);
    });
  }

  it('reports nothing else (no noise from the broken definitions)', () => {
    expect(errs.map((e) => e.code).sort()).toEqual(cases.map((c) => c[0]).sort());
  });

  it('every error has a location and a fix', () => {
    for (const e of errs) {
      expect(e.file, e.message).toBeDefined();
      expect(e.fix, e.message).toBeTruthy();
    }
  });
});

describe('loading failures never throw', () => {
  it('reports a missing file as an error', async () => {
    const res = await checkRaceFile(resolve(import.meta.dirname, 'fixtures/nope/index.ts'), { typecheck: false });
    expect(errors(res.issues)[0]?.code).toBe('SW0001');
  });
});

describe('extended API checks and pricing', () => {
  it('prices weapon geometry, fireWhileMoving, onHit, onDeath, aura, zone, and wall', () => {
    const base = mini.units.tank;
    const basePrice = priceUnit(base, () => 50);
    const rich = {
      ...base,
      weapons: [{
        ...base.weapons![0]!,
        cone: { arc: 60 },
        bounce: { count: 2, range: 3, decay: 0.7 },
        onHit: { status: { armor: -1 }, duration: 4 },
        fireWhileMoving: true,
      }],
      onDeath: cone(2, 90, 'enemies', damage(35)),
      aura: { radius: 4, affects: 'allies' as const, status: { speed: 0.15 } },
      abilities: {
        storm: { name: 'Storm', desc: 'Shock zone.', target: 'point' as const, range: 8, cooldown: 20, effect: zone(2, 4, 'enemies', damage(15)) },
        barrierWall: { name: 'Barrier', desc: 'Force field.', target: 'point' as const, range: 8, cooldown: 15, effect: wall(1.5, 8) },
      },
    };
    const issues = new Issues();
    validate(rich, UNIT, issues, rich, [], "unit 'rich'");
    expect(errors(issues.list)).toEqual([]);
    const richPrice = priceUnit(rich, () => 50);
    expect(richPrice.full).toBeGreaterThan(basePrice.full * 1.6);
    expect(richPrice.parts.onDeath).toBeGreaterThan(0);
    expect(richPrice.parts.aura).toBeGreaterThan(0);
  });

  it('rejects conflicting weapon AoE shapes, tier-1 walls, stun auras, and oversized Mode.art curves', () => {
    const badTank = {
      ...mini.units.grunt,
      supply: 2,
      weapons: [{ name: 'Bad', damage: 5, cooldown: 2, range: 3, targets: 'ground' as const, splash: { radius: 1 }, line: { width: 0.6 } }],
      aura: { radius: 3, affects: 'enemies' as const, status: { stun: true } },
      abilities: {
        ff: { name: 'FF', desc: 'Too early.', target: 'point' as const, range: 6, cooldown: 20, effect: wall(1.2, 6) },
      },
      modes: {
        siege: {
          name: 'Siege',
          switchTime: 1,
          speed: 0,
          art: {
            parts: [{
              shape: 'curve' as const,
              start: [0, 0] as [number, number],
              segments: [{ cp1: [2.2, 0] as [number, number], to: [1, 0] as [number, number] }],
              fill: linearGradient([0, 0], [1, 0], ['team', '#ffffff']),
            }],
          },
        },
      },
    };
    const race: RaceDef = {
      ...mini,
      units: { ...mini.units, grunt: badTank },
    };
    const issues = new Issues();
    checkRace(race, issues);
    const codes = errors(issues.list).map((e) => e.code);
    expect(codes).toContain('SW1009'); // splash + line on same weapon
    expect(codes).toContain('SW3006'); // tier-1 wall & stun aura
    expect(codes).toContain('SW4002'); // Mode.art curve control point > 1.6
    void mode;
    void status;
  });
});
