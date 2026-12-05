# Slop War

A real-time strategy game where players vibe code their own **bots, units and races** against a
strongly typed API. Mistakes never crash anything: they come back as precise, fixable errors in
the TypeScript compiler's format, so an LLM can iterate on them.

> Status: the content API, the checker and a playable engine exist. The engine is a port of
> Bear War's deterministic lockstep simulation; any race in `races/` is playable against the built-in bots in `bots/`.

## How balance works without reviewing every unit

1. **Point-buy pricing (instant).** Authors never write costs. Every unit's minerals, gas and
   build time are computed from its stats, weapons, abilities and tier
   (`packages/check/src/pricing.ts`). A unit must also fit its supply: value <= 115 x supply.
2. **Measured pricing (`pnpm measure`).** Headless arena battles against equal-cost reference
   armies (`packages/engine/src/measure.ts`) measure each unit's fair price across ground and air
   matchups and flag outliers against Layer 1.

Tiers are tech gates with engine-fixed costs: tier-2 and tier-3 units may be more efficient
(+15 % / +30 %) because they arrive later.

## Quick start

```bash
pnpm install
pnpm check            # check every race in races/
pnpm prices           # same, plus each race's computed price table
pnpm measure          # headless Layer 2 arena pricing benchmark across all races
pnpm test             # checker + engine tests
pnpm typecheck        # root, engine and web projects
pnpm dev              # play in the browser (Vite dev server, http://localhost:5173)
pnpm build            # static build of the web client (apps/web/dist, relative base)
pnpm sim              # headless bot-vs-bot: every pairing of the built-in races, run twice for determinism
pnpm sim bears birds --bot=commander --map=frostline --verbose --casts
```

Developer shortcut: `http://localhost:5173/?quick&race=birds&vs=fish&bot=commander` jumps straight into a
skirmish, and `?attract` runs a bot-vs-bot demo.

## Editor and MCP

The Editor (start screen, or ✎ in the Field Manual) tunes any unit with sliders, a table or code,
checked and priced live by the same rules as `pnpm check`. A coding agent can drive it:

```bash
claude mcp add slop-war -- pnpm -s slop mcp   # run inside this repo
```

Click **Connect agent** in the Editor and tell the agent the 4-character pair code. The MCP server
runs on your machine and talks to the Editor tab over `127.0.0.1:47717` (the browser may ask to
allow local network access); it never calls the Slop War backend. Every agent edit animates in the
Editor and lands in an activity rail you can pause and undo.

Writing content: see [AGENTS.md](AGENTS.md). Error codes: [docs/errors.md](docs/errors.md).

## Layout

```
packages/api     the contract: types, kit() helpers, effect blocks, engine rules
packages/check   slop check: TypeScript + schema + references + tiers + pricing -> SWxxxx errors
packages/engine  deterministic simulation (from Bear War): race adapter, effect executor, bot runtime,
                 maps, replays; scripts/run.ts is the headless runner
packages/render  draws Sprite data on a canvas and synthesizes Sound data
packages/mcp     MCP server (stdio) + 127.0.0.1 bridge that lets an agent drive the browser Editor
apps/web         the browser client (from Bear War): skirmish vs bots, replays, PWA
bots/            built-in bots by @mister-teddy on the public Bot API (commander plays any race)
races/           bears (industrial/siege), fish (shielded/field), bugs (swarming/eggs), birds (all-flying + Ostrich), plants (turret-garden/defensive)
docs/            error catalog
```

## How the engine uses a race

`registerRace(race)` (`packages/engine/src/data`) turns a `RaceDef` into engine definitions:
unit costs from the checker's `priceRace`, building costs from `BUILDING_COST` / `TECH_COST` /
`priceDefense`, research from `RESEARCH_COST`; modes become alternate unit forms; `upgradeOf`
buildings keep what they upgrade. Nothing in the engine names a race: `mechanics` decide how
workers build, how units are produced, where buildings go and how things heal. Abilities run
through one executor of effect blocks (`systems/abilities.ts`). Every computer player is a bot on
the public Bot API: `bots/commander` derives its build, tech path, army composition and spell use
from `ctx.data`, and built-in bots run inside the simulation through the same runtime as sandboxed ones
(`bot-runtime.ts`).
The simulation must stay deterministic: no `Math.random`, trig or clock in `packages/engine/src`
(a test enforces it).
