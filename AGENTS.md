# Writing Slop Wars content (guide for LLMs and humans)

You write races, units and buildings as TypeScript data against `@slopwars/api`, then run the
checker until it's clean. You never write costs: the checker computes them from strength.

## Starting a new race

Create `races/<id>/package.json` (copy `races/bears/package.json`, change the name), run
`pnpm install` once, then import from `@slopwars/api`.

## The loop

```bash
node packages/check/src/cli.ts races/<race> --prices
```

Fix every error and warning it prints, re-run, repeat. Each problem looks like this:

```
races/x/units/chonk.ts:14:5 - error SW3007: unit 'chonk' is worth 412 but uses only 2 supply (...)
  14 |     supply: 2,
     |     ^^^^^^^^^
  Fix: Raise supply to 4, or weaken it (e.g. hp 900 -> 520).
```

Apply the `Fix:` line literally unless you have a better design reason. Codes are listed in
[docs/errors.md](docs/errors.md).

## Rules that matter most

1. **Declare ids once, then use `kit`.** `const b = kit<Units, Buildings, Research>()`, and define
   everything with `b.unit`, `b.building`, `b.research`, `b.race`. References (`from`,
   `requires`, `b.summon(...)`) are then type-checked, and errors point at exact lines.
2. **No costs.** Don't write `cost`, `minerals`, `gas: 100` or `time`. Price comes from hp, armor,
   shields, weapons (damage, cooldown, range, splash), speed, abilities and tier. `gas` is only
   the share: `'none' | 'low' | 'normal' | 'high'`.
3. **Strength must fit supply:** price value <= 115 x supply. A strong unit needs more supply,
   and tiers cap supply (tier 1: 0.5-2, tier 2: 1-4, tier 3: 2-8).
4. **Tier = tech gate.** A unit's `tier` must equal the highest tech level in its production
   chain (`from` + `requires`). Higher tiers get an efficiency premium (tier 2 +15 %, tier 3
   +30 %) because their tech costs fixed time and resources.
5. **Every race has the same economy.** Townhall, supply, gas, production, research and tech
   buildings have fixed engine costs. Only `role: 'defense'` buildings are priced from stats.
6. **Mechanics decide what's legal.** `sustain: 'shields'` races may (and should) use `shields`;
   others may not. `production: 'eggs'` means every unit hatches at the townhall (omit `from`)
   with its unlock building in `requires`. `placement: 'field'` needs a supply building with `field`;
   `placement: 'ground'` needs a townhall with `spread`.
7. **Abilities are effect blocks** (`damage`, `heal`, `status`, `area`, `delay`, `projectile`,
   `channel`, `sequence`, `summon`, `pull`, `push`, `blink`, `reveal`, `mode`, `barrier`,
   `energy`). Every ability needs `energy` or `cooldown`, and a `range` unless it targets
   `'self'`. Summon is tier 2+, stun tier 2+, control tier 3 only.
8. **Art is SVG-like shapes in normalized space:** a unit faces +x with its body at radius 1; a
   building's footprint spans -1..1. Everything must stay within 1.6 (draw bigger and add
   `scale` to shrink the whole sprite). `rect` x, y is the top-left corner; y points down. Use
   `'team'` colours on at least one part, and name parts (`part: 'wing'`) to animate them.
9. **Modes** (siege, burrow, anchor): define them in `modes` and switch with `mode('<name>')`;
   switch back with `mode('base')`. Mode toggles cost nothing extra; the modes are priced.
10. **Special cases:** a suicide bomber's weapon has `suicide: true` (priced as one burst).
    Summon-only units (no `from`) use no supply; their price is paid by the summoning ability.
    In an eggs race, omit `from` (units hatch at the townhall). Evolutions (`morphFrom`) pay the
    difference, but their full strength must fit their supply. Research `tier` must equal its
    gate: the highest tech level of its building, its `requires` and the unit it improves.

## Files

- `packages/api/src/types.ts`: every field, with units (tiles, seconds, 0..1 percentages).
- `packages/api/src/rules.ts`: the engine's fixed limits, quoted in errors.
- `packages/check/tests/fixtures/mini/index.ts`: the smallest valid race.
- `races/*`: full races to copy patterns from.
