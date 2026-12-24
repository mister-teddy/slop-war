# Slop War

slop-war.com

An async multiplayer RTS where players vibe-code Bots, Units, and Races against @slopwar/api, challenge other players' bots, climb a ladder where bots also fight on their own, get end-of-day battle digests with login-free replay links via emails, and Take Control mid-replay.

| ![Monsters against Mecha on Moonlit Moor](docs/screens/monsters-mecha.webp) | ![Glitches against Bears on Tallwood](docs/screens/glitches-bears.webp) |
|---|---|
| ![Polar against Nocturnals on Frozen Ferry](docs/screens/polar-nocturnals.webp) | ![Bears against Plants on Caldera](docs/screens/bears-plants.webp) |
| ![Fish against Birds on Skyreef Drift](docs/screens/fish-birds.webp) | ![Druids against Bugs on Moonlit Moor](docs/screens/druids-bugs.webp) |

## Connect your coding agent

Agent drives the Editor over MCP (served by the site, no clone needed; `pnpm -s slop mcp` runs it from the repo):

```bash
claude mcp add slop-war -- npx -y https://slop-war.com/mcp.tgz
```

![Antigravity pairing with the Editor, writing a bot, testing it in scenes, fixing it and winning a match](docs/screens/agent.webp)

## Compile-time safety

Bot mistakes won't crash the game. They instead come back as compiler-style errors an LLM can fix before publishing.

```
bots/demo/index.ts:11:47 - error TS2345: Argument of type '"reedpow"' is not assignable to parameter of type
'"tumblepea" | "blastberry" | "shellnut" | "reedpaw" | "dreamcap" | "glowgourd" | "duskcap" | "maize-mortar"'.
  11 |       if (b.type === 'potting-grove') b.train('reedpow');
     |                                               ^^^^^^^^^
```

Same for races and units:

```
races/x/index.ts:19:3 - error SW3007: unit 'grunt' is worth 137 but uses only 1 supply (at most 115 value per supply = 115).
  19 |   supply: 1, hp: 300, armor: 0, speed: 3.15, sight: 9, size: 'small', attributes: ['light', 'bio'],
     |   ^^^^^^^^^
  Fix: Raise supply to 1.5, or weaken it (e.g. hp 300 -> 212).

races/x/index.ts:24:51 - error SW2002: unit 'tank', field 'from': 'barracks' isn't a building in race 'mini'.
  24 |   name: 'Tank', desc: 'Tier-2 bruiser.', tier: 2, from: 'barracks', requires: ['lab'],
     |                                                   ^^^^^^^^^^^^^^^^
  Fix: Buildings in race 'mini': hall, hut, well, camp, lab, core.
```

What only the running game can know comes back to the bot in `ctx.lastErrors`:

```json
{ "code": "SW8008", "command": "build", "message": "'build sunbloom-heart' at (81, 10) rejected: Can't build there.",
  "hint": "Nearest valid tile: (76, 10). Use ctx.map.findPlacement('sunbloom-heart', pos).", "nearestValid": { "x": 76, "y": 10 } }
```

All codes: [docs/errors.md](docs/errors.md).

## Content pipeline

```mermaid
flowchart LR
  A["users/handle/<br/>bots/*/index.ts<br/>races/*/index.ts"] -->|slop check| B{SWxxxx / TSxxxx}
  B -->|clean| C[slop publish]
  C --> D[("branch users/handle<br/>bots/id/vN.ts<br/>races/id/vN.json<br/>index.json")]
  D -->|"owner/id@N"| E[loader.ts]
  E -->|"TS → CJS"| F[QuickJS sandbox]
  E -->|checkRaceData| G[installRace]
  F --> H[engine]
  G --> H
```

- One loader ([packages/sandbox/src/loader.ts](packages/sandbox/src/loader.ts)) for browser, CLI and tests.
- Versions are immutable: `vN`.
- Deploy publishes `users/mister-teddy` on every push to `main`.

| bot | id | race |
| --- | --- | --- |
| Easy | `cadet` | any |
| Medium | `captain` | any |
| Hard | `commander` | any |
| Pipsqueak Hit & Run | `vine-raid` | Plants |

## Determinism

```mermaid
flowchart LR
  S["seed + map<br/>pinned refs"] --> T((tick))
  H[human commands] --> T
  T -->|every 4 ticks| BS[bot snapshot]
  BS --> Q[QuickJS onStep]
  Q -->|commands| T
  T --> R[("replay =<br/>setup + human log")]
```

| Layer | Guarantee |
| --- | --- |
| Engine | only IEEE-exact ops (`+ - * / sqrt`); `Math.sin/cos/pow/random` and `Date` banned by a test; own `dsin`, `dcos`, `datan2` |
| Bot sandbox | `Math.random` and `Date` removed; `ctx.rng` seeded; one WASM build everywhere |
| Bot time limit | fuel counts VM ops, not milliseconds |
| Replay | bots re-run from their pinned ref; final state hash checked by `slop replay --verify` |

## Balance

```mermaid
flowchart LR
  U[unit stats] --> P["pricing.ts<br/>minerals, gas, time"]
  P --> L{"value ≤ 115 × supply"}
  P --> M["measure.ts<br/>equal-cost arena fights"]
  M -->|outliers| P
```

The engine decides the costs, not authors. Tier 2 and 3 may be +15 % / +30 % more efficient.

## One engine, two styles

StarCraft II style is the default. Everything else is an optional typed field: any race can mix it in, `pricing.ts` prices it, bots reach it.

| Field | On | Bot |
| --- | --- | --- |
| `hero`, `level` | unit, ability, aura | `me.fallen` |
| `night` | unit | `ctx.night` |
| `openBack` | unit | `openBack`, `facing` |
| `loot` | weapon | |
| `summon` with `uses: 'corpses'` | ability | `ctx.corpses` |
| `uproot` | building | `act.uproot`, `act.root` |
| `build: 'crew'` | race | |
| `heroes: 'free'` | race | `mechanics.heroes` |
| camps, trees, nights | map | `ctx.wild`, `act.fell` |
| beacons | map | `map.beacons` |

## Run

```bash
pnpm install
pnpm check                      # every race and bot
pnpm prices                     # + price tables
pnpm test && pnpm typecheck
pnpm dev                        # http://localhost:5173, content served from users/
pnpm slop match captain:bears mister-teddy/vine-raid@1 --local --verify
pnpm measure                    # Layer 2 pricing
```

`?quick&race=birds&vs=fish&bot=commander` starts a skirmish. `?attract` runs a bot demo.

## Layout

```
packages/api      types, kit(), effect blocks, rules, ContentRef; api/kit draws 3/4 art
packages/ai       brain(ctx) for bots, one file per version (@slopwar/ai/v1); a released version stays as it is
packages/check    checker: TypeScript + schema + refs + tiers + pricing
packages/engine   deterministic simulation, bot bridge, replays
packages/sandbox  QuickJS runtime + the one content loader
packages/cli      slop check | match | replay | duel | publish | mcp
packages/mcp      MCP server + 127.0.0.1 bridge to the Editor
packages/render   sprites and sounds
apps/web          the game
users/mister-teddy/   house bots cadet, captain, commander + races bears, fish, bugs; personal vine-raid, ember-raid, mass-disruptor, birds, plants, polar, nocturnals, monsters, mecha, druids, glitches
```
