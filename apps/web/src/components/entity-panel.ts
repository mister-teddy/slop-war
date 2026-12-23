// The facts of a unit or building, shared by the Wiki inspector and the Editor: what it is, costs,
// stat bars, tags, what it needs and unlocks, weapons and abilities, all from the engine's view of it.

import { ABILITY_DEFS, DEFS, RESEARCH_DEFS } from '@slopwar/engine/data/index.ts';
import type { AbilityDef, EntityDef, ResearchDef } from '@slopwar/engine/data/types.ts';
import { h } from '../app/ui.ts';
import { icon } from './icon.ts';

/** Where names of other entities, abilities and research come from: the registered races, or a draft race. */
export interface EntityLookup {
  def: (id: string) => EntityDef | undefined;
  ability: (id: string) => AbilityDef | undefined;
  research: (id: string) => ResearchDef | undefined;
}

export const registered: EntityLookup = { def: (id) => DEFS[id], ability: (id) => ABILITY_DEFS[id], research: (id) => RESEARCH_DEFS[id] };

const GENERIC = ['gather', 'return', 'repair', 'build', 'build2'];

const dpsOf = (def: EntityDef): number => {
  if (!def.weapons?.length) return 0;
  let best = 0;
  for (const w of def.weapons) {
    const hits = w.hits ?? 1;
    const val = w.suicide ? w.dmg : (w.dmg * hits) / Math.max(0.1, w.cd);
    if (val > best) best = val;
  }
  return best;
};

const statBars = (d: EntityDef, dps: number): HTMLElement => {
  const bar = (label: string, valText: string, frac: number, cls: string) =>
    h(
      'div',
      { class: 'sbar' },
      h('span', { class: 'sbar-lbl' }, label),
      h('div', { class: 'sbar-track' }, h('i', { class: cls, style: { width: `${Math.max(4, Math.min(100, frac * 100)).toFixed(0)}%` } })),
      h('span', { class: 'sbar-val' }, valText),
    );
  return h(
    'div',
    { class: 'sbars' },
    bar('HP', d.shields ? `${d.hp}+${d.shields}` : String(d.hp), (d.hp + (d.shields ?? 0)) / (d.kind === 'building' ? 1600 : 450), 'hp'),
    bar('ARM', String(d.armor), Math.max(0.08, d.armor / 4), 'arm'),
    dps > 0 ? bar('DPS', dps.toFixed(1), dps / 45, 'dps') : null,
    d.speed ? bar('SPD', d.speed.toFixed(1), d.speed / 5, 'spd') : null,
  );
};

/** `extra` sits after what it needs and unlocks, before weapons. */
export function entityInfo(d: EntityDef, look: EntityLookup = registered, ...extra: (Node | null)[]): HTMLElement {
  const weaponsEl = d.weapons?.length
    ? h(
        'div',
        { class: 'man-section' },
        h('div', { class: 'kicker' }, 'WEAPONS'),
        ...d.weapons.map((w) =>
          h(
            'div',
            { class: 'man-row-item' },
            h('b', {}, w.name),
            h(
              'div',
              { class: 'man-chips' },
              h('span', { class: 'mchip wpn' }, icon('up_weapon', 12), `${w.dmg}${w.hits && w.hits > 1 ? `×${w.hits}` : ''}`),
              h('span', { class: 'mchip' }, ...(w.melee ? ['Melee'] : [icon('range', 12), String(w.range)])),
              h('span', { class: 'mchip' }, `${w.targets.toUpperCase()}`),
              !w.suicide ? h('span', { class: 'mchip' }, `${((w.dmg * (w.hits ?? 1)) / Math.max(0.1, w.cd)).toFixed(1)} DPS`) : h('span', { class: 'mchip bad' }, 'SUICIDE'),
              w.splash ? h('span', { class: 'mchip warn' }, 'SPLASH') : null,
              w.slow ? h('span', { class: 'mchip' }, 'SLOW') : null,
            ),
          ),
        ),
      )
    : null;

  const abList = (d.abilities ?? [])
    .map((id) => look.ability(id))
    .filter((a): a is NonNullable<typeof a> => !!a && !GENERIC.includes(a.id));

  const abilitiesEl = abList.length
    ? h(
        'div',
        { class: 'man-section' },
        h('div', { class: 'kicker' }, 'ABILITIES'),
        ...abList.map((a) =>
          h(
            'div',
            { class: 'man-row-item' },
            h('div', {},
              h('b', {}, a.name),
              h('div', { class: 'man-chips' },
                a.energy ? h('span', { class: 'mchip' }, icon('staticburst', 12), String(a.energy)) : null,
                a.cooldown ? h('span', { class: 'mchip' }, icon('clock', 12), `${a.cooldown}s`) : null,
                a.range ? h('span', { class: 'mchip' }, icon('range', 12), String(a.range)) : null,
              ),
            ),
            h('div', { class: 'muted small' }, a.desc),
          ),
        ),
      )
    : null;

  const reqNames = (d.requires ?? []).map((id) => look.def(id)?.name ?? id);
  const prodNames = (d.produces ?? []).map((id) => look.def(id)?.name ?? id);
  const resNames = (d.researches ?? []).map((id) => look.research(id)?.name ?? id);

  return h(
    'div',
    { class: 'man-inspect-info' },
    h('p', { class: 'muted small' }, d.desc),
    h(
      'div',
      { class: 'man-cost-row' },
      h('span', { class: 'cost-m' }, h('i', { class: 'ico min' }), String(d.cost.m)),
      d.cost.g ? h('span', { class: 'cost-g' }, h('i', { class: 'ico gas' }), String(d.cost.g)) : null,
      d.supply ? h('span', { class: 'cost-s' }, h('i', { class: 'ico sup' }), String(d.supply)) : null,
      d.provides ? h('span', { class: 'cost-s' }, `+${d.provides} Supply`) : null,
      h('span', { class: 'muted' }, icon('clock', 14), `${d.time}s`),
    ),
    statBars(d, dpsOf(d)),
    h(
      'div',
      { class: 'man-chips' },
      d.air ? h('span', { class: 'mchip accent' }, 'AIR') : h('span', { class: 'mchip' }, 'GROUND'),
      ...d.attrs.map((a) => h('span', { class: 'mchip' }, a.toUpperCase())),
      d.detector ? h('span', { class: 'mchip good' }, 'DETECTOR') : null,
      d.cloaked ? h('span', { class: 'mchip warn' }, 'CLOAKED') : null,
      d.openBack ? h('span', { class: 'mchip warn' }, `OPEN BACK +${Math.round(d.openBack * 100)}%`) : null,
      d.cargo ? h('span', { class: 'mchip' }, `CARGO ${d.cargo}`) : null,
    ),
    reqNames.length ? h('div', { class: 'man-link-line' }, h('span', { class: 'muted' }, 'Requires: '), reqNames.join(', ')) : null,
    prodNames.length ? h('div', { class: 'man-link-line' }, h('span', { class: 'muted' }, 'Trains: '), prodNames.join(', ')) : null,
    resNames.length ? h('div', { class: 'man-link-line' }, h('span', { class: 'muted' }, 'Research: '), resNames.join(', ')) : null,
    ...extra,
    weaponsEl,
    abilitiesEl,
  );
}
