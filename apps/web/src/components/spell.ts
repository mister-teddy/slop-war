// An ability acted out on the preview stage: its effect blocks become the events and areas a match gives
// its renderer, along the x axis from the caster at 0 to its foe, in world px.

import type { Ability, Effect, Fx, ZoneLook } from '@slopwar/api';
import { TICK_RATE, TILE } from '@slopwar/engine/constants.ts';
import { isHarmful } from '@slopwar/engine/systems/abilities.ts';
import type { GameEvent } from '@slopwar/engine/types.ts';
import type { Area } from '../render/areas.ts';

/** Long effects are cut to this many seconds. */
const LONG = 2.4;

export interface Spell {
  events: { at: number; ev: GameEvent }[];
  areas: (Area & { at: number })[];
  shots: { at: number; time: number; to: number }[];
  /** The caster appears somewhere else. */
  blink?: { at: number; x: number };
  /** The caster changes shape. */
  mode?: { at: number; to: string };
  color: Fx['color'];
  length: number;
}

/** How far away the foe stands, in tiles, so that the ability reaches it. */
export function spellReach({ range, effect }: Ability<string, string>): number {
  let reach = range ?? 0;
  const walk = (e: Effect<string>): void => {
    if (e.kind === 'line') reach ||= e.length * 0.75;
    else if ('radius' in e) reach ||= e.radius * 0.65;
    if ('effect' in e) walk(e.effect);
    if (e.kind === 'sequence') e.effects.forEach(walk);
  };
  walk(effect);
  return Math.max(1.6, Math.min(8, reach || 3));
}

export function castSpell(ability: Ability<string, string>, fx: Fx, r: number): Spell {
  const foe = spellReach(ability) * TILE;
  const spell: Spell = { events: [], areas: [], shots: [], color: fx.color, length: 0 };
  const send = (at: number, ev: GameEvent) => spell.events.push({ at, ev });
  const show = (at: number, kind: Effect<string>['kind'], x: number, radius: number, harm: boolean, cone?: { ang: number; half: number }) =>
    send(at, { k: 'effect', kind, owner: 0, fx, x, y: 0, r: radius, harm, tid: 0, ...(cone ? { cone } : {}) });
  const lay = (at: number, kind: Area['kind'], x: number, radius: number, time: number, harm: boolean, look?: ZoneLook) =>
    spell.areas.push({ at, id: spell.areas.length + 1, kind, x, y: 0, r: radius, t: 0, total: time * TICK_RATE, harm, fx, ...(look ? { zone: { look } } : {}) });

  /** Plays `e` on whoever stands at `x`; returns when it is over. */
  const run = (e: Effect<string>, at: number, x: number): number => {
    const hurts = isHarmful(e);
    const victim = 'affects' in e && (e.affects === 'allies' || !hurts) ? 0 : foe;
    switch (e.kind) {
      case 'damage':
        send(at, { k: 'hit', id: 0, fx, dmg: e.amount, x, y: 0, tid: 0, shield: false });
        return at;
      case 'heal':
        send(at, { k: 'heal', id: x ? 0 : 1, tid: 1, x: 0, y: 0, tx: x, ty: 0 });
        return at;
      case 'energy':
      case 'shields':
        show(at, 'status', x, r, hurts);
        return at;
      case 'dispel':
      case 'barrier':
      case 'status':
      case 'pull':
      case 'push':
        show(at, e.kind, x, r, hurts);
        return at;
      case 'area':
        show(at, 'area', x, e.radius * TILE, hurts);
        return run(e.effect, at, victim);
      case 'cone':
        show(at, 'cone', 0, e.radius * TILE, hurts, { ang: 0, half: ((e.arc / 2) * Math.PI) / 180 });
        return run(e.effect, at + 0.2, victim);
      case 'line':
        send(at, { k: 'beam', id: 0, fx, x: 0, y: 0, tx: e.length * TILE, ty: 0, r: (e.width / 2) * TILE, air: false });
        return run(e.effect, at, victim);
      case 'zone': {
        const time = Math.min(LONG, e.duration);
        show(at, 'zone', x, e.radius * TILE, hurts);
        lay(at, 'zone', x, e.radius * TILE, time, hurts, e.look);
        for (let t = 0; t < time; t += e.every ?? 0.5) run(e.effect, at + t, victim);
        return at + time;
      }
      case 'wall':
        show(at, 'wall', x, e.radius * TILE, false);
        lay(at, 'wall', x, e.radius * TILE, Math.min(LONG, e.duration), false);
        return at + Math.min(LONG, e.duration);
      case 'delay': {
        const time = Math.min(LONG, e.seconds);
        lay(at, 'marker', x, e.effect.kind === 'area' ? e.effect.radius * TILE : r, time, hurts);
        return run(e.effect, at + time, x);
      }
      case 'projectile': {
        const time = Math.max(0.15, x / TILE / e.speed);
        spell.shots.push({ at, time, to: x });
        return run(e.effect, at + time, x);
      }
      case 'channel': {
        const time = Math.min(LONG, e.duration);
        for (let t = 0; t < time; t += e.every) {
          send(at + t, { k: 'beam', id: 0, fx, x: 0, y: 0, tx: x, ty: 0, r: 0, air: false });
          run(e.effect, at + t, x);
        }
        return at + time;
      }
      case 'sequence':
        return Math.max(...e.effects.map((one) => run(one, at, x)));
      case 'summon':
        for (let i = 0; i < Math.min(5, e.count); i++) show(at + i * 0.08, 'summon', (x || foe / 2) + (i - (Math.min(5, e.count) - 1) / 2) * TILE * 0.7, TILE, false);
        return at + 0.4;
      case 'blink': {
        const to = Math.min(e.distance * TILE, foe - r * 2);
        show(at, 'summon', 0, r * 2, false);
        show(at, 'summon', to, r * 2, false);
        send(at, { k: 'beam', id: 0, fx, x: 0, y: 0, tx: to, ty: 0, r: 0, air: false });
        spell.blink = { at, x: to };
        return at + 0.6;
      }
      case 'reveal':
        show(at, 'reveal', x, e.radius * TILE, false);
        lay(at, 'reveal', x, e.radius * TILE, Math.min(LONG, e.duration), false);
        return at + Math.min(LONG, e.duration);
      case 'mode':
        spell.mode = { at, to: e.to };
        show(at, 'summon', 0, r * 2, false);
        return at + 1.2;
    }
  };

  const at = ability.target === 'self' || ability.target === 'ally' ? 0 : isHarmful(ability.effect) ? foe : foe / 2;
  spell.length = run(ability.effect, 0.25, at) + 0.8;
  return spell;
}
