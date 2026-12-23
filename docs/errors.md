# Checker error codes

Every message names the definition and field, says what's wrong with the actual value, and
gives a `Fix:`. `TSxxxx` codes come from the TypeScript compiler and use the same format.

| Range | Area |
|---|---|
| SW0xxx | Loading: the module threw, has no default export, or wasn't made with `kit().race` |
| SW1xxx | Structure: missing/unknown fields, wrong types, values out of range |
| SW2xxx | References: ids that don't exist, cycles, unobtainable units, ability wiring |
| SW3xxx | Balance: tiers, supply, sizes, ability limits, power budget, research caps |
| SW4xxx | Art and sound |
| SW5xxx | Race mechanics (shields, eggs, power fields, spreading ground) |
| SW6xxx | Bot static & determinism checks (`slop check`) |
| SW7xxx | Bot sandbox runtime faults (exceptions, op fuel, memory — 50 faults forfeit) |
| SW8xxx | Runtime command rejections (`ctx.lastErrors` feedback — never forfeits) |

| Code | Meaning |
|---|---|
| SW0001 | The race module threw while loading (syntax/runtime error, or file missing). |
| SW0002 | The module has no default export. |
| SW0003 | The default export wasn't made with `kit().race`, so locations are approximate. |
| SW0005 | No entry file at the given path. |
| SW0006 | Cross-checks were skipped because of earlier errors. |
| SW1001 | Missing required field. |
| SW1002 | Wrong type (e.g. `'60'` instead of `60`). |
| SW1003 | Number out of the allowed range (the range is quoted). |
| SW1004 | Unknown field; suggests the intended one (including common synonyms like `hitpoints`). |
| SW1005 | Value not in the allowed set; lists the allowed values. |
| SW1006 | Empty string. |
| SW1007 | Too few or too many items in a list. |
| SW1008 | Field is computed by the engine (`cost`, `minerals`, `time`...). |
| SW1009 | Weapon combines more than one area shape (`splash`, `line`, `cone`). |
| SW2001 | Reference to a unit that doesn't exist in the race. |
| SW2002 | Reference to a building that doesn't exist in the race. |
| SW2003 | Ability requires research that doesn't exist. |
| SW2004 | The race's `worker` unit doesn't have `worker: true`. |
| SW2005 | More than one worker unit. |
| SW2006 | The race's `townhall` doesn't have role `'townhall'`. |
| SW2007 | Missing, duplicate or misdeclared tech-level building. |
| SW2008 | Unit trained at a building that can't train units. |
| SW2010 | Requirement cycle between buildings. |
| SW2011 | Tech level 3 doesn't require tech level 2 (tiers must unlock in order). |
| SW2012 | Research unlocks / mode switch refers to an ability or mode that doesn't exist or isn't wired back. |
| SW2013 | Unit morphs or merges from itself. |
| SW2014 | Ability summons the unit itself. |
| SW2015 | (warning) Unit's `from` building doesn't list it in `trains`. |
| SW2016 | Unit can't be obtained (no `from`, no `morphFrom`, not summoned). |
| SW2017 | Research at a building that can't research. |
| SW2018 | Ability costs energy but the unit has no energy pool. |
| SW2019 | (warning) A mode can never be entered, or a unit can enter a mode but never switch back. |
| SW2020 | `invulnerable` unit that has weapons, is summoned without a duration, or is trained but does more than fly and watch. |
| SW2021 | `energy` with `damage` (Feedback) whose amount restores instead of drains. |
| SW2022 | A unit with both `morphFrom` and `mergeFrom`. |
| SW2023 | `hangar` drone that isn't a summon-only armed air unit, or a carrier with weapons. |
| SW3001 | (info) The computed price, with its biggest parts. |
| SW3002 | Declared tier doesn't match the tech gate of the production chain. |
| SW3003 | Supply outside the tier's range. |
| SW3004 | Size or `massive` attribute not allowed at this tier. |
| SW3005 | Too many abilities for the tier. |
| SW3006 | Effect not allowed at this tier (`summon`, `hangar`, `stun`, `wall` at tier 2+, `control` at tier 3; no `stun`/`control` on continuous auras). |
| SW3007 | Unit too strong for its supply (value > 115 x supply). |
| SW3008 | Research improves a unit by more than 20 %. |
| SW3009 | Ability with neither energy nor cooldown. |
| SW3010 | `limit` on a unit below tier 3. |
| SW3011 | Weapons on a non-defense building. |
| SW3012 | Research tier doesn't match its gate (building, requires, unit tier). |
| SW3013 | Garrison (`cargo`) on a non-defense building. |
| SW3014 | `aura` on a building whose role isn't `'defense'` or `'utility'`, or utility aura exceeds fixed-cost cap. |
| SW3015 | `hero` on a unit that isn't trained (a worker, summoned, grown or limited one), or `level` on something that isn't a hero's. |
| SW3016 | `uproot` on a gas building, a walking form that can be had another way or uses supply, or one worth more than 1.25 times the building. |
| SW3017 | Worker worth more than its fixed price of 50. |
| SW4002 | Art reaches past ART_LIMITS.reach for its size (small 1.6, medium 2, large 2.6, massive 3.4) or 1.6 for a building, after `scale`. |
| SW4003 | Not a colour or gradient (`linearGradient` / `radialGradient`). |
| SW4004 | Animation moves a part no shape is named. |
| SW4005 | Keyframes not in increasing `t` order. |
| SW4006 | (warning) No team colour used, so owners can't be told apart. |
| SW4007 | (warning) Building art reaches past its footprint edge (1, after `scale`). |
| SW4009 | Sound for an ability the unit doesn't have. |
| SW5001 | Shields on a race that doesn't use `sustain: 'shields'`. |
| SW5002 | (warning) Unit without shields in a shields race. |
| SW5003 | Eggs race unit not hatched from the townhall. |
| SW5004 | (warning) Power field / spread on a race that doesn't use it. |
| SW5005 | Field placement without a supply building that has a field. |
| SW5006 | Ground placement without a townhall that spreads ground. |
| SW6001 | Bot file missing, has no default export, or threw while loading. |
| SW6002 | Bot missing valid `id`, `name`, or `onStep(ctx)` function. |
| SW6003 | Bot uses a non-deterministic API (`Math.random`, `Date`, `performance`, `Intl`, `crypto`). |
| SW6004 | Bot uses a forbidden host/network/dynamic API (`fetch`, `eval`, `Function`, `setTimeout`, `window`, `process`, etc.). |
| SW6005 | Bot imports a disallowed module (only `@slopwar/api`, local `./` and `../` files, and `import type` are allowed). |
| SW6006 | Bot targets an invalid or non-built-in race id. |
| SW6007 | Bot source exceeds the 256 KB size limit. |
| SW6008 | Bot touches built-in prototypes (`Object.prototype`, `Array.prototype`, etc.). |
| SW6009 | Bot `desc` is longer than `BOT_DESC_MAX` (48) characters or spans lines. |
| SW6010 | Bot `avatar` is not a unit of the bot's `race` (or the bot has no race). |
| SW7001 | Bot threw an exception during `onStart` / module initialization (counts toward forfeit). |
| SW7002 | Bot threw an exception during `onStep` — step commands dropped, game continues (counts toward forfeit). |
| SW7003 | Bot exceeded its deterministic per-step operation fuel budget — turn skipped (counts toward forfeit). |
| SW7004 | Bot exceeded its sandbox heap memory limit (16 MB) — turn skipped (counts toward forfeit). |
| SW7005 | Bot reached the maximum fault limit (50 `SW7xxx` faults) and forfeited the match. |
| SW8001 | Malformed command or non-finite coordinates (feedback in `ctx.lastErrors`; does not forfeit). |
| SW8002 | No valid owned units/buildings selected for the command (dead, morphing, immobile, or unowned). |
| SW8003 | Unknown target entity or enemy target not visible through fog of war. |
| SW8004 | Unknown unit, building, research, or ability id (suggests closest valid id). |
| SW8005 | Entity cannot perform that action (e.g. ability does not belong to this unit, building does not train this unit). |
| SW8006 | Missing tech prerequisite (lists required building/research). |
| SW8007 | Insufficient minerals, gas, or supply. |
| SW8008 | Invalid build placement or unpathable destination (includes nearest valid tile when available). |
| SW8009 | Ability unavailable (not enough energy, cooling down, research locked, wrong target kind). |
| SW8010 | Structure unpowered, queue full, unit limit reached, cargo full, or no eggs available. |

