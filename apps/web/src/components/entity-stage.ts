// The preview of a unit or building, shared by the Wiki and the Editor: a unit walks past a stone per
// tile at its speed, then (like an armed building) shoots a dummy at its weapon range and cooldown, with
// rings, bars and pips drawn to scale from the same numbers the game uses. Whatever was just edited glows.
// The buttons under it play one sound each while the stage acts it out.

import { shapeReach, type BuildingDef, type Drawing, type Footprint, type RaceFx, type Sound, type UnitDef } from '@slopwar/api';
import { FRONT, type Tones } from '@slopwar/api/kit';
import { TICK_RATE, TILE } from '@slopwar/engine/constants.ts';
import { SIZE_RADIUS } from '@slopwar/engine/data/adapter.ts';
import type { App } from '../app/app.ts';
import { pose } from '@slopwar/render';
import { h } from '../app/ui.ts';
import { drawAreaAbove, drawAreaGround } from '../render/areas.ts';
import { Effects, type Scene } from '../render/effects.ts';
import { LAND, floating, motes } from './battlefield.ts';
import { pop, smooth, spark, stand } from './cast.ts';
import { icon } from './icon.ts';
import { INK, picture } from './picture.ts';
import { STEEL, WOOD, layer, put } from './places.ts';
import { castSpell, spellReach, type Spell } from './spell.ts';
import { stageTeam } from './team-picker.ts';

export type StageDef = UnitDef | BuildingDef;

const FOOTPRINT_TILES: Record<Footprint, number> = { small: 2, medium: 3, large: 5 };

const WALK = 2;
const DUMMY_HP = 200;
const DUMMY_ARMOR = 1;
const MAX_SHOTS = 6;
const PAUSE = 1.4;
/** Seconds the unit takes to say it is ready, and to fall. */
const READY = 0.9;
const DEATH = 2;
const STRAW: Tones = ['#ffe3a0', '#b0762f'];

/** The first area radius anywhere in an ability, in tiles. */
const areaOf = (v: unknown): number | null => {
  if (!v || typeof v !== 'object') return null;
  for (const [k, x] of Object.entries(v)) {
    if (k === 'radius' && typeof x === 'number') return x;
    const r = areaOf(x);
    if (r) return r;
  }
  return null;
};

/** What a stage element shows, so an edit to it can light it up. */
export type StageKey = 'hp' | 'shields' | 'armor' | 'speed' | 'sight' | 'size' | 'supply' | 'range' | 'damage' | 'cooldown' | 'splash' | 'abilities';

/** The stage element an edited path belongs to. */
export const stageKeyOf = (path: string): StageKey | null => {
  const [top, , leaf] = path.split('.');
  if (top === 'weapons') return leaf === 'range' || leaf === 'damage' || leaf === 'cooldown' || leaf === 'splash' ? leaf : leaf === 'bonus' || leaf === 'hits' ? 'damage' : null;
  if (top === 'abilities' || top === 'aura' || top === 'field' || top === 'spread') return 'abilities';
  if (top === 'footprint') return 'size';
  if (top === 'cargo') return 'supply';
  const keys: readonly string[] = ['hp', 'shields', 'armor', 'speed', 'sight', 'size', 'supply'];
  return top && keys.includes(top) ? (top as StageKey) : null;
};

/** The straw target: in a steel pot and breastplate when the weapon is good against armor. */
const dummy = (armored: boolean): Drawing =>
  layer((v) => {
    v.cyl([0, 0, 0], [0, 0, 0.08], 0.34, WOOD);
    v.limb([0, 0, 0.1], [0, 0, 1.4], 0.06, WOOD, { near: 1 });
    v.limb([-0.6, 0, 1.02], [0.6, 0, 1.02], 0.07, WOOD, { near: 2 });
    for (const x of [-0.6, 0.6]) v.mass([{ at: [x, 0, 1.02], r: 0.12 }], STRAW, { near: 2.1 });
    v.lathe([0, 0, 0.42], [0, 0, 0.78], [[0, 0.24], [0.4, 0.36], [0.8, 0.33], [1, 0.16]], armored ? STEEL : STRAW, { near: 3 });
    for (const [r, fill] of [[0.25, '#fff6e6'], [0.17, '#e8473f'], [0.08, '#fff6e6']] as const) v.disc([0, 0.36, 0.78], FRONT, r, fill, { near: 3.1 });
    v.mass([{ at: [0, 0, 1.42], r: 0.25 }], STRAW, { near: 4 });
    for (const x of [-0.09, 0.09]) v.disc([x, 0.24, 1.42], FRONT, 0.035, '#15101f', { near: 4.1 });
    if (armored) v.lathe([0, 0, 1.5], [0, 0, 0.22], [[0, 0.29], [0.6, 0.24], [1, 0.05]], STEEL, { near: 4.2 });
  });
const DUMMIES = { plain: dummy(false), armored: dummy(true) };

/** The ground is seen from above at an angle, so its circles are this flat. */
const FLAT = 0.42;
const GROUND = 'skyreef-drift';

/** What the stage acts out instead of its round, `t` seconds in. */
type Act = { t: number } & ({ kind: 'ready' } | { kind: 'death'; effects: Effects } | { kind: 'ability'; reach: number; spell: Spell; effects: Effects });
/** Effects look up who they happen to; on the stage they only need to know where. */
const NOBODY: Scene = { get: () => undefined, byId: new Map(), players: [] };

const walkTime = (u: StageDef): number => ('footprint' in u ? 0 : Math.min(6, WALK / Math.max(u.speed, 0.1)));
/** Px of one unit of its art in the world. */
export const radiusOf = (u: StageDef): number => ('footprint' in u ? (FOOTPRINT_TILES[u.footprint] * TILE) / 2 : SIZE_RADIUS[u.size]);

function drawStage(c: CanvasRenderingContext2D, w: number, h: number, u: StageDef, t: number, round: number, act: Act | null, team: string, glow: (k: StageKey) => number): void {
  const unit = 'footprint' in u ? null : u;
  const tiles = (radiusOf(u) / TILE) * 2;
  const walk = unit ? WALK : 0;
  const cast = act?.kind === 'ability' ? act : null;
  const wp = u.weapons?.[0];
  const range = cast ? cast.reach : wp ? Math.max(wp.range, 0.6) : 0;
  const ppt = Math.max(8, Math.min(48, (w * 0.72) / (walk + range || 1), (h * 0.36) / tiles));
  const y = h * LAND.y;
  const r = (tiles / 2) * ppt;
  /** The art stays readable at any scale; the ring at its feet keeps the true size. */
  const tall = unit ? (unit.air ? 1.6 : 0.2) + Math.max(...pose(u.art, 0).drawing.parts.map(shapeReach)) * (u.art.scale ?? 1) : 1.75;
  const art = Math.min(Math.max(h * 0.14, r), (y - 34) / tall);
  const reach = range ? Math.max(range * ppt, art + h * 0.1) : 0;
  const x0 = (w - walk * ppt - reach) / 2;
  const stop = x0 + walk * ppt;
  const dx = stop + reach;
  const lit = (k: StageKey, a: number) => Math.min(1, a + glow(k) * 0.8);

  const walkT = walkTime(u);
  const bonus = wp?.bonus ? Object.entries(wp.bonus)[0] : undefined;
  const perShot = wp ? Math.max(0.5, wp.damage + (bonus?.[1] ?? 0) - DUMMY_ARMOR) * (wp.hits ?? 1) : 0;
  const shots = wp ? Math.min(MAX_SHOTS, Math.ceil(DUMMY_HP / perShot)) : 0;
  const attackT = wp ? shots * wp.cooldown : 0;
  const loop = walkT + attackT + PAUSE;
  /** An act starts where the walk ends. */
  const tm = act ? walkT : round % loop;
  const home = x0 + Math.min(1, walkT ? tm / walkT : 1) * walk * ppt;
  /** Screen px for a world px, stretched like the dummy's distance. */
  const k = cast ? reach / (range * TILE) : ppt / TILE;
  const ux = home + (cast?.spell.blink && cast.t > cast.spell.blink.at ? cast.spell.blink.x * k : 0);
  const travel = wp && wp.range > 1 ? wp.range / Math.max(wp.projectile?.speed ?? 14, 1) : 0.12;
  /** Both spring up when a round starts and duck away when it ends; a building stays. */
  const here = act ? 1 : unit ? pop(tm / 0.4) * (1 - smooth((tm - loop + 0.25) / 0.25)) : 1;

  const ring = (x: number, rad: number, color: string, alpha: number, width: number, dash: number[] = []) => {
    c.globalAlpha = Math.max(0, alpha);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.setLineDash(dash);
    c.lineDashOffset = -t * 10;
    c.beginPath();
    c.ellipse(x, y, rad, rad * FLAT, 0, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.globalAlpha = 1;
  };

  // a stone at every tile: speed reads as stones passed per second
  for (let i = 0; i <= walk + range; i++) {
    c.globalAlpha = lit('speed', 0.4);
    c.fillStyle = '#fff';
    c.beginPath();
    c.ellipse(x0 + i * ppt, y + art * 0.55, 3.5, 2, 0, 0, Math.PI * 2);
    c.fill();
  }
  if (unit) ring(ux, unit.sight * ppt, '#cfe4ff', lit('sight', 0.2), 2, [2, 9]);
  if (wp && !cast) ring(ux, range * ppt, '#ffc74d', lit('range', 0.75), 2.5 + glow('range') * 2, [10, 7]);
  if (wp?.minRange && !cast) ring(ux, wp.minRange * ppt, '#ff6a5e', 0.6, 2, [3, 6]);
  ring(ux, r, team, lit('size', 0.8) * here, 2.5 + glow('size') * 2);

  // ability, aura or field area, cast in the pause
  const area = unit ? (unit.abilities ? areaOf(Object.values(unit.abilities)[0]) : areaOf(unit.aura)) : (u as BuildingDef).field ?? (u as BuildingDef).spread ?? areaOf((u as BuildingDef).aura);
  const pause = act ? 0 : (tm - walkT - attackT) / PAUSE;
  if (area && pause > 0) {
    ring(ux, area * ppt * pop(pause * 2.2), '#c792ea', lit('abilities', 0.9) * (1 - pause), 4);
    ring(ux, area * ppt * pop(pause * 2.2 - 0.2), '#fff', 0.6 * (1 - pause), 2);
  }
  if (act?.kind === 'ready') ring(ux, r * (1 + 0.5 * pop(act.t * 2)), '#fff', 1 - act.t / READY, 3);

  /** Runs `paint` in world px around the caster, on the ground as the stage sees it. */
  const ground = (paint: (px: number) => void) => {
    c.save();
    c.translate(home, y);
    c.scale(k, k * FLAT);
    paint(1 / k);
    c.restore();
  };
  const areas = cast ? cast.spell.areas.filter((a) => cast.t >= a.at).map((a) => ({ ...a, t: a.total - (cast.t - a.at) * TICK_RATE })).filter((a) => a.t > 0) : [];
  if (cast) ground((px) => areas.forEach((a) => drawAreaGround(c, a, t, px)));

  if (range) {
    const landed = act || !wp ? 0 : Math.max(0, Math.min(shots, Math.floor((tm - walkT - travel) / wp.cooldown) + 1));
    const hurt = Math.max(0, DUMMY_HP - landed * perShot);
    const since = wp ? tm - walkT - travel - (landed - 1) * wp.cooldown : 0;
    const lean = !landed ? 0 : hurt ? 0.4 * Math.exp(-5 * since) * Math.cos(since * 17) : 1.4 * pop(since / 0.5);
    const size = h * 0.17 * here;
    c.save();
    c.translate(dx, y);
    c.rotate(lean);
    put(c, bonus?.[0] === 'armored' ? DUMMIES.armored : DUMMIES.plain, t, 0, size * -0.4, size);
    c.restore();
    if (hurt && here > 0.9) bar(c, dx - 20, y - h * 0.27, 40, hurt / DUMMY_HP, '#ff6a5e', 0);
    if (bonus && bonus[0] !== 'armored' && hurt) label(c, bonus[0], dx, y + h * 0.09, 11, '#ffc74d');
  }

  const sinceShot = !act && wp && tm >= walkT && tm < walkT + attackT ? (tm - walkT) % wp.cooldown : 99;
  const casting = cast && cast.t < 0.5;
  const anim = act?.kind === 'death' ? 'death' : casting ? 'attack' : tm < walkT ? 'move' : sinceShot < 0.4 ? 'attack' : 'idle';
  const mode = cast?.spell.mode && cast.t > cast.spell.mode.at ? unit?.modes?.[cast.spell.mode.to] : undefined;
  c.globalAlpha = unit?.cloaked ? 0.45 : 1;
  // without a death clip it is simply gone
  if (act?.kind !== 'death' || act.t < 0.35 || pose(u.art, 0).drawing.anim?.death?.length)
    stand(c, ux, y, {
      def: { sprite: mode?.art ?? u.art, air: mode?.air ?? !!unit?.air },
      size: art * here,
      team,
      facing: 0,
      anim,
      time: act?.kind === 'death' ? act.t : casting ? cast.t : anim === 'attack' ? sinceShot : t,
      lift: act?.kind === 'ready' ? Math.abs(Math.sin((act.t / READY) * Math.PI * 2)) * (1 - act.t / READY) * art * 0.7 : 0,
    });
  c.globalAlpha = 1;

  const lift = unit?.air ? art * 1.1 : 0;
  /** A shot `f` of its way to `hx`. */
  const shot = (hx: number, f: number, color = '#ffd27a') => {
    const [sx, sy, hy] = [ux + art * 0.7, y - art * 0.6 - lift, y - h * 0.13];
    for (const [late, size] of [[0.14, 2], [0.07, 3], [0, 4.5]] as const) {
      const g = Math.max(0, f - late);
      c.fillStyle = color;
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(sx + (hx - sx) * g, sy + (hy - sy) * g - Math.sin(Math.PI * g) * h * 0.05, size, 0, Math.PI * 2);
      c.fill();
      if (!late) c.stroke();
    }
  };
  for (const s of cast?.spell.shots ?? []) {
    const f = (cast!.t - s.at) / s.time;
    if (f >= 0 && f < 1) shot(home + s.to * k, f, cast!.spell.color);
  }
  if (act && act.kind !== 'ready')
    ground(() => {
      areas.forEach((a) => drawAreaAbove(c, a, t, undefined));
      act.effects.draw(c, false);
    });
  for (let i = 0; !act && wp && i < shots; i++) {
    const since = tm - walkT - i * wp.cooldown;
    if (since < 0) break;
    const [hx, hy] = [dx, y - h * 0.13];
    if (since < travel && wp.range > 1) shot(hx, since / travel, wp.fx?.color);
    const f = (since - travel) / 0.7;
    if (f < 0 || f >= 1) continue;
    if (wp.splash) ring(dx, wp.splash.radius * ppt * (0.6 + 0.4 * f), '#ff9a4d', lit('splash', 0.9) * (1 - f), 3);
    spark(c, hx, hy, h * 0.11, f * 2);
    label(c, String(Math.round(perShot * 10) / 10), hx, y - h * 0.31 - pop(f * 2) * h * 0.07, 16 + glow('damage') * 6, bonus ? '#ffc74d' : '#fff');
  }

  if (act?.kind === 'death') return;

  // garrison slots or supply, then health and shields with the armor beside them
  const pips = unit ? unit.supply : u.cargo ?? 0;
  for (let i = 0; i < pips; i++) {
    c.globalAlpha = lit('supply', 0.85);
    c.fillStyle = '#5bea78';
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(ux + (i - (pips - 1) / 2) * 10, y + art * 0.55 + 12, 3.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
  c.globalAlpha = 1;
  const top = y - art * tall - 8;
  const len = (v: number) => Math.max(18, Math.min(90, 14 + Math.sqrt(v) * 4));
  const hpW = len(u.hp);
  for (const [v, color, k, up] of [[u.hp, '#5bea78', 'hp', 0], [u.shields ?? 0, '#62d4ff', 'shields', 11]] as const) {
    if (!v) continue;
    bar(c, ux - len(v) / 2, top - up, len(v), 1, color, glow(k));
    label(c, String(v), ux + len(v) / 2 + 5, top - up + 4, 12, color, 'left');
  }
  const [ax, ay] = [ux - hpW / 2 - 14, top + 3];
  c.fillStyle = glow('armor') ? '#fff' : '#aebbd6';
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(ax, ay + 10);
  c.quadraticCurveTo(ax - 10, ay + 5, ax - 9, ay - 8);
  c.quadraticCurveTo(ax, ay - 7, ax, ay - 11);
  c.quadraticCurveTo(ax, ay - 7, ax + 9, ay - 8);
  c.quadraticCurveTo(ax + 10, ay + 5, ax, ay + 10);
  c.fill();
  c.stroke();
  label(c, String(u.armor), ax, ay - 1, 11, '#fff');
}

function bar(c: CanvasRenderingContext2D, x: number, y: number, w: number, f: number, color: string, glow: number): void {
  for (const [pad, of, fill] of [[glow * 4, 1, '#fff'], [0, 1, INK], [-2, f, color]] as const) {
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(x - pad, y - pad, (w + pad * 2) * of, 8 + pad * 2, 4);
    c.fill();
  }
}

function label(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center'): void {
  c.font = `700 ${size}px 'Chakra Petch', sans-serif`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = 4;
  c.strokeStyle = INK;
  c.strokeText(text, x, y);
  c.fillStyle = color;
  c.fillText(text, x, y);
}

/**
 * A self-animating stage with a button per sound of the def, which it also acts out; `def` is read every frame so
 * edits show live, and it stops once it leaves the page. `fx` is what the race's effects are made of.
 */
export function entityStage(app: App, def: () => StageDef | undefined, fx: () => Required<RaceFx>, glow: (k: StageKey) => number = () => 0): HTMLElement {
  const land = floating();
  /** When the round now playing began, in stage time. */
  let from = 0;
  let now = 0;
  /** `start` is set by the first frame, which can come late while the page is busy. */
  let act: { start?: number; length: number; button: HTMLElement; draw?: (t: number, dt: number) => Act } | null = null;
  /** Back to the round, from its start unless it was playing all along. */
  const stop = () => {
    act?.button.classList.remove('on');
    if (act?.draw) from = now;
    act = null;
  };
  const canvas = picture('stage-canvas', (c, w, ht, t) => {
    const dt = Math.min(0.05, t - now);
    now = t;
    land(c, GROUND, w, ht);
    motes(c, GROUND, w, ht, t);
    const d = def();
    if (!d) return;
    if (act && act.start === undefined) {
      act.start = t;
      // an attack is the usual round from its first shot
      if (!act.draw) from = t - walkTime(d);
    }
    const acted = t - (act?.start ?? t);
    if (act && acted > act.length) stop();
    try {
      drawStage(c, w, ht, d, t, t - from, act?.draw?.(acted, dt) ?? null, stageTeam(), glow);
    } catch {
      /* def mid-edit */
    }
  });

  const play = (button: HTMLElement, sound: Sound, start: (d: StageDef) => Pick<NonNullable<typeof act>, 'length' | 'draw'>) => {
    void app.audio.preview(sound);
    const d = def();
    if (!d) return;
    stop();
    act = { button, ...start(d) };
    button.classList.add('on');
  };
  const button = (label: string, sound: Sound | undefined, start: (d: StageDef) => Pick<NonNullable<typeof act>, 'length' | 'draw'>) => {
    if (!sound) return [];
    const el: HTMLElement = h('button', { type: 'button', class: 'chip-btn', onclick: () => play(el, sound, start) }, icon('play', 12), label);
    return [el];
  };

  const first = def();
  const snd = first?.sound;
  const abilityOf = (d: StageDef | undefined, id: string) => (d && 'abilities' in d ? d.abilities?.[id] : undefined);
  return h(
    'div',
    { class: 'stage' },
    canvas,
    h(
      'div',
      { class: 'stage-sounds' },
      ...button('Ready', snd?.ready, () => ({ length: READY, draw: (t) => ({ kind: 'ready', t }) })),
      ...button('Attack', snd?.attack, (d) => ({ length: d.weapons?.[0]?.cooldown ?? 0 })),
      ...button('Death', snd?.death, (d) => {
        const effects = new Effects();
        const unit = 'footprint' in d ? undefined : d;
        effects.fall(fx().death, !!unit?.attributes.includes('mech'), { x: 0, y: 0, r: radiusOf(d), air: !!unit?.air, building: !unit }, radiusOf(d));
        return {
          length: DEATH,
          draw: (t, dt) => {
            effects.update(dt);
            return { kind: 'death', t, effects };
          },
        };
      }),
      ...Object.entries(snd?.ability ?? {}).flatMap(([id, sound]) =>
        button(abilityOf(first, id)?.name ?? id, sound, (d) => {
          const ability = abilityOf(d, id);
          if (!ability) return { length: 0 };
          const spell = castSpell(ability, ability.fx ?? fx().cast, radiusOf(d));
          const effects = new Effects();
          effects.lowFx = app.settings.lowFx;
          const due = [...spell.events].sort((a, b) => a.at - b.at);
          return {
            length: spell.length,
            draw: (t, dt) => {
              while (due[0] && due[0].at <= t) effects.onEvents([due.shift()!.ev], NOBODY);
              effects.update(dt);
              return { kind: 'ability', t, reach: spellReach(ability), spell, effects };
            },
          };
        }),
      ),
    ),
  );
}
