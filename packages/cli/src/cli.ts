#!/usr/bin/env node
// Slop War unified CLI:
//   slop check <path...> [--prices] [--json] [--race=<path>] [--no-typecheck]
//   slop match <p1> <p2> [--map=<id>] [--seed=<n>] [--ticks=<n>] [--out=<file>] [--verify]
//   slop replay <file> [--verify]
//   slop duel <race:unit> [<race:unit>] [--budget=<n>] [--count=<n>]

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { HOUSE_OWNER, RESEARCH_COST, catalogRef, formatRef, parseRef, raceKey, userBranch, type Catalog, type RaceDef, type StandaloneUnitDef } from '@slopwar/api';
import {
  checkBotFile,
  checkRaceFile,
  checkUnitFile,
  detectContentKind,
  formatIssue,
  summary,
  typecheck,
  type Issue,
} from '@slopwar/check';
import {
  DEFS,
  RACE_IDS,
  RACES,
  MATCH_MINUTES,
  TICK_RATE,
  computeUnitCounters,
  hashContent,
  parseReplay,
  registerRace,
  registerStandaloneUnit,
  runBotMatch,
  runDuelHeadless,
  castsOf,
  disposeDrivers,
  simulateReplay,
  type BotMatchSeat,
} from '@slopwar/engine';
import { contentEntries, loadBotFile, nodeSource, prepareNodeSeats, readCatalog, registerLocalRace } from '@slopwar/sandbox';

/** users/<handle> folders of this repo. */
const userDirs = (): string[] =>
  existsSync('users') ? readdirSync('users', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => join('users', d.name)) : [];

// The repo's user races (the house ones included), registered through the same checks as a
// downloaded race, so check, duel and --local matches know them.
for (const u of userDirs()) for (const r of contentEntries(u, 'races')) await registerLocalRace(r.entry);

const argv = process.argv.slice(2);
const cmd = argv[0];
const rest = argv.slice(1);

const flag = (k: string) => rest.includes(`--${k}`);
const opt = (k: string, def?: string) => {
  const hit = rest.find((a) => a.startsWith(`--${k}=`));
  return hit ? hit.slice(k.length + 3) : def;
};
const positional = () => rest.filter((a) => !a.startsWith('--'));

function usage(): void {
  console.log(`Slop War CLI
  slop check <path...> [--prices] [--json] [--race=<path>] [--no-typecheck]
      Auto-detect and validate races, standalone units, or bots (TSxxxx + SW0xxx-SW6xxx).

  slop match <seat1> <seat2> [--map=twin-craters] [--seed=7] [--ticks=18000] [--out=match.json] [--verify] [--local]
      Run a deterministic match. Each seat is a bot, optionally with its race after a colon:
        - bot file:       <path/to/bot.ts>[:race]        (e.g. my-bot/index.ts:fish)
        - published bot:  <owner>/<id>[@<version>][:race] (e.g. mister-teddy/commander@1:bugs)
        - house bot:      <id>[:race]                    (e.g. captain:bears)
      Published bots and user races come from GitHub; --local reads them from this repo's users/ folder.

  slop replay <file.json> [--verify] [--local]
      Inspect a saved replay (content hashes, milestones, summary) and optionally re-simulate it with its pinned bots.

  slop duel <race:unit> [<race:unit>] [--budget=1500] [--count=N]
      Run one equal-budget/custom-count duel or compute the full Strong Against / Weak Against counter matrix.

  slop publish <users/handle> <branch-dir>
      Write changed bots (bots/<id>/v<n>.ts, bundled) and races (races/<id>/v<n>.json) plus index.json into a user branch checkout.

  slop daily <ledger-dir> --out=news.json
      Play queued challenges into a ledger branch checkout, then the matches the published bots need for their rating.

  slop digest <news.json>
      Email each verified player their matches (env API_URL, WORKER_SECRET, RESEND_API_KEY).

  slop mcp
      MCP server (stdio) for coding agents: pairs with the Editor in your browser over 127.0.0.1.
      claude mcp add slop-war -- pnpm -s slop mcp
`);
}

async function cmdCheck(): Promise<number> {
  let targets = positional();
  if (!targets.length) {
    // every user's races and bots in users/
    targets = userDirs().flatMap((u) => [...contentEntries(u, 'races'), ...contentEntries(u, 'bots')].map((e) => e.entry));
  }
  const entries = targets.map((t) => (existsSync(t) && statSync(t).isDirectory() ? join(t, 'index.ts') : t));
  const doTc = !flag('no-typecheck');
  const asJson = flag('json');
  const showPrices = flag('prices');
  const baseRacePath = opt('race');

  const all: Issue[] = [];
  const jsonOut: unknown[] = [];

  for (const entry of entries) {
    if (!existsSync(entry)) {
      all.push({ code: 'SW0005', severity: 'error', message: `No entry file at '${entry}'.`, fix: `Check the path and try again.` });
      continue;
    }
    const kind = detectContentKind(readFileSync(entry, 'utf8'));
    if (kind === 'bot') {
      const res = await checkBotFile(entry, {
        typecheck: doTc,
        knownRaces: RACE_IDS,
        raceUnits: (r) => (RACES[r] ? Object.keys(RACES[r]!.data.units) : undefined),
      });
      const shown = res.issues.filter((i) => i.severity !== 'info');
      all.push(...shown);
      if (asJson) {
        jsonOut.push({ kind: 'bot', entry, bot: res.bot ? { id: res.bot.id, name: res.bot.name, race: res.bot.race } : null, issues: res.issues });
      } else {
        for (const i of shown) console.log(formatIssue(i) + '\n');
        if (!shown.some((i) => i.severity === 'error') && res.bot) {
          console.log(`Bot '${res.bot.name}' (${res.bot.id}, race: ${res.bot.race ?? 'any'}, ${((res.sourceBytes ?? 0) / 1024).toFixed(1)} KB) OK`);
        }
      }
    } else if (kind === 'unit') {
      const res = await checkUnitFile(entry, { typecheck: doTc, baseRacePath, typecheckFn: typecheck });
      const shown = res.issues.filter((i) => i.severity !== 'info');
      all.push(...shown);
      if (asJson) {
        jsonOut.push({ kind: 'unit', entry, price: res.price ?? null, issues: res.issues.map(({ owner: _o, path: _p, ...r }) => r) });
      } else {
        for (const i of shown) console.log(formatIssue(i) + '\n');
        if (res.standalone && res.price) {
          const p = res.price;
          console.log(`Unit '${res.standalone.id}' (base: ${res.standalone.baseRace}${res.standalone.replaces ? `, replaces ${res.standalone.replaces}` : ''}): ${p.minerals}m / ${p.gas}g, ${p.time}s, value ${Math.round(p.value)}`);
        }
      }
    } else {
      const res = await checkRaceFile(entry, { typecheck: doTc });
      const shown = res.issues.filter((i) => i.severity !== 'info');
      all.push(...shown);
      if (asJson) {
        jsonOut.push({
          kind: 'race',
          entry,
          issues: res.issues.map(({ owner: _o, path: _p, ...r }) => r),
          prices: res.report ? Object.fromEntries([...res.report.prices].map(([id, p]) => [id, { minerals: p.minerals, gas: p.gas, time: p.time }])) : {},
        });
      } else {
        for (const i of shown) console.log(formatIssue(i) + '\n');
        if (showPrices && res.race && res.report) {
          const r = res.race;
          console.log(`\n${r.name} (${r.id}): computed prices`);
          console.log('  unit'.padEnd(20) + 'tier  supply   min   gas  time   value');
          const rows = Object.entries(r.units).sort(
            (a, b) => a[1].tier - b[1].tier || res.report!.prices.get(a[0])!.value - res.report!.prices.get(b[0])!.value,
          );
          for (const [id, u] of rows) {
            const p = res.report.prices.get(id)!;
            console.log(
              `  ${id.padEnd(18)}${String(u.tier).padStart(4)}${String(u.supply).padStart(8)}${String(p.minerals).padStart(6)}${String(p.gas).padStart(6)}${String(p.time).padStart(6)}${String(Math.round(p.value)).padStart(8)}`,
            );
          }
          for (const [id, rs] of Object.entries(r.research)) {
            const c = RESEARCH_COST[rs.tier];
            console.log(`  ${(id + ' (research)').padEnd(22)}${String(rs.tier).padStart(4)}${''.padStart(8)}${String(c.minerals).padStart(6)}${String(c.gas).padStart(6)}${String(c.time).padStart(6)}`);
          }
          console.log('');
        }
      }
    }
  }

  if (asJson) console.log(JSON.stringify(jsonOut, null, 2));
  else console.log(summary(all));
  return all.some((i) => i.severity === 'error') ? 1 : 0;
}

const contentSource = () => nodeSource(flag('local'));

/** What everyone has published, by owner. */
async function allCatalogs(): Promise<Map<string, Catalog>> {
  const branches = execFileSync('git', ['ls-remote', '--heads', 'origin', userBranch('*')], { encoding: 'utf8' });
  const found = new Map<string, Catalog>();
  for (const [, owner] of branches.matchAll(/refs\/heads\/users\/(\S+)/g)) {
    try {
      found.set(owner!, await readCatalog(contentSource(), owner!));
    } catch (e) {
      console.error(`@${owner} sits out: ${(e as Error).message}`);
    }
  }
  return found;
}

async function latestRef(owner: string, kind: 'bots' | 'races', id: string): Promise<string> {
  const cat = await readCatalog(contentSource(), owner);
  const e = cat[kind].find((x) => x.id === id);
  if (!e) throw new Error(`${owner} has no published ${kind === 'bots' ? 'bot' : 'race'} '${id}'.`);
  return catalogRef(owner, e);
}

/** The race of a seat: a registered race id, or a user race `owner/id[@v]` loaded by prepareSeats. */
async function seatRace(spec: string | undefined, fallback: string | undefined): Promise<{ race: string; raceRef?: string }> {
  const s = spec ?? fallback ?? RACE_IDS[0]!;
  if (s.includes('/')) {
    const raceRef = parseRef(s) ? s : await latestRef(s.split('/')[0]!, 'races', s.split('/')[1]!);
    return { race: raceKey(parseRef(raceRef)!), raceRef };
  }
  if (!flag('local')) return seatRace(await latestRef(HOUSE_OWNER, 'races', s), undefined);
  if (!RACES[s]) throw new Error(`Unknown race '${s}'. Races: ${RACE_IDS.join(', ')}`);
  return { race: s };
}

/**
 * A seat is a bot and optionally its race after a colon:
 *   ./my-bot/index.ts[:race]     a bot on disk
 *   owner/id[@version][:race]    a published bot (latest version when none is given)
 *   id[:race]                    a house bot (cadet, captain, commander)
 */
async function resolveSeatSpec(spec: string, idx: number): Promise<BotMatchSeat> {
  const colon = spec.lastIndexOf(':');
  const head = colon > 0 && !existsSync(spec) ? spec.slice(0, colon) : spec;
  const raceSpec = colon > 0 && !existsSync(spec) ? spec.slice(colon + 1) : undefined;
  const file = existsSync(head) && statSync(head).isDirectory() ? join(head, 'index.ts') : head;
  const base = { color: idx === 0 ? 1 : 0, team: idx };

  if (existsSync(file)) {
    const { driver, ref, meta } = await loadBotFile(file);
    const r = await seatRace(raceSpec, meta.race);
    await prepareNodeSeats(contentSource(), [{ raceRef: r.raceRef }]);
    return { ...base, name: meta.name, ...r, raceHash: hashContent(JSON.stringify(RACES[r.race]!.data)), bot: formatRef(ref), driver };
  }

  const full = head.includes('/') ? head : `${HOUSE_OWNER}/${head}`;
  const bot = parseRef(full) ? full : await latestRef(full.split('/')[0]!, 'bots', full.split('/')[1]!);
  const ref = parseRef(bot)!;
  const { bots, races } = await readCatalog(contentSource(), ref.owner);
  const entry = bots.find((b) => b.id === ref.id);
  const only = entry?.race && raceKey({ owner: races.some((r) => r.id === entry.race) ? ref.owner : HOUSE_OWNER, id: entry.race });
  const r = await seatRace(raceSpec, only);
  if (only && only !== r.race) throw new Error(`Bot '${bot}' only plays ${only}.`);
  const drivers = await prepareNodeSeats(contentSource(), [{ raceRef: r.raceRef, bot }]);
  return { ...base, name: entry?.name ?? ref.id, ...r, raceHash: hashContent(JSON.stringify(RACES[r.race]!.data)), bot, driver: drivers[0]! };
}

async function cmdMatch(): Promise<number> {
  const args = positional();
  if (args.length < 2) {
    console.error('Usage: slop match <seat1> <seat2> [--map=twin-craters] [--seed=7] [--ticks=18000] [--out=file.json] [--verify]');
    return 1;
  }
  const mapId = opt('map', 'twin-craters')!;
  const seed = Number(opt('seed', '7'));
  const maxTicks = Number(opt('ticks', String(MATCH_MINUTES * 60 * TICK_RATE)));
  const outFile = opt('out');
  const verify = flag('verify');

  // Optionally register custom unit or race passed via --load=<path>
  const extraLoad = opt('load');
  if (extraLoad && existsSync(extraLoad)) {
    const mod = (await import(pathToFileURL(resolve(extraLoad)).href)) as { default?: RaceDef | StandaloneUnitDef };
    if (mod.default && 'baseRace' in mod.default) registerStandaloneUnit(mod.default);
    else if (mod.default && 'units' in mod.default) registerRace(mod.default);
  }

  const seats1 = [await resolveSeatSpec(args[0]!, 0), await resolveSeatSpec(args[1]!, 1)];
  const r1 = runBotMatch({ mapId, seed, seats: seats1, maxTicks });

  const mins = (r1.ticks / TICK_RATE / 60).toFixed(1);
  const winStr = r1.winners.length ? r1.winners.map((w) => `${r1.seats[w]!.name} (P${w + 1})`).join(', ') : 'draw/timeout';
  console.log(`Match on ${mapId} (seed ${seed}, ${mins} min): winner = ${winStr}`);
  console.log(`  stateHash = 0x${(r1.stateHash >>> 0).toString(16).padStart(8, '0')}`);
  for (const s of r1.seats) {
    console.log(
      `  P${s.seat + 1} ${s.name} [${s.race}]${s.botId ? ` bot=${s.botId}#${s.botHash?.slice(0, 8)}` : ''} faults:${s.faults ?? 0} rejected:${s.rejectedCommands ?? 0}${s.forfeited ? ' FORFEITED' : ''}`,
    );
  }
  for (let i = 0; i < r1.faultsBySeat.length; i++) {
    for (const f of r1.faultsBySeat[i]!.slice(0, 5)) {
      console.log(`  [P${i + 1} ${f.code} @t=${f.tick}] ${f.message}`);
    }
  }
  for (let i = 0; i < r1.errorsBySeat.length; i++) {
    for (const e of r1.errorsBySeat[i]!.slice(0, 5)) {
      console.log(`  [P${i + 1} ${e.code} @t=${e.tick}] ${e.message}${e.hint ? ` (${e.hint})` : ''}`);
    }
  }

  if (verify) {
    const seats2 = [await resolveSeatSpec(args[0]!, 0), await resolveSeatSpec(args[1]!, 1)];
    const r2 = runBotMatch({ mapId, seed, seats: seats2, maxTicks });
    const match = r1.stateHash === r2.stateHash && r1.ticks === r2.ticks;
    console.log(`  determinism verify: ${match ? 'OK (identical hash)' : 'MISMATCH!'}`);
    if (!match) return 1;
  }

  if (outFile) {
    writeFileSync(outFile, JSON.stringify(r1.replay, null, 2));
    console.log(`Saved replay to ${outFile}`);
  }
  return 0;
}

async function cmdReplay(): Promise<number> {
  const [file] = positional();
  if (!file || !existsSync(file)) {
    console.error('Usage: slop replay <replay.json> [--verify]');
    return 1;
  }
  const rep = parseReplay(readFileSync(file, 'utf8'));
  console.log(`Replay: map=${rep.map} seed=${rep.seed} ticks=${rep.ticks} (${(rep.ticks / TICK_RATE / 60).toFixed(1)} min) commands=${rep.log.length}`);
  if (rep.meta?.engineVersion) console.log(`  engineVersion: ${rep.meta.engineVersion}`);
  if (rep.meta?.summary) console.log(`  summary: ${rep.meta.summary}`);
  for (const s of rep.meta?.seats ?? []) {
    console.log(`  P${s.seat + 1} ${s.name} [${s.race}]${s.botId ? ` bot=${s.botId}#${s.botHash?.slice(0, 8)}` : ''} faults=${s.faults ?? 0} rejected=${s.rejectedCommands ?? 0}`);
  }
  for (const m of rep.milestones ?? []) {
    const mm = Math.floor(m.time / 60);
    const ss = String(m.time % 60).padStart(2, '0');
    console.log(`  [${mm}:${ss}] ${m.text}`);
  }
  if (flag('verify')) {
    const bots = await Promise.all(castsOf(rep).map((seats) => prepareNodeSeats(contentSource(), seats)));
    const g = simulateReplay(rep, bots);
    disposeDrivers(bots);
    const h = g.hash();
    const ok = rep.meta?.stateHash === undefined || rep.meta.stateHash === h;
    console.log(`  re-simulated hash: 0x${(h >>> 0).toString(16).padStart(8, '0')} (${ok ? 'OK' : 'MISMATCH'})`);
    return ok ? 0 : 1;
  }
  return 0;
}

async function cmdDuel(): Promise<number> {
  const args = positional();
  if (!args.length) {
    console.error('Usage: slop duel <race:unit | path/to/unit.ts> [<race:unit>] [--budget=1500] [--count=N]');
    return 1;
  }
  const budget = Number(opt('budget', '1500'));
  const count = opt('count') ? Number(opt('count')) : undefined;

  let refA: { race: string; unit: string };
  if (existsSync(args[0]!) && args[0]!.endsWith('.ts')) {
    const mod = (await import(pathToFileURL(resolve(args[0]!)).href)) as { default?: StandaloneUnitDef };
    if (!mod.default || !('baseRace' in mod.default)) {
      console.error(`'${args[0]}' is not a standalone unit file (defineUnit).`);
      return 1;
    }
    const r = registerStandaloneUnit(mod.default);
    refA = { race: r.id, unit: mod.default.id };
  } else {
    const [race, unit] = args[0]!.split(':');
    if (!race || !unit || !DEFS[`${race}:${unit}`]) {
      console.error(`Unknown unit '${args[0]}'. Use <race>:<unit>, e.g. bears:crawler`);
      return 1;
    }
    refA = { race, unit };
  }

  if (args[1]) {
    const [raceB, unitB] = args[1]!.split(':');
    if (!raceB || !unitB || !DEFS[`${raceB}:${unitB}`]) {
      console.error(`Unknown unit '${args[1]}'. Use <race>:<unit>, e.g. fish:crab`);
      return 1;
    }
    const res = runDuelHeadless({
      a: refA,
      b: { race: raceB, unit: unitB },
      budget,
      ...(count ? { countA: count, countB: count } : {}),
    });
    const dA = DEFS[res.defA]!;
    const dB = DEFS[res.defB]!;
    console.log(`${res.countA} ${dA.name} vs ${res.countB} ${dB.name} (${(res.ticks / TICK_RATE).toFixed(1)}s):`);
    console.log(`  Remaining: ${res.remainingA}/${res.countA} (${Math.round(res.hpFracA * 100)}% HP) vs ${res.remainingB}/${res.countB} (${Math.round(res.hpFracB * 100)}% HP)`);
    console.log(`  Winner: ${res.winner === 0 ? dA.name : res.winner === 1 ? dB.name : 'Draw'} (score ${res.score >= 0 ? '+' : ''}${res.score.toFixed(2)})`);
    return 0;
  }

  const mat = computeUnitCounters(refA.race, refA.unit, { budget });
  console.log(`\nCounter Matrix for ${DEFS[mat.defId]!.name} (${mat.defId}), equal budget ${budget}:`);
  console.log('  STRONG AGAINST:');
  for (const r of mat.strongAgainst) {
    console.log(`    + ${DEFS[r.defB]!.name.padEnd(18)} (${r.defB.padEnd(18)}) ${r.countA}v${r.countB} -> ${r.remainingA} left (score +${r.score.toFixed(2)})`);
  }
  console.log('  WEAK AGAINST:');
  for (const r of mat.weakAgainst) {
    console.log(`    - ${DEFS[r.defB]!.name.padEnd(18)} (${r.defB.padEnd(18)}) ${r.countA}v${r.countB} -> ${r.remainingB} opp left (score ${r.score.toFixed(2)})`);
  }
  return 0;
}

switch (cmd) {
  case 'check':
    process.exit(await cmdCheck());
  case 'match':
    process.exit(await cmdMatch());
  case 'replay':
    process.exit(await cmdReplay());
  case 'duel':
    process.exit(await cmdDuel());
  case 'publish': {
    const [userDir, branchDir] = positional();
    if (!userDir || !branchDir) {
      usage();
      process.exit(1);
    }
    const { publish } = await import('./publish.ts');
    for (const r of await publish(userDir, branchDir)) console.log(`${r.changed ? 'published' : 'unchanged'} ${r.kind}/${r.id} v${r.version}`);
    process.exit(0);
  }
  case 'daily': {
    const [ledger] = positional();
    const out = opt('out');
    if (!ledger || !out) {
      usage();
      process.exit(1);
    }
    const { playMatches } = await import('./daily.ts');
    const repo = process.env.GITHUB_REPOSITORY ?? 'mister-teddy/slop-war';
    const news = await playMatches(ledger, `https://raw.githubusercontent.com/${repo}/ledger`, await allCatalogs(), (seats) => prepareNodeSeats(contentSource(), seats));
    writeFileSync(out, JSON.stringify(news));
    process.exit(0);
  }
  case 'digest': {
    const [file] = positional();
    const env = process.env;
    if (!file || !env.API_URL || !env.WORKER_SECRET || !env.RESEND_API_KEY) {
      usage();
      process.exit(1);
    }
    const { sendDigests } = await import('./daily.ts');
    await sendDigests(JSON.parse(readFileSync(file, 'utf8')), {
      api: env.API_URL.replace(/\/$/, ''),
      secret: env.WORKER_SECRET,
      resendKey: env.RESEND_API_KEY,
      from: env.EMAIL_FROM || 'Slop War <noreply@slop-war.com>',
      site: (env.FRONTEND_URL || 'https://slop-war.com').replace(/\/$/, ''),
    });
    process.exit(0);
  }
  case 'mcp': {
    const { runMcp } = await import('@slopwar/mcp');
    await runMcp();
    process.exit(0);
  }
  default:
    usage();
    process.exit(cmd ? 1 : 0);
}
