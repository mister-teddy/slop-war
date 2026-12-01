// Headless AI-vs-AI runner.
//
//   node packages/engine/scripts/run.ts                      all pairings of the built-in races
//   node packages/engine/scripts/run.ts bears fish           one pairing
//   options: --seed=N --ticks=N --ai=easy|normal|hard|brutal --map=id --verbose --no-twice
//
// Every game is run twice with the same seed; the state hashes must match (determinism).
import '../src/races.ts';
import { Game } from '../src/game.ts';
import { loadMap } from '../src/map/maps.ts';
import { ABILITY_DEFS, RACE_IDS, DEFS } from '../src/data/index.ts';
import type { AIDifficulty } from '../src/player.ts';
import { TICK_RATE } from '../src/constants.ts';

const args = process.argv.slice(2);
const opt = (k: string, d: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const flag = (k: string) => args.includes(`--${k}`);
const seed = Number(opt('seed', '7'));
const maxTicks = Number(opt('ticks', String(30 * 60 * TICK_RATE)));
const ai = opt('ai', 'hard') as AIDifficulty;
const mapId = opt('map', 'twin-craters');
const verbose = flag('verbose');
const races = args.filter((a) => !a.startsWith('--'));

interface Result {
  hash: number;
  game: Game;
  ms: number;
  produced: Record<string, number>[];
  casts: Record<string, number>[];
  error?: string;
}

function play(r1: string, r2: string): Result {
  const g = new Game({
    map: loadMap(mapId),
    seed,
    players: [
      { name: r1, race: r1, color: 0, team: 0, ai },
      { name: r2, race: r2, color: 1, team: 1, ai },
    ],
  });
  const produced: Record<string, number>[] = [{}, {}];
  const casts: Record<string, number>[] = [{}, {}];
  const t0 = performance.now();
  let error: string | undefined;
  try {
    while (g.tick < maxTicks && !g.over) {
      g.step([]);
      for (const ev of g.events) {
        if (ev.k === 'trained' && ev.owner >= 0) {
          const k = DEFS[ev.def]!.key;
          produced[ev.owner]![k] = (produced[ev.owner]![k] ?? 0) + 1;
        } else if (ev.k === 'ability' && ev.owner >= 0) {
          const k = ABILITY_DEFS[ev.ab]?.key ?? ev.ab;
          casts[ev.owner]![k] = (casts[ev.owner]![k] ?? 0) + 1;
        }
      }
      if (verbose && g.tick % (TICK_RATE * 120) === 0) {
        for (const p of g.players) {
          const mine = g.entities.filter((e) => e.owner === p.index);
          const blds: Record<string, number> = {};
          const units: Record<string, number> = {};
          for (const e of mine) {
            if (e.isBuilding) blds[e.def.key] = (blds[e.def.key] ?? 0) + 1;
            else if (e.def.kind === 'unit' && !e.def.worker) units[e.def.key] = (units[e.def.key] ?? 0) + 1;
          }
          const a = g.ais.find((x) => x.pi === p.index);
          console.log(`  [${(g.tick / TICK_RATE / 60).toFixed(0)}m] ${p.race.padEnd(6)} sup ${p.supplyUsed}/${p.supplyMax} min ${p.minerals | 0} gas ${p.gas | 0} workers ${mine.filter((e) => e.def.worker).length} ai=${a?.state}/${a?.step}`);
          console.log('       blds', JSON.stringify(blds));
          console.log('       units', JSON.stringify(units));
        }
      }
    }
  } catch (err) {
    error = (err as Error).stack ?? String(err);
  }
  return { hash: g.hash(), game: g, ms: performance.now() - t0, produced, casts, ...(error ? { error } : {}) };
}

const pairs: [string, string][] = [];
if (races.length >= 2) pairs.push([races[0]!, races[1]!]);
else for (const a of RACE_IDS) for (const b of RACE_IDS) pairs.push([a, b]);

let failures = 0;
const rows: string[] = [];
for (const [r1, r2] of pairs) {
  const a = play(r1, r2);
  const b = flag('no-twice') ? a : play(r1, r2);
  const g = a.game;
  const mins = (g.tick / TICK_RATE / 60).toFixed(1);
  const winner = g.over ? (g.winners.length ? g.winners.map((w) => `${g.players[w]!.race}(P${w + 1})`).join(',') : 'none') : 'timeout';
  const det = a.hash === b.hash && a.game.tick === b.game.tick ? 'OK' : 'MISMATCH';
  if (a.error || det !== 'OK') failures++;
  const built = a.produced.map((m) => Object.values(m).reduce((x, y) => x + y, 0));
  const top = a.produced.map((m) => Object.entries(m).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k}x${v}`).join(' '));
  rows.push(`${`${r1} vs ${r2}`.padEnd(15)} winner ${winner.padEnd(12)} ${mins.padStart(5)} min  units ${String(built[0]).padStart(3)}/${String(built[1]).padStart(3)}  determinism ${det}  (${(a.ms / 1000).toFixed(1)}s)`);
  console.log(rows[rows.length - 1]);
  console.log(`    P1 ${top[0]}`);
  console.log(`    P2 ${top[1]}`);
  if (flag('casts')) for (let i = 0; i < 2; i++) console.log(`    P${i + 1} casts ${Object.entries(a.casts[i]!).map(([k, v]) => `${k}x${v}`).join(' ')}`);
  if (a.error) console.log(a.error);
}
console.log('\nSummary');
for (const r of rows) console.log(r);
if (failures) {
  console.log(`${failures} failing pairing(s)`);
  process.exit(1);
}
