// Semantic checks (SW2xxx references, SW3xxx balance & tiers, SW4xxx art & sound,
// SW5xxx race mechanics). Structural validity is checked first by schema.ts; these rules
// assume a definition passed it, but still guard against missing data.

import { ART_LIMITS, BUILDING_COST, BUILDING_HP, HERO, TECH_COST, TIER_LIMITS, UPROOT_VALUE, heroTier, shapeReach, type Ability, type Aura, type BuildingDef, type Cost, type Effect, type Drawing, type Paint, type RaceDef, type Sprite, type Tier, type UnitDef, type UnitLimits, type Weapon } from '@slopwar/api';
import { Issues, suggest } from './issues.ts';
import { K, priceDefense, priceRace, priceUnit, type Price } from './pricing.ts';
import { BUILDING, FACINGS, RACE, REF_NOUN, RESEARCH, UNIT, refsIn, type RefTo, type Spec } from './schema.ts';

export interface RaceReport {
  prices: Map<string, Price>;
  defensePrices: Map<string, Price>;
}

const unitLabel = (id: string) => `unit '${id}'`;
const bLabel = (id: string) => `building '${id}'`;
/** What a unit is held to: its tier, or the hero rules. */
const limitsOf = (u: UnitDef): UnitLimits | undefined => (u.hero ? HERO.limits : TIER_LIMITS[u.tier as Tier]);
const worthOf = (c: Pick<Cost, 'minerals' | 'gas'>) => c.minerals + c.gas * K.gasWeight;

export function checkRace(race: RaceDef, issues: Issues): RaceReport {
  const unitIds = Object.keys(race.units ?? {});
  const bIds = Object.keys(race.buildings ?? {});
  const rIds = Object.keys(race.research ?? {});
  const U = (id: string) => race.units[id]!;
  const Bd = (id: string) => race.buildings[id]!;

  // --- references: every id field the schema marks as a ref -------------------
  const ids: Record<RefTo, string[]> = { units: unitIds, buildings: bIds, research: rIds };
  const CODE: Record<RefTo, string> = { units: 'SW2001', buildings: 'SW2002', research: 'SW2003' };
  const checkRefs = (owner: object, spec: Spec, label: string) => {
    for (const r of refsIn(owner, spec)) {
      if (typeof r.id === 'string' && ids[r.to].includes(r.id)) continue;
      const field = r.path.filter((p) => typeof p === 'string').join('.');
      issues.error(CODE[r.to], owner, r.path, `${label}, field '${field}': '${String(r.id)}' isn't a ${REF_NOUN[r.to]} in race '${race.id}'.`, suggest(String(r.id), ids[r.to], `${r.to[0]!.toUpperCase()}${r.to.slice(1)} in race '${race.id}'`));
    }
  };
  checkRefs(race, { ...RACE, fields: { worker: RACE.fields.worker!, townhall: RACE.fields.townhall! } }, `race '${race.id}'`);
  for (const id of unitIds) checkRefs(U(id), UNIT, unitLabel(id));
  for (const id of bIds) checkRefs(Bd(id), BUILDING, bLabel(id));
  for (const id of rIds) checkRefs(race.research[id]!, RESEARCH, `research '${id}'`);
  const hasUnit = (id: unknown): id is string => typeof id === 'string' && !!race.units[id];
  const hasBuilding = (id: unknown): id is string => typeof id === 'string' && !!race.buildings[id];

  if (race.units[race.worker] && !U(race.worker).worker) {
    issues.error('SW2004', race, ['worker'], `Race worker '${race.worker}' doesn't have worker: true.`, `Add worker: true to unit '${race.worker}'.`);
  }
  const workers = unitIds.filter((id) => U(id).worker);
  if (workers.length > 1) {
    for (const id of workers.filter((w) => w !== race.worker)) {
      issues.error('SW2005', U(id), ['worker'], `Only one worker per race; '${id}' is a second one (the race worker is '${race.worker}').`, `Remove worker: true from '${id}'.`);
    }
  }
  if (hasBuilding(race.townhall) && Bd(race.townhall).role !== 'townhall') {
    issues.error('SW2006', race, ['townhall'], `Townhall '${race.townhall}' has role '${Bd(race.townhall).role}'.`, `Set role: 'townhall' on building '${race.townhall}'.`);
  }

  // --- tech levels -------------------------------------------------------------
  const techAt = (lvl: 2 | 3) => bIds.filter((id) => Bd(id).role === 'tech' && Bd(id).techLevel === lvl);
  for (const lvl of [2, 3] as const) {
    const t = techAt(lvl);
    if (t.length === 0) {
      issues.error('SW2007', race, ['buildings'], `Race '${race.id}' has no tech-level-${lvl} building, so tier-${lvl} units can never be built.`,
        `Add a building with role: 'tech', techLevel: ${lvl} (its cost and build time are fixed by the engine).`);
    } else if (t.length > 1) {
      for (const id of t.slice(1)) issues.error('SW2007', Bd(id), ['techLevel'], `Race '${race.id}' already has a tech-level-${lvl} building ('${t[0]}'); '${id}' is a second one.`, `Give '${id}' role 'research' or 'utility' instead.`);
    }
  }
  for (const id of bIds) {
    const b = Bd(id);
    if (b.role === 'tech' && b.techLevel === undefined) issues.error('SW2007', b, ['role'], `${bLabel(id)} has role 'tech' but no techLevel.`, `Add techLevel: 2 or techLevel: 3.`);
    if (b.role !== 'tech' && b.techLevel !== undefined) issues.error('SW2007', b, ['techLevel'], `${bLabel(id)} has techLevel but role '${b.role}'.`, `Set role: 'tech', or remove techLevel.`);
  }

  // --- building references & tech depth ----------------------------------------
  // Tech level a building needs = max over its requirement chain (and upgrade source).
  const depthMemo = new Map<string, number>();
  const stack: string[] = [];
  const techNeeded = (id: string): number => {
    if (depthMemo.has(id)) return depthMemo.get(id)!;
    const b = race.buildings[id];
    if (!b) return 1;
    if (stack.includes(id)) {
      issues.error('SW2010', b, ['requires'], `Requirement cycle: ${[...stack.slice(stack.indexOf(id)), id].join(' -> ')}.`, `Remove one of these requirements so the chain has a start.`);
      return 1;
    }
    stack.push(id);
    let lvl = 1;
    for (const r of [...(b.requires ?? []), ...(b.upgradeOf ? [b.upgradeOf] : [])]) {
      const rb = race.buildings[r];
      if (!rb) continue;
      lvl = Math.max(lvl, techNeeded(r), rb.role === 'tech' ? rb.techLevel ?? 1 : 1);
    }
    stack.pop();
    depthMemo.set(id, lvl);
    return lvl;
  };
  for (const id of bIds) techNeeded(id);
  for (const lvl of [2, 3] as const) {
    const t = techAt(lvl)[0];
    if (t && techNeeded(t) < lvl - 1) {
      issues.error('SW2011', Bd(t), ['requires'], `Tech-level-${lvl} building '${t}' must require the tech-level-${lvl - 1} building, so tiers unlock in order.`,
        lvl === 3 ? `Add requires: ['${techAt(2)[0] ?? '<tech-level-2 building>'}'] or upgradeOf: '${techAt(2)[0] ?? '<tech-level-2 building>'}'.` : `Add requires: ['${race.townhall}'].`);
    }
  }

  // --- units: references, production, tier ----------------------------------
  const producers = new Set(['production', 'townhall', 'tech']);
  const summoned = new Set<string>();
  const walkEffects = (e: Effect<string> | undefined, fn: (e: Effect<string>, path: (string | number)[]) => void, path: (string | number)[]): void => {
    if (!e || typeof e !== 'object') return;
    fn(e, path);
    if ('effect' in e) walkEffects(e.effect, fn, [...path, 'effect']);
    if (e.kind === 'sequence') e.effects?.forEach((x, i) => walkEffects(x, fn, [...path, 'effects', i]));
  };
  const summonedForever = new Set<string>();
  const noteSummon = (e: Effect<string>) => {
    if (e.kind !== 'summon') return;
    summoned.add(e.unit);
    if (e.duration === undefined) summonedForever.add(e.unit);
  };
  for (const id of unitIds) {
    const u = U(id);
    for (const a of Object.values(u.abilities ?? {})) walkEffects(a.effect as Effect<string>, noteSummon, []);
    if (u.onDeath) walkEffects(u.onDeath as Effect<string>, noteSummon, []);
    if (u.hangar) summoned.add(u.hangar.unit);
  }

  const walkers = new Set(bIds.map((id) => Bd(id).uproot).filter((x) => x !== undefined));
  const eggs = race.mechanics?.production === 'eggs';
  const grows = (u: UnitDef) => u.morphFrom !== undefined || u.mergeFrom !== undefined;
  const summonOnly = (id: string) => U(id).from === undefined && !grows(U(id)) && (summoned.has(id) || walkers.has(id));
  for (const id of unitIds) {
    const u = U(id);
    const label = unitLabel(id);
    let derived = 1;
    if (hasBuilding(u.from)) {
      const fb = Bd(u.from);
      if (!producers.has(fb.role)) {
        issues.error('SW2008', u, ['from'], `${label} is trained at '${u.from}', which has role '${fb.role}' and can't train units.`, `Use a building with role 'production' or 'townhall'.`);
      }
      if (eggs && u.from !== race.townhall && !u.worker) {
        issues.error('SW5003', u, ['from'], `Race '${race.id}' uses production: 'eggs', so every unit hatches from the townhall '${race.townhall}', not '${u.from}'.`,
          `Remove from (eggs units hatch at the townhall automatically) and put '${u.from}' in requires to keep it as the unlock.`);
      }
      if (!eggs && fb.trains && !fb.trains.includes(id)) {
        issues.warn('SW2015', u, ['from'], `${label} says from: '${u.from}', but '${u.from}'.trains doesn't list it.`, `Add '${id}' to trains of building '${u.from}'.`);
      }
      derived = Math.max(derived, techNeeded(u.from), fb.role === 'tech' ? fb.techLevel ?? 1 : 1);
    }
    u.requires?.forEach((r) => {
      if (hasBuilding(r)) {
        const rb = Bd(r);
        derived = Math.max(derived, techNeeded(r), rb.role === 'tech' ? rb.techLevel ?? 1 : 1);
      }
    });
    if (hasUnit(u.morphFrom)) {
      derived = Math.max(derived, U(u.morphFrom).tier ?? 1);
      if (u.morphFrom === id) issues.error('SW2013', u, ['morphFrom'], `${label} morphs from itself.`, `Name a different unit, or remove morphFrom.`);
    }
    u.mergeFrom?.forEach((m, i) => {
      if (!hasUnit(m)) return;
      derived = Math.max(derived, U(m).tier ?? 1);
      if (m === id) issues.error('SW2013', u, ['mergeFrom', i], `${label} merges from itself.`, `Name different units in mergeFrom.`);
    });
    if (u.mergeFrom && u.morphFrom !== undefined) {
      issues.error('SW2022', u, ['mergeFrom'], `${label} has both morphFrom and mergeFrom.`, `Keep one: morphFrom grows from one unit, mergeFrom from several.`);
    }
    const onlyWatches = u.air && !u.worker && !u.hero && !u.abilities && !u.modes && !u.aura && !u.hangar && !u.cargo;
    if (u.invulnerable && (u.weapons?.length || summonedForever.has(id) || !(summonOnly(id) || onlyWatches))) {
      issues.error('SW2020', u, ['invulnerable'], `${label} is invulnerable, so it must be unarmed, and either summon-only with a duration or a flyer that only watches.`,
        `Remove weapons, and either give every summon('${id}', ...) a duration, or set air: true and remove abilities, modes, aura, hangar and cargo.`);
    }
    if (u.from === undefined && !grows(u) && !summonOnly(id) && !eggs) {
      issues.error('SW2016', u, [], `${label} can't be obtained: it has no 'from', no 'morphFrom' or 'mergeFrom', and no ability summons it.`,
        `Add from: '<production building>' (e.g. '${bIds.find((b) => Bd(b).role === 'production') ?? race.townhall}').`);
    }
    if (u.hangar && hasUnit(u.hangar.unit)) {
      const d = U(u.hangar.unit);
      const why = u.hangar.unit === id ? 'is the carrier itself'
        : d.from !== undefined || grows(d) ? 'can also be trained or grown'
        : !d.air ? "doesn't fly"
        : !d.weapons?.length ? 'has no weapons'
        : d.hangar ? 'has a hangar itself'
        : '';
      if (why) issues.error('SW2023', u, ['hangar', 'unit'], `${label} carries '${u.hangar.unit}' as drones, but it ${why}.`, `Drones must be summon-only (no from/morphFrom), air: true, armed, and without a hangar.`);
      if (u.weapons?.length) issues.error('SW2023', u, ['weapons'], `${label} has a hangar, so it fights only through its drones and can't have weapons.`, `Remove weapons, or remove hangar.`);
      if (u.tier < 2) issues.error('SW3006', u, ['hangar'], `A hangar is tier 2+; ${label} is tier ${u.tier}.`, `Remove hangar, or move the unit to tier 2.`);
    }
    // Tier must match its tech gate. Declaring a higher tier than the gate would let a
    // strong unit (bigger premium) arrive early.
    if (u.tier !== derived && !summoned.has(id) && !walkers.has(id)) {
      const fixTo = techAt(u.tier as 2 | 3)[0];
      const gate = derived === 1 ? 'nothing in its production chain needs a tech building, so it is available at tier 1' : `its production chain needs tech level ${derived}, so it is tier ${derived}`;
      issues.error('SW3002', u, ['tier'], `${label} declares tier: ${u.tier}, but ${gate}.`,
        u.tier > derived
          ? `${fixTo ? `Add requires: ['${fixTo}']` : `Add a tech-level-${u.tier} building to the race and list it in requires`}, or set tier: ${derived} (efficiency premium ${pct(TIER_LIMITS[derived as Tier].premium)} instead of ${pct(TIER_LIMITS[u.tier].premium)}).`
          : `Set tier: ${derived}.`);
    }

    abilitiesCheck(race, id, u, issues, rIds);

    // Mechanics-bound stats.
    if (u.shields !== undefined && race.mechanics?.sustain !== 'shields') {
      issues.error('SW5001', u, ['shields'], `${label} has shields, but race '${race.id}' uses sustain: '${race.mechanics?.sustain}'. Only 'shields' races have them.`, `Remove shields, or add the hp to hp instead.`);
    }
    if (race.mechanics?.sustain === 'shields' && !u.worker && u.shields === undefined) {
      issues.warn('SW5002', u, [], `${label} has no shields although race '${race.id}' uses sustain: 'shields'.`, `Add shields: <number> (shield points are priced like hp).`);
    }
    const reach = ART_LIMITS.reach[u.size];
    spriteCheck(u.art, u, label, issues, reach);
    for (const [mk, m] of Object.entries(u.modes ?? {})) {
      if (m.art) spriteCheck(m.art, u, `mode '${mk}' of ${label}`, issues, reach, ['modes', mk, 'art']);
    }
    soundCheck(u, label, issues);
  }

  // --- tiers & budget (needs prices) ------------------------------------------
  const prices = priceRace(race);
  for (const id of unitIds) {
    const u = U(id);
    const label = unitLabel(id);
    const lim = limitsOf(u);
    if (!lim) continue;
    const kind = u.hero ? 'Heroes' : `Tier-${u.tier} units`;
    if (u.hero && (u.worker || summonOnly(id) || grows(u) || u.limit !== undefined)) {
      issues.error('SW3015', u, ['hero'], `${label} is a hero, so it must be trained: not a worker, summoned, grown from another unit or limited.`, `Remove hero, or give it only from: '<production building>'.`);
    }
    if (u.worker) {
      const { full } = priceUnit({ ...u, worker: false }, (x) => prices.get(x)?.full ?? 0);
      if (full > K.workerValue) issues.error('SW3017', u, ['worker'], `Workers cost a fixed ${K.workerValue} minerals, but ${label} is worth ${Math.round(full)}.`, `Weaken its weapons, abilities or hp.`);
    }
    if (!u.worker && !summonOnly(id) && (u.supply < lim.supply[0] || u.supply > lim.supply[1])) {
      issues.error('SW3003', u, ['supply'], `${kind} use ${lim.supply[0]} to ${lim.supply[1]} supply; ${label} uses ${u.supply}.`,
        `Set supply between ${lim.supply[0]} and ${lim.supply[1]}${!u.hero && u.tier < 3 && u.supply > lim.supply[1] ? `, or make it tier ${u.tier + 1}` : ''}.`);
    }
    if (!lim.sizes.includes(u.size)) {
      issues.error('SW3004', u, ['size'], `Size '${u.size}' isn't allowed ${u.hero ? 'for heroes' : `at tier ${u.tier}`}, only ${lim.sizes.join(', ')}.`,
        u.size === 'massive' ? `Massive units are tier 3 only. Use size 'large', or make it tier 3.` : `Use one of: ${lim.sizes.join(', ')}.`);
    }
    if (u.attributes?.includes('massive') && u.tier !== 3) {
      issues.error('SW3004', u, ['attributes'], `The 'massive' attribute is tier 3 only; ${label} is tier ${u.tier}.`, `Remove 'massive' from attributes.`);
    }
    if (u.limit !== undefined && u.tier !== 3) issues.error('SW3010', u, ['limit'], `Only tier-3 flagships can have a limit; ${label} is tier ${u.tier}.`, `Remove limit.`);
    const nAbilities = Object.keys(u.abilities ?? {}).length;
    if (nAbilities > lim.abilities) {
      issues.error('SW3005', u, ['abilities'], `${kind} can have ${lim.abilities} abilit${lim.abilities === 1 ? 'y' : 'ies'}; ${label} has ${nAbilities}.`,
        `Remove ${nAbilities - lim.abilities}${u.hero ? '' : ', or move the unit to a higher tier'}.`);
    }
    const p = prices.get(id);
    if (p && !u.worker && !summonOnly(id)) {
      const maxValue = K.valuePerSupply * u.supply;
      if (p.full > maxValue * 1.0001) {
        const need = Math.ceil((p.full / K.valuePerSupply) * 2) / 2;
        // Combat value grows with sqrt(hp), so scaling value by r scales hp by r^2.
        const r = maxValue / p.full;
        const hpFit = Math.max(1, Math.floor(u.hp * r * r));
        issues.error('SW3007', u, ['supply'], `${label} is worth ${Math.round(p.full)}${grows(u) ? ` (including the ${(u.mergeFrom ?? [u.morphFrom]).map((m) => `'${m}'`).join(' + ')} it grows from)` : ''} but uses only ${u.supply} supply (at most ${K.valuePerSupply} value per supply = ${Math.round(maxValue)}).`,
          need <= lim.supply[1]
            ? `Raise supply to ${need}, or weaken it (e.g. hp ${u.hp} -> ${hpFit}).`
            : `${kind} use at most ${lim.supply[1]} supply, which still isn't enough. Weaken it (biggest parts: ${topParts(p)}; e.g. hp ${u.hp} -> ${hpFit} at this supply)${!u.hero && u.tier < 3 ? ', or move it to a higher tier' : ''}.`);
      }
      issues.info('SW3001', u, [], `${label}: ${p.minerals} minerals, ${p.gas} gas, ${p.time}s, ${u.supply} supply${grows(u) ? ` (${u.mergeFrom ? 'merge' : 'morph'} cost; full value ${Math.round(p.full)})` : ''}  (${topParts(p)})`);
    }
  }

  // --- buildings --------------------------------------------------------------
  const defensePrices = new Map<string, Price>();
  for (const id of bIds) {
    const b = Bd(id);
    const label = bLabel(id);
    const hpRange = BUILDING_HP[b.footprint];
    if (hpRange && (b.hp < hpRange[0] || b.hp > hpRange[1])) {
      issues.error('SW1003', b, ['hp'], `A ${b.footprint} building has ${hpRange[0]} to ${hpRange[1]} hp; ${label} has ${b.hp}.`, `Set hp between ${hpRange[0]} and ${hpRange[1]}, or change footprint.`);
    }
    if (b.weapons?.length && b.role !== 'defense') {
      issues.error('SW3011', b, ['weapons'], `Only role 'defense' buildings can have weapons; ${label} has role '${b.role}'.`, `Set role: 'defense', or remove weapons.`);
    }
    for (const [wi, w] of (b.weapons ?? []).entries()) weaponCheck(w, b, ['weapons', wi], label, TIER_LIMITS[2], issues);
    if (b.aura) {
      if (b.role !== 'defense' && b.role !== 'utility') {
        issues.error('SW3014', b, ['aura'], `Only 'defense' or 'utility' buildings can have an aura; ${label} has role '${b.role}'.`, `Set role: 'defense' or 'utility', or remove aura.`);
      }
      auraCheck(b.aura, b, label, issues, b.role === 'utility');
    }
    const cost = b.role === 'defense' ? priceDefense(b) : b.role === 'tech' ? TECH_COST[b.techLevel ?? 2] : BUILDING_COST[b.role];
    if (b.role === 'defense') defensePrices.set(id, priceDefense(b));
    if (hasUnit(b.uproot)) {
      const u = U(b.uproot);
      const worth = prices.get(b.uproot)!.full;
      if (b.role === 'gas') issues.error('SW3016', b, ['uproot'], `${label} stands on a geyser, so it can't walk away.`, `Remove uproot.`);
      if (!walkers.has(b.uproot) || u.from !== undefined || grows(u) || summoned.has(b.uproot) || u.supply !== 0) {
        issues.error('SW3016', b, ['uproot'], `${label} walks as '${b.uproot}', which must only come from uprooting: no 'from', no morphFrom or mergeFrom, no summon and supply: 0.`, `Give the building a walking unit of its own.`);
      }
      if (worth > worthOf(cost) * UPROOT_VALUE) {
        issues.error('SW3016', b, ['uproot'], `${label} costs ${worthOf(cost)}, but its walking form '${b.uproot}' is worth ${Math.round(worth)} (at most ${UPROOT_VALUE} times the cost).`, `Weaken unit '${b.uproot}'.`);
      }
    }
    if (b.cargo !== undefined && b.role !== 'defense') issues.error('SW3013', b, ['cargo'], `Only role 'defense' buildings can garrison units; ${label} has role '${b.role}'.`, `Set role: 'defense', or remove cargo.`);
    if (b.shields !== undefined && race.mechanics?.sustain !== 'shields') {
      issues.error('SW5001', b, ['shields'], `${label} has shields, but race '${race.id}' uses sustain: '${race.mechanics?.sustain}'.`, `Remove shields.`);
    }
    if (b.field !== undefined && race.mechanics?.placement !== 'field') issues.warn('SW5004', b, ['field'], `${label} has a power field, but race '${race.id}' uses placement: '${race.mechanics?.placement}', so it has no effect.`, `Remove field.`);
    if (b.spread !== undefined && race.mechanics?.placement !== 'ground') issues.warn('SW5004', b, ['spread'], `${label} spreads ground, but race '${race.id}' uses placement: '${race.mechanics?.placement}', so it has no effect.`, `Remove spread.`);
    spriteCheck(b.art, b, label, issues, 1, ['art'], true);
    spriteCheck(b.art, b, label, issues, ART_LIMITS.buildingReach);
    soundCheck(b, label, issues);
  }
  if (race.mechanics?.placement === 'field' && !bIds.some((id) => (Bd(id).field ?? 0) > 0 && Bd(id).role === 'supply')) {
    issues.error('SW5005', race, ['mechanics', 'placement'], `Race '${race.id}' uses placement: 'field', but no supply building has a field, so nothing can be built after the townhall.`, `Add field: 6.5 to the supply building.`);
  }
  if (race.mechanics?.placement === 'ground' && !Bd(race.townhall)?.spread) {
    issues.error('SW5006', race, ['mechanics', 'placement'], `Race '${race.id}' uses placement: 'ground', but its townhall '${race.townhall}' doesn't spread ground.`, `Add spread: 10 to building '${race.townhall}'.`);
  }

  // --- research ---------------------------------------------------------------
  for (const id of rIds) {
    const r = race.research[id]!;
    const label = `research '${id}'`;
    if (hasBuilding(r.at) && !['research', 'tech', 'production', 'townhall'].includes(Bd(r.at).role)) {
      issues.error('SW2017', r, ['at'], `${label} is researched at '${r.at}', which has role '${Bd(r.at).role}'.`, `Use a 'research', 'tech' or 'production' building.`);
    }
    if (!hasUnit(r.unit)) continue;
    const u = U(r.unit);
    {
      const gateOf = (bid: string) => (race.buildings[bid] ? Math.max(techNeeded(bid), Bd(bid).role === 'tech' ? Bd(bid).techLevel ?? 1 : 1) : 1);
      const derived = Math.max(gateOf(r.at), ...(r.requires ?? []).map(gateOf), u.tier ?? 1);
      if (r.tier !== derived) {
        const tech = techAt(Math.max(r.tier, 2) as 2 | 3)[0];
        issues.error('SW3012', r, ['tier'], `${label} declares tier: ${r.tier}, but its gate (building '${r.at}'${r.requires?.length ? ', requires' : ''}, and unit '${r.unit}' at tier ${u.tier}) makes it tier ${derived}.`,
          r.tier > derived && tech ? `Add requires: ['${tech}'], or set tier: ${derived}.` : `Set tier: ${derived}.`);
      }
    }
    if (r.unlocks !== undefined) {
      const ab = u.abilities?.[r.unlocks];
      if (!ab) issues.error('SW2012', r, ['unlocks'], `${label} unlocks ability '${r.unlocks}', which unit '${r.unit}' doesn't have.`, suggest(r.unlocks, Object.keys(u.abilities ?? {}), `Abilities of '${r.unit}'`));
      else if (ab.research !== id) issues.error('SW2012', r, ['unlocks'], `${label} unlocks '${r.unlocks}', but that ability doesn't name this research.`, `Add research: '${id}' to ability '${r.unlocks}' of unit '${r.unit}'.`);
    }
    if (r.stats) {
      const before = prices.get(r.unit)?.value ?? 0;
      const boosted = { ...u, hp: u.hp + (r.stats.hp ?? 0), armor: u.armor + (r.stats.armor ?? 0), speed: u.speed + (r.stats.speed ?? 0),
        ...(u.shields !== undefined && { shields: u.shields + (r.stats.shields ?? 0) }),
        weapons: u.weapons?.map((w) => ({ ...w, range: w.range + (r.stats?.range ?? 0) })) } as UnitDef;
      const after = priceRace({ ...race, units: { ...race.units, [r.unit]: boosted } }).get(r.unit)?.value ?? 0;
      if (before > 0 && after - before > before * 0.2) {
        issues.error('SW3008', r, ['stats'], `${label} makes '${r.unit}' ${pct((after - before) / before)} stronger; research is limited to +20 %.`, `Shrink the bonus to about ${pct(0.2 * before / Math.max(1, after - before))} of what it is now.`);
      }
    }
  }
  return { prices, defensePrices };
}

function weaponCheck(w: Weapon, owner: object, base: (string | number)[], label: string, lim: UnitLimits | undefined, issues: Issues): void {
  if (w.minRange !== undefined && w.minRange >= w.range) {
    issues.error('SW1003', owner, [...base, 'minRange'], `Weapon '${w.name}' of ${label} has minRange ${w.minRange} >= range ${w.range}, so it can never hit.`, `Use a minRange below ${w.range}.`);
  }
  const shapes = [w.splash && 'splash', w.line && 'line', w.cone && 'cone'].filter(Boolean);
  if (shapes.length > 1) {
    issues.error('SW1009', owner, base, `Weapon '${w.name}' of ${label} combines ${shapes.join(' and ')}; a weapon can use at most one area shape.`, `Keep ${shapes[0]} and remove ${shapes.slice(1).join(', ')}.`);
  }
  if (w.onHit?.status) {
    if (w.onHit.status.control && lim && !lim.effects.control) issues.error('SW3006', owner, [...base, 'onHit', 'status', 'control'], `Control is tier 3 only (${label}).`, `Remove control: true.`);
    if (w.onHit.status.stun && lim && !lim.effects.stun) issues.error('SW3006', owner, [...base, 'onHit', 'status', 'stun'], `Stun on hit is tier 2+ (${label}).`, `Use slow or root instead.`);
  }
}

function auraCheck(aura: Aura, owner: object, label: string, issues: Issues, capUtility = false): void {
  if (aura.status?.stun || aura.status?.control || aura.status?.taunt) {
    issues.error('SW3006', owner, ['aura', 'status'], `Continuous aura on ${label} cannot stun, taunt or mind-control.`, `Use speed, armor, damage, attackSpeed, cloak, dot or hot instead.`);
  }
  if (capUtility) {
    const s = aura.status ?? {};
    const mag = Math.abs(s.speed ?? 0) * 6 + Math.abs(s.attackSpeed ?? 0) * 8 + Math.abs(s.damage ?? 0) * 8 +
      Math.abs(s.armor ?? 0) * 1.5 + (s.root ? 4 : 0) + (s.blind ? 5 : 0) + (s.cloak ? 3 : 0) + (s.dot ?? 0) + (s.hot ?? 0) * 0.8;
    if (mag * (1 + aura.radius * 0.2) > 8) {
      issues.error('SW3014', owner, ['aura'], `Utility building ${label} has fixed cost, so its aura strength is capped; this aura is too strong.`, `Shrink the aura bonus/radius, or give the building role: 'defense' so it is priced from its strength.`);
    }
  }
}

function abilitiesCheck(race: RaceDef, id: string, u: UnitDef, issues: Issues, rIds: string[]): void {
  const lim = limitsOf(u);
  const switchesTo = new Set<string>();
  const collect = (e: Effect<string> | undefined): void => {
    if (!e || typeof e !== 'object') return;
    if (e.kind === 'mode') switchesTo.add(e.to);
    if ('effect' in e) collect(e.effect);
    if (e.kind === 'sequence') e.effects?.forEach(collect);
  };
  for (const a of Object.values(u.abilities ?? {})) collect(a.effect as Effect<string>);
  for (const m of Object.keys(u.modes ?? {})) {
    if (!switchesTo.has(m)) issues.warn('SW2019', u, ['modes', m], `Mode '${m}' of unit '${id}' can never be entered: no ability switches to it.`, `Add an ability with effect: mode('${m}') (and one with mode('base') to switch back).`);
  }
  if (switchesTo.size && !switchesTo.has('base') && Object.keys(u.modes ?? {}).length === 1) {
    issues.warn('SW2019', u, ['abilities'], `Unit '${id}' can switch into a mode but never back.`, `Add an ability with effect: mode('base').`);
  }
  for (const [wi, w] of (u.weapons ?? []).entries()) weaponCheck(w, u, ['weapons', wi], `unit '${id}'`, lim, issues);
  for (const [mk, m] of Object.entries(u.modes ?? {})) {
    for (const [wi, w] of (m.weapons ?? []).entries()) weaponCheck(w, u, ['modes', mk, 'weapons', wi], `mode '${mk}' of unit '${id}'`, lim, issues);
  }
  if (u.aura) auraCheck(u.aura, u, `unit '${id}'`, issues);
  if (u.night?.stun || u.night?.control || u.night?.taunt || u.night?.root) {
    issues.error('SW3006', u, ['night'], `The night status of unit '${id}' cannot stun, root, taunt or mind-control.`, `Use speed, damage, attackSpeed, armor, cloak or hot instead.`);
  }
  const levels: [string, { level?: number } | undefined][] = [['aura', u.aura], ...Object.entries(u.abilities ?? {})];
  if (!u.hero) for (const [k, x] of levels) {
    if (x?.level !== undefined) issues.error('SW3015', u, k === 'aura' ? ['aura', 'level'] : ['abilities', k, 'level'], `Only heroes gain levels, so '${k}' of unit '${id}' would stay closed.`, `Remove level, or add hero: true.`);
  }

  const visitEffect = (e: Effect<string> | undefined, path: (string | number)[], ctxName: string, allowMode: boolean, tier: Tier): void => {
    if (!e || typeof e !== 'object') return;
    const lim = TIER_LIMITS[tier] as UnitLimits | undefined;
    const where = u.hero ? `opens at level ${tier * 2 - 1}` : `is tier ${tier}`;
    const later = (t: 2 | 3) => (u.hero ? `set level: ${t * 2 - 1}` : `move the unit to tier ${t}`);
    if (e.kind === 'summon') {
      if (!race.units[e.unit]) issues.error('SW2001', u, [...path, 'unit'], `${ctxName} summons unknown unit '${e.unit}'.`, suggest(e.unit, Object.keys(race.units), `Units in race '${race.id}'`));
      else if (e.unit === id) issues.error('SW2014', u, [...path, 'unit'], `${ctxName} of '${id}' summons '${id}' itself (endless copies).`, `Summon a smaller unit.`);
      if (lim && !lim.effects.summon) issues.error('SW3006', u, path, `Summoning is tier 2+; ${ctxName} of unit '${id}' ${where}.`, `Remove the summon, or ${later(2)}.`);
    }
    if (e.kind === 'wall' && lim && !lim.effects.wall) {
      issues.error('SW3006', u, path, `Force-field walls are tier 2+; ${ctxName} of unit '${id}' ${where}.`, `Remove wall, or ${later(2)}.`);
    }
    if (e.kind === 'status') {
      if (e.status?.control && lim && !lim.effects.control) issues.error('SW3006', u, [...path, 'status', 'control'], `Control is tier 3 only; ${ctxName} of unit '${id}' ${where}.`, `Use stun or root, or ${later(3)}.`);
      if (e.status?.stun && lim && !lim.effects.stun) issues.error('SW3006', u, [...path, 'status', 'stun'], `Stun is tier 2+; ${ctxName} of unit '${id}' ${where}.`, `Use slow (speed: -0.5) or root, or ${later(2)}.`);
    }
    if (e.kind === 'energy' && e.damage !== undefined && e.amount >= 0) {
      issues.error('SW2021', u, [...path, 'damage'], `${ctxName} deals damage per energy drained, but its amount (${e.amount}) restores energy.`, `Use drain(${Math.abs(e.amount) || 50}, ${e.damage}).`);
    }
    if (e.kind === 'mode') {
      if (!allowMode) issues.error('SW2012', u, path, `${ctxName} cannot switch modes.`, `Remove mode('${e.to}').`);
      else if (e.to !== 'base' && !u.modes?.[e.to]) issues.error('SW2012', u, [...path, 'to'], `${ctxName} switches to mode '${e.to}', which unit '${id}' doesn't define.`, suggest(e.to, ['base', ...Object.keys(u.modes ?? {})], `Modes of '${id}' ('base' = its normal stats)`));
    }
    if ('effect' in e) visitEffect(e.effect, [...path, 'effect'], ctxName, allowMode, tier);
    if (e.kind === 'sequence') e.effects?.forEach((x, i) => visitEffect(x, [...path, 'effects', i], ctxName, allowMode, tier));
  };

  if (u.onDeath) visitEffect(u.onDeath as Effect<string>, ['onDeath'], `onDeath`, false, u.tier);

  for (const [aid, a] of Object.entries(u.abilities ?? {}) as [string, Ability<string, string>][]) {
    const base = ['abilities', aid];
    if (a.energy && !u.energy) issues.error('SW2018', u, [...base, 'energy'], `Ability '${aid}' costs energy, but unit '${id}' has no energy.`, `Add energy: { max: 200, start: 50 } to the unit, or use a cooldown instead.`);
    if (!a.energy && !a.cooldown && a.effect?.kind !== 'mode') issues.error('SW3009', u, [...base], `Ability '${aid}' of unit '${id}' has neither energy nor cooldown, so it could be cast every frame.`, `Add cooldown: <seconds> or energy: <amount>.`);
    if (a.target !== 'self' && a.range === undefined) issues.error('SW1001', u, base, `Ability '${aid}' targets '${a.target}' but has no range.`, `Add range: <tiles>.`);
    visitEffect(a.effect as Effect<string>, [...base, 'effect'], `Ability '${aid}'`, true, u.hero ? heroTier(a.level) : u.tier);
    if (a.research !== undefined && !rIds.includes(a.research)) { /* reported once, race-wide */ }
  }
}

function usesTeam(p: Paint | undefined): boolean {
  if (!p) return false;
  if (typeof p === 'string') return p === 'team' || p === 'team-dark' || p === 'team-light';
  return Array.isArray(p.stops) && p.stops.some((s) => s === 'team' || s === 'team-dark' || s === 'team-light');
}

// Past the footprint edge is a warning, not an error: published race versions are immutable and older ones overshoot.
function spriteCheck(art: Sprite | undefined, owner: object, label: string, issues: Issues, lim: number, basePath: (string | number)[] = ['art'], footprint = false): void {
  if (!art) return;
  const drawings: [Drawing | undefined, (string | number)[], string][] =
    art.view === '3/4' ? FACINGS.map((f) => [art.facings?.[f], [...basePath, 'facings', f], `${label} facing ${f}`]) : [[art, basePath, label]];
  for (const [d, at, name] of drawings) if (d?.parts) drawingCheck(d, art.scale ?? 1, owner, name, issues, at, lim, footprint);
}

function drawingCheck(art: Drawing, scale: number, owner: object, label: string, issues: Issues, basePath: (string | number)[], lim: number, footprint: boolean): void {
  let worst = { ext: 0, i: -1 };
  art.parts.forEach((p, i) => {
    const ext = shapeReach(p) * scale;
    if (ext > worst.ext) worst = { ext, i };
  });
  if (worst.ext > lim + 1e-9) {
    const p = art.parts[worst.i]!;
    issues[footprint ? 'warn' : 'error'](footprint ? 'SW4007' : 'SW4002', owner, [...basePath, 'parts', worst.i], `Part ${worst.i} (${p.shape}${p.part ? ` '${p.part}'` : ''}) of ${label} reaches ${worst.ext.toFixed(2)} from the centre; art must stay within ${footprint ? '1 (the footprint edge)' : lim}${scale !== 1 ? ` (after scale ${scale})` : ''}.`,
      `Set scale: ${Math.floor((lim / (worst.ext / scale)) * 100) / 100} on the art to shrink the whole sprite, or move this part inward.`);
  }
  const names = new Set(art.parts.map((p) => p.part).filter((p): p is string => !!p));
  for (const kind of ['idle', 'move', 'attack', 'death'] as const) {
    art.anim?.[kind]?.forEach((tr, i) => {
      if (!names.has(tr.part)) {
        issues.error('SW4004', owner, [...basePath, 'anim', kind, i, 'part'], `Animation '${kind}' of ${label} moves part '${tr.part}', which no shape is named.`,
          names.size ? suggest(tr.part, [...names], 'Named parts') : `Add part: '${tr.part}' to the shape(s) it should move.`);
      }
      const ts = tr.keys?.map((k) => k.t) ?? [];
      if (ts.some((t, j) => j > 0 && t <= ts[j - 1]!)) {
        issues.error('SW4005', owner, [...basePath, 'anim', kind, i, 'keys'], `Keyframes of '${tr.part}' (${kind}) must have increasing t; got ${ts.join(', ')}.`, `Sort the keys by t, from 0 to 1.`);
      }
    });
  }
  if (!art.parts.some((p) => usesTeam(p.fill) || usesTeam(p.stroke))) {
    issues.warn('SW4006', owner, [...basePath, 'parts'], `${label} doesn't use the team colour anywhere, so players can't tell whose it is.`, `Set fill: 'team' (or 'team-dark' / 'team-light') on at least one part.`);
  }
}

function soundCheck(def: UnitDef | BuildingDef, label: string, issues: Issues): void {
  const abilities = 'abilities' in def ? Object.keys(def.abilities ?? {}) : [];
  for (const aid of Object.keys(def.sound?.ability ?? {})) {
    if (!abilities.includes(aid)) {
      issues.error('SW4009', def, ['sound', 'ability', aid], `${label} has a sound for ability '${aid}', which it doesn't have.`, suggest(aid, abilities, 'Abilities'));
    }
  }
}

const pct = (x: number) => `${Math.round(x * 100)} %`;
function topParts(p: Price): string {
  return Object.entries(p.parts)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([k, v]) => `${k} ${Math.round(v)}`)
    .join(', ');
}
