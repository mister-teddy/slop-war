// Slop War gallery: every race in races/*, every unit and building, drawn and voiced by
// @slopwar/render and priced by the checker's pricing model.
import { BUILDING_COST, K_VALUE_PER_SUPPLY, TECH_COST, priceDefense, priceRace, type Price } from './pricing.ts';
import type { BuildingDef, Effect, RaceDef, Sound, Sounds, Sprite, UnitDef } from '@slopwar/api';
import { drawSprite, playSound } from '@slopwar/render';
import { abilityMeta, effectText, n, weaponMeta } from './format.ts';

type Anim = 'idle' | 'move' | 'attack';

// ---- data --------------------------------------------------------------------------
const modules = import.meta.glob<RaceDef>(['../../../races/*/index.ts', '../../../users/*/races/*/index.ts'], { eager: true, import: 'default' });
const races: RaceDef[] = Object.values(modules).filter((r) => r && r.id).sort((a, b) => a.name.localeCompare(b.name));

// ---- page state ----------------------------------------------------------------------
const TEAM_PRESETS = ['#3b82f6', '#ef4444', '#22c55e', '#eab308', '#a855f7', '#f97316', '#14b8a6', '#ec4899'];
const state = {
  team: TEAM_PRESETS[0]!,
  spin: true,
  guides: true,
  paused: false,
  race: '',
};
try {
  const saved = localStorage.getItem('slopwar.gallery.team');
  if (saved && /^#[0-9a-f]{6}$/i.test(saved)) state.team = saved;
} catch { /* storage unavailable: defaults are fine */ }

// ---- tiny DOM helper -------------------------------------------------------------------
type Child = Node | string | number | false | null | undefined;
function h<K extends keyof HTMLElementTagNameMap>(
  tag: K, attrs: Record<string, string | boolean | ((e: Event) => void)> = {}, ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (typeof v === 'function') el.addEventListener(k.replace(/^on/, ''), v);
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false) el.setAttribute(k, v);
  }
  for (const c of children) if (c !== false && c != null) el.append(typeof c === 'number' ? String(c) : c);
  return el;
}

// ---- audio -----------------------------------------------------------------------------
let audio: AudioContext | undefined;
function play(sound: Sound, from: Element): void {
  audio ??= new AudioContext();
  if (audio.state === 'suspended') void audio.resume();
  const r = from.getBoundingClientRect();
  const pan = ((r.left + r.width / 2) / Math.max(1, window.innerWidth)) * 2 - 1;
  playSound(audio, sound, { gain: 0.8, pan: pan * 0.6 });
}

// ---- canvases ----------------------------------------------------------------------------
interface Stage {
  canvas: HTMLCanvasElement;
  sprite: Sprite;
  kind: 'unit' | 'building';
  anim: Anim;
  visible: boolean;
}
const stages = new Set<Stage>();
const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const s = (e.target as HTMLCanvasElement & { stage?: Stage }).stage;
    if (s) s.visible = e.isIntersecting;
  }
}, { rootMargin: '100px' });

/** Furthest extent of a sprite (after its scale), for fitting it in the canvas. */
const EXTENT = 1.75;

function drawStage(s: Stage, time: number): void {
  const { canvas } = s;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const hgt = canvas.clientHeight;
  if (!w || !hgt) return;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(hgt * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(hgt * dpr);
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, hgt);
  const radius = Math.min(w, hgt) / 2 / EXTENT;
  const cx = w / 2;
  const cy = hgt / 2;
  if (state.guides) {
    ctx.save();
    ctx.strokeStyle = '#ffffff2a';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    if (s.kind === 'unit') ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    else ctx.rect(cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff12';
    ctx.beginPath();
    ctx.rect(cx - radius * 1.6, cy - radius * 1.6, radius * 3.2, radius * 3.2);
    ctx.stroke();
    ctx.restore();
  }
  const facing = s.kind === 'unit' && state.spin ? (time * 0.5) % (Math.PI * 2) : undefined;
  drawSprite(ctx, s.sprite, { x: cx, y: cy, radius, team: state.team, anim: s.anim, time, ...(facing !== undefined ? { facing } : {}) });
}

let frozenAt = 0;
function frame(now: number): void {
  const time = state.paused ? frozenAt : now / 1000;
  if (!state.paused) frozenAt = time;
  for (const s of stages) if (s.visible) drawStage(s, time);
  requestAnimationFrame(frame);
}

function stage(sprite: Sprite, kind: Stage['kind'], badges: string[]): HTMLElement {
  const canvas = h('canvas', { role: 'img', 'aria-label': 'sprite' });
  const s: Stage = { canvas, sprite, kind, anim: 'idle', visible: false };
  (canvas as HTMLCanvasElement & { stage?: Stage }).stage = s;
  stages.add(s);
  io.observe(canvas);
  const buttons = (['idle', 'move', 'attack'] as const).map((a) => {
    const has = !!sprite.anim?.[a]?.length;
    const b = h('button', {
      type: 'button', 'aria-pressed': String(a === 'idle'), disabled: !has && a !== 'idle',
      title: has ? `Play the ${a} animation` : `No ${a} animation`,
      onclick: () => {
        s.anim = a;
        for (const x of buttons) x.setAttribute('aria-pressed', String(x === b));
      },
    }, a);
    return b;
  });
  return h('div', { class: 'stage' },
    canvas,
    h('div', { class: 'badges' }, ...badges.map((t) => h('span', { class: 'badge' }, t))),
    h('div', { class: 'anims' }, ...buttons),
  );
}

// ---- cards -------------------------------------------------------------------------------
function stat(label: string, value: Child): HTMLElement {
  return h('div', {}, h('dt', {}, label), h('dd', {}, value));
}

function soundButtons(sound: Sounds | undefined, abilityNames: Record<string, string>): HTMLElement | false {
  if (!sound) return false;
  const entries: [string, Sound][] = [];
  if (sound.ready) entries.push(['ready', sound.ready]);
  if (sound.attack) entries.push(['attack', sound.attack]);
  if (sound.death) entries.push(['death', sound.death]);
  for (const [id, snd] of Object.entries(sound.ability ?? {})) entries.push([abilityNames[id] ?? id, snd]);
  if (!entries.length) return false;
  const wrap = h('div', { class: 'sounds' });
  for (const [label, snd] of entries) {
    wrap.append(h('button', { type: 'button', title: `Play ${label} sound`, onclick: (e) => play(snd, e.currentTarget as Element) }, label));
  }
  return h('div', {}, h('div', { class: 'label' }, 'Sounds'), wrap);
}

function artFoot(sprite: Sprite): HTMLElement {
  const anims = (['idle', 'move', 'attack'] as const).filter((a) => sprite.anim?.[a]?.length);
  return h('div', { class: 'foot' },
    `${sprite.parts.length} shapes${sprite.scale && sprite.scale !== 1 ? `, scale ${n(sprite.scale)}` : ''}` +
    ` · ${anims.length ? `anims: ${anims.join(', ')}` : 'no animation'}`);
}

function weaponsList(weapons: UnitDef['weapons']): HTMLElement | false {
  if (!weapons?.length) return false;
  return h('div', {}, h('div', { class: 'label' }, 'Weapons'),
    h('ul', { class: 'list' }, ...weapons.map((w) =>
      h('li', {}, h('div', { class: 'name' }, w.name), h('div', { class: 'meta' }, weaponMeta(w))))));
}

function priceBox(parts: Child[], note?: string, budget?: number): HTMLElement {
  const box = h('div', { class: 'price' }, ...parts);
  if (budget !== undefined) {
    const bar = h('div', { class: `budget${budget > 0.9 ? ' tight' : ''}`, title: `${Math.round(budget * 100)} % of the supply budget` });
    bar.append(h('i', { style: `width:${Math.min(100, budget * 100).toFixed(1)}%` }));
    box.append(bar);
  }
  if (note) box.append(h('span', { class: 'note' }, note));
  return box;
}
const cost = (m: number, g: number, t: number): Child[] => [
  h('span', { class: 'm' }, `${m} minerals`), h('span', { class: 'g' }, `${g} gas`), h('span', { class: 't' }, `${t} s`),
];

function summonedUnits(race: RaceDef): Set<string> {
  const out = new Set<string>();
  const walk = (e: Effect<string>): void => {
    switch (e.kind) {
      case 'summon': out.add(e.unit); break;
      case 'area': case 'delay': case 'projectile': case 'channel': walk(e.effect); break;
      case 'sequence': e.effects.forEach(walk); break;
      default: break;
    }
  };
  for (const u of Object.values<UnitDef>(race.units)) for (const a of Object.values(u.abilities ?? {})) walk(a.effect as Effect<string>);
  return out;
}

function unitCard(race: RaceDef, id: string, u: UnitDef, price: Price | undefined, summoned: boolean): HTMLElement {
  const badges = [`T${u.tier}`, u.air ? 'air' : 'ground', u.size];
  if (u.worker) badges.push('worker');
  if (u.limit) badges.push(`limit ${u.limit}`);
  const abilityNames = Object.fromEntries(Object.entries(u.abilities ?? {}).map(([k, a]) => [k, a.name]));

  let priceEl: HTMLElement | false = false;
  if (price) {
    let note: string | undefined;
    let budget: number | undefined;
    if (u.worker) note = 'Worker: fixed price.';
    else if (summoned && !u.from && !u.morphFrom && !u.mergeFrom) note = `Summon-only: no supply; its value (${Math.round(price.full)}) is paid by the summoning ability.`;
    else {
      const max = K_VALUE_PER_SUPPLY * u.supply;
      budget = price.full / max;
      note = `Strength ${Math.round(price.full)} of ${Math.round(max)} budget (${u.supply} supply).`;
      if (u.morphFrom) note += ` Morph from ${u.morphFrom}: pays the difference.`;
      if (u.mergeFrom) note += ` Merge from ${u.mergeFrom.join(' + ')}: pays the difference.`;
    }
    priceEl = priceBox(cost(price.minerals, price.gas, price.time), note, budget);
  }

  const origin = u.mergeFrom ? `merges from ${u.mergeFrom.join(' + ')}` : u.morphFrom ? `morphs from ${u.morphFrom}` : u.from ? `from ${u.from}` : race.mechanics.production === 'eggs' ? 'hatches from eggs' : 'summoned';
  const stats = h('dl', { class: 'stats' },
    stat('Supply', n(u.supply)),
    stat('HP', u.shields ? `${u.hp} + ${u.shields} sh` : u.hp),
    stat('Armor', u.armor),
    stat('Speed', n(u.speed)),
    stat('Sight', n(u.sight)),
    stat('Size', u.size),
    stat('Air', u.air ? 'yes' : 'no'),
    u.energy && stat('Energy', `${u.energy.start} / ${u.energy.max}`),
    u.cargo && stat('Cargo', u.cargo),
    (u.detector || u.cloaked) && stat('Special', [u.detector && 'detector', u.cloaked && 'cloaked'].filter(Boolean).join(', ')),
    stat('Gas share', u.gas ?? 'normal'),
  );

  const abilities = Object.entries(u.abilities ?? {});
  const modes = Object.entries(u.modes ?? {});
  return h('article', { class: 'card', id: `${race.id}-${id}` },
    stage(u.art, 'unit', badges),
    h('div', { class: 'body' },
      h('div', { class: 'title' }, h('h4', {}, u.name), h('code', {}, id)),
      h('p', { class: 'desc' }, u.desc),
      priceEl,
      stats,
      h('div', { class: 'foot' }, `${origin}${u.requires?.length ? ` · requires ${u.requires.join(', ')}` : ''} · ${u.attributes.join(', ')}`),
      weaponsList(u.weapons),
      abilities.length > 0 && h('div', {}, h('div', { class: 'label' }, 'Abilities'),
        h('ul', { class: 'list' }, ...abilities.map(([, a]) => h('li', {},
          h('div', { class: 'name' }, a.name),
          h('div', { class: 'text' }, a.desc),
          h('div', { class: 'meta' }, abilityMeta(a)),
          h('div', { class: 'meta' }, effectText(a.effect as Effect<string>)),
        )))),
      modes.length > 0 && h('div', {}, h('div', { class: 'label' }, 'Modes'),
        h('ul', { class: 'list' }, ...modes.map(([, m]) => h('li', {},
          h('div', { class: 'name' }, m.name),
          h('div', { class: 'meta' }, [
            `${n(m.switchTime)} s to switch`,
            m.speed !== undefined && `speed ${n(m.speed)}`,
            m.armor !== undefined && `armor ${m.armor}`,
            m.air !== undefined && (m.air ? 'flies' : 'lands'),
            m.hidden && 'hidden',
          ].filter(Boolean).join(' · ')),
          ...(m.weapons ?? []).map((w) => h('div', { class: 'meta' }, `${w.name}: ${weaponMeta(w)}`)),
        )))),
      soundButtons(u.sound, abilityNames),
      artFoot(u.art),
    ),
  );
}

function buildingCard(race: RaceDef, id: string, b: BuildingDef): HTMLElement {
  const badges: string[] = [b.role, b.footprint];
  if (b.techLevel) badges.push(`tech ${b.techLevel}`);
  if (id === race.townhall) badges.push('townhall');

  let priceEl: HTMLElement;
  if (b.role === 'defense') {
    const p = priceDefense(b);
    priceEl = priceBox(cost(p.minerals, p.gas, p.time), `Defense: priced from its stats (value ${Math.round(p.value)}).`);
  } else if (b.role === 'tech') {
    const c = b.techLevel ? TECH_COST[b.techLevel] : undefined;
    priceEl = c ? priceBox(cost(c.minerals, c.gas, c.time), `Fixed engine cost of tech level ${b.techLevel}.`)
      : priceBox([h('span', {}, 'tech building without techLevel')]);
  } else {
    const c = BUILDING_COST[b.role];
    priceEl = priceBox(cost(c.minerals, c.gas, c.time), `Fixed engine cost (${b.role})${c.supply ? `; provides ${c.supply} supply` : ''}.`);
  }

  const stats = h('dl', { class: 'stats' },
    stat('Role', b.role),
    stat('Footprint', `${b.footprint} (${{ small: '2×2', medium: '3×3', large: '5×5' }[b.footprint]})`),
    stat('HP', b.shields ? `${b.hp} + ${b.shields} sh` : b.hp),
    stat('Armor', b.armor),
    b.field !== undefined && stat('Field', n(b.field)),
    b.spread !== undefined && stat('Spread', n(b.spread)),
    b.cargo !== undefined && stat('Garrison', b.cargo),
    b.detector && stat('Detector', 'yes'),
  );
  const links = [
    b.upgradeOf && `upgrade of ${b.upgradeOf}`,
    b.requires?.length && `requires ${b.requires.join(', ')}`,
    b.trains?.length && `trains ${b.trains.join(', ')}`,
  ].filter(Boolean).join(' · ');
  return h('article', { class: 'card', id: `${race.id}-${id}` },
    stage(b.art, 'building', badges),
    h('div', { class: 'body' },
      h('div', { class: 'title' }, h('h4', {}, b.name), h('code', {}, id)),
      h('p', { class: 'desc' }, b.desc),
      priceEl,
      stats,
      links && h('div', { class: 'foot' }, links),
      weaponsList(b.weapons),
      soundButtons(b.sound, {}),
      artFoot(b.art),
    ),
  );
}

// ---- race page ----------------------------------------------------------------------------
const main = document.getElementById('main')!;
const tabs = document.getElementById('tabs')!;

function showRace(id: string): void {
  const race = races.find((r) => r.id === id) ?? races[0];
  if (!race) {
    main.replaceChildren(h('p', {}, 'No races found in races/*.'));
    return;
  }
  state.race = race.id;
  for (const t of tabs.querySelectorAll('button')) t.setAttribute('aria-selected', String(t.dataset.race === race.id));
  for (const s of stages) io.unobserve(s.canvas);
  stages.clear();

  const prices = priceRace(race);
  const summoned = summonedUnits(race);
  const units = Object.entries<UnitDef>(race.units).sort(([, a], [, b]) => a.tier - b.tier);
  const buildings = Object.entries<BuildingDef>(race.buildings);
  const m = race.mechanics;
  main.replaceChildren(
    h('section', { class: 'race-head' },
      h('h2', {}, race.name),
      h('p', {}, race.desc),
      h('p', {}, h('i', {}, race.theme)),
      h('ul', { class: 'chips' },
        ...Object.entries(m).map(([k, v]) => h('li', {}, `${k} `, h('b', {}, String(v)))),
        h('li', {}, `${units.length} units, ${buildings.length} buildings, ${Object.keys(race.research).length} research`),
      ),
    ),
    h('h3', { class: 'section' }, 'Units'),
    h('div', { class: 'grid' }, ...units.map(([uid, u]) => unitCard(race, uid, u, prices.get(uid), summoned.has(uid)))),
    h('h3', { class: 'section' }, 'Buildings'),
    h('div', { class: 'grid' }, ...buildings.map(([bid, b]) => buildingCard(race, bid, b))),
  );
}

function selectFromHash(): void {
  const id = decodeURIComponent(location.hash.slice(1));
  showRace(races.some((r) => r.id === id) ? id : races[0]?.id ?? '');
}

for (const r of races) {
  tabs.append(h('button', {
    type: 'button', role: 'tab', 'data-race': r.id, 'aria-selected': 'false',
    onclick: () => { if (location.hash !== `#${r.id}`) location.hash = r.id; else showRace(r.id); },
  }, r.name));
}
window.addEventListener('hashchange', selectFromHash);

// ---- global controls ----------------------------------------------------------------------
const teamInput = document.getElementById('team') as HTMLInputElement;
const swatches = document.getElementById('swatches')!;
function setTeam(c: string): void {
  state.team = c.toLowerCase();
  teamInput.value = state.team;
  document.documentElement.style.setProperty('--accent', state.team);
  for (const b of swatches.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.c === state.team));
  try { localStorage.setItem('slopwar.gallery.team', state.team); } catch { /* ignore */ }
}
for (const c of TEAM_PRESETS) {
  swatches.append(h('button', {
    type: 'button', 'data-c': c, title: c, 'aria-label': `Team colour ${c}`, style: `background:${c}`, onclick: () => setTeam(c),
  }));
}
teamInput.addEventListener('input', () => setTeam(teamInput.value));

function toggle(id: string, key: 'spin' | 'guides' | 'paused'): void {
  const el = document.getElementById(id)!;
  el.setAttribute('aria-pressed', String(state[key]));
  el.addEventListener('click', () => {
    state[key] = !state[key];
    el.setAttribute('aria-pressed', String(state[key]));
  });
}
toggle('spin', 'spin');
toggle('guides', 'guides');
toggle('pause', 'paused');
if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
  state.spin = false;
  document.getElementById('spin')!.setAttribute('aria-pressed', 'false');
}

setTeam(state.team);
selectFromHash();
requestAnimationFrame(frame);
