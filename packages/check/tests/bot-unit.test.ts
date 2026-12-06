import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { checkBotFile, checkUnitFile, typecheck } from '../src/index.ts';

const root = resolve(import.meta.dirname, '..', '..', '..');
const tmpDirs: string[] = [];

function makeTempFile(name: string, content: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'slop-check-'));
  tmpDirs.push(dir);
  const p = join(dir, name);
  writeFileSync(p, content, 'utf8');
  return p;
}

afterAll(() => {
  for (const d of tmpDirs) rmSync(d, { recursive: true, force: true });
});

describe('bot static & determinism checker (SW6xxx)', () => {
  it('accepts the race-agnostic commander and race-typed vine-raid bots with zero errors', async () => {
    const a = await checkBotFile(join(root, 'users/mister-teddy/bots/commander/index.ts'));
    expect(a.issues.filter((i) => i.severity === 'error')).toEqual([]);
    expect(a.bot?.id).toBe('commander');

    const b = await checkBotFile(join(root, 'users/mister-teddy/bots/vine-raid/index.ts'));
    expect(b.issues.filter((i) => i.severity === 'error')).toEqual([]);
    expect(b.bot?.id).toBe('vine-raid');
    expect(b.bot?.race).toBe('plants');
  });

  it('rejects a too-long desc (SW6009) and an avatar outside the race (SW6010, TS2322)', async () => {
    // inside the repo so '@slopwar/api' and the races resolve like a real bot
    const dir = mkdtempSync(join(root, 'users/mister-teddy/bots', '.tmp-check-'));
    tmpDirs.push(dir);
    const file = join(dir, 'index.ts');
    writeFileSync(
      file,
      `import { defineBot } from '@slopwar/api';
       import type bears from '../../races/bears/index.ts';
       export default defineBot<typeof bears>({
         id: 'wordy', name: 'Wordy', race: 'bears', avatar: 'dragon',
         desc: 'This description is far too long to fit on one Arena card line',
         onStep() {},
       });`,
      'utf8',
    );
    const typed = await checkBotFile(file);
    expect(typed.issues.map((i) => i.code)).toContain('TS2322');
    const res = await checkBotFile(file, { typecheck: false, raceUnits: () => ['ranger', 'kodiak'] });
    const codes = res.issues.map((i) => i.code);
    expect(codes).toContain('SW6009');
    expect(codes).toContain('SW6010');
  });

  it('rejects Math.random and Date as SW6003 non-deterministic APIs', async () => {
    const file = makeTempFile(
      'nondet.ts',
      `import { defineBot } from '${join(root, 'packages/api/src/index.ts')}';
       export default defineBot({
         id: 'bad-rng', name: 'Bad RNG',
         onStep() { const x = Math.random() + Date.now(); void x; },
       });`,
    );
    const res = await checkBotFile(file, { typecheck: false });
    const codes = res.issues.map((i) => i.code);
    expect(codes).toContain('SW6003');
  });

  it('rejects fetch, eval, and disallowed imports as SW6004/SW6005', async () => {
    const file = makeTempFile(
      'host.ts',
      `import { readFileSync } from 'node:fs';
       import { defineBot } from '${join(root, 'packages/api/src/index.ts')}';
       export default defineBot({
         id: 'bad-host', name: 'Bad Host',
         onStep() { void readFileSync; void fetch; void eval; },
       });`,
    );
    const res = await checkBotFile(file, { typecheck: false });
    const codes = res.issues.map((i) => i.code);
    expect(codes).toContain('SW6004');
    expect(codes).toContain('SW6005');
  });

  it('compile-time rejects casting an ability that does not belong to that unit', async () => {
    // Ranger does NOT have Kodiak's 'brace' ability — TypeScript must reject it!
    const file = makeTempFile(
      'wrong-ability.ts',
      `import { defineBot } from '${join(root, 'packages/api/src/index.ts')}';
       import type bears from '${join(root, 'users/mister-teddy/races/bears/index.ts')}';
       export default defineBot<typeof bears>({
         id: 'wrong-cast', name: 'Wrong Cast', race: 'bears',
         onStep(ctx) {
           for (const u of ctx.units) {
             if (u.type === 'ranger') {
               u.cast('brace');
             }
           }
         },
       });`,
    );
    const res = await checkBotFile(file, { typecheck: true });
    expect(res.issues.some((i) => i.code.startsWith('TS'))).toBe(true);
  });
});

describe('standalone custom unit checker', () => {
  it('validates and auto-prices units/frost-kodiak.ts cleanly', async () => {
    const res = await checkUnitFile(join(root, 'units/frost-kodiak.ts'), { typecheckFn: typecheck });
    expect(res.issues.filter((i) => i.severity === 'error')).toEqual([]);
    expect(res.price?.minerals).toBeGreaterThan(50);
    expect(res.composedRace?.id).toBe('bears+frost-kodiak');
  });

  it('flags an overpowered standalone unit exceeding its supply cap (SW3007)', async () => {
    const file = makeTempFile(
      'imba-unit.ts',
      `import { defineUnit } from '${join(root, 'packages/api/src/index.ts')}';
       export default defineUnit({
         id: 'god-cub', baseRace: 'bears',
         unit: {
           name: 'God Cub', desc: 'Too strong for 1 supply', tier: 1, from: 'bunkhouse',
           supply: 1, hp: 400, armor: 2, speed: 4, sight: 10, size: 'small', attributes: ['bio'],
           weapons: [{ name: 'Laser', damage: 45, cooldown: 0.6, range: 7, targets: 'both' }],
           art: { parts: [{ shape: 'circle', x: 0, y: 0, r: 0.8, fill: 'team' }] },
         },
       });`,
    );
    const res = await checkUnitFile(file, { typecheck: false });
    expect(res.issues.some((i) => i.code === 'SW3007')).toBe(true);
  });
});
