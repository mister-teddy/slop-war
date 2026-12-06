// Plain-text descriptions of weapons, abilities and effects for the cards.
import type { Ability, Effect, Status, Weapon } from '@slopwar/api';

export const n = (v: number, digits = 2) => String(Number(v.toFixed(digits)));
const pct = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 100)} %`;

export function weaponMeta(w: Weapon): string {
  const hits = w.hits ?? 1;
  const out = [
    `${n(w.damage)}${hits > 1 ? `×${hits}` : ''} dmg`,
    w.suicide ? 'once (suicide)' : `every ${n(w.cooldown)} s`,
    w.range <= 1 ? `melee (${n(w.range)})` : `range ${n(w.range)}`,
    `hits ${w.targets}`,
  ];
  if (!w.suicide) out.push(`${n((w.damage * hits) / w.cooldown, 1)} dps`);
  if (w.minRange) out.push(`min range ${n(w.minRange)}`);
  const bonus = Object.entries(w.bonus ?? {}).filter(([, v]) => v);
  if (bonus.length) out.push(bonus.map(([k, v]) => `+${n(v!)} vs ${k}`).join(', '));
  if (w.splash) {
    out.push(`splash ${n(w.splash.radius)}${w.splash.falloff === 'linear' ? ' (falloff)' : ''}${w.splash.friendly ? ' (hurts own)' : ''}`);
  }
  if (w.slow) out.push(`slows ${Math.round(w.slow.amount * 100)} % for ${n(w.slow.duration)} s`);
  if (w.projectile) out.push(`${w.projectile.look} @ ${n(w.projectile.speed)}`);
  return out.join(' · ');
}

export function abilityMeta(a: Ability<string, string>): string {
  const out: string[] = [`target ${a.target}`];
  if (a.range !== undefined) out.push(`range ${n(a.range)}`);
  if (a.energy) out.push(`${n(a.energy)} energy`);
  if (a.cooldown) out.push(`${n(a.cooldown)} s cooldown`);
  if (a.hp) out.push(`costs ${n(a.hp)} hp`);
  if (a.autocast) out.push('autocast');
  if (a.research) out.push(`needs ${a.research}`);
  return out.join(' · ');
}

function statusText(s: Status): string {
  const out: string[] = [];
  if (s.speed) out.push(`speed ${pct(s.speed)}`);
  if (s.attackSpeed) out.push(`attack speed ${pct(s.attackSpeed)}`);
  if (s.damage) out.push(`damage ${pct(s.damage)}`);
  if (s.armor) out.push(`armor ${s.armor > 0 ? '+' : ''}${s.armor}`);
  for (const k of ['root', 'stun', 'blind', 'cloak', 'control', 'taunt'] as const) if (s[k]) out.push(k);
  if (s.dot) out.push(`${n(s.dot)} dmg/s`);
  if (s.hot) out.push(`${n(s.hot)} heal/s`);
  return out.join(', ') || 'no change';
}

/** A compact one-line rendering of an effect tree, e.g. "area 3 enemies: status(speed -40 %) 3 s". */
export function effectText(e: Effect<string>): string {
  switch (e.kind) {
    case 'damage': return `damage ${n(e.amount)}`;
    case 'heal': return `heal ${n(e.amount)}`;
    case 'barrier': return `barrier ${n(e.amount)} for ${n(e.duration)} s`;
    case 'energy': return `energy ${n(e.amount)}${e.damage ? `, ${n(e.damage)} damage per energy` : ''}`;
    case 'shields': return `shields ${n(e.amount)}`;
    case 'status': return `${statusText(e.status)} for ${n(e.duration)} s`;
    case 'area': return `area ${n(e.radius)} (${e.affects}): ${effectText(e.effect)}`;
    case 'cone': return `cone ${n(e.radius)} ${n(e.arc)}° (${e.affects}): ${effectText(e.effect)}`;
    case 'line': return `line ${n(e.length)}×${n(e.width)} (${e.affects}): ${effectText(e.effect)}`;
    case 'zone': return `zone ${n(e.radius)} for ${n(e.duration)} s${e.every ? `, every ${n(e.every)} s` : ''} (${e.affects}): ${effectText(e.effect)}`;
    case 'wall': return `wall ${n(e.radius)} for ${n(e.duration)} s`;
    case 'delay': return `after ${n(e.seconds)} s: ${effectText(e.effect)}`;
    case 'projectile': return `${e.look} projectile: ${effectText(e.effect)}`;
    case 'channel': return `channel ${n(e.duration)} s, every ${n(e.every)} s: ${effectText(e.effect)}`;
    case 'sequence': return e.effects.map(effectText).join(' then ');
    case 'summon': return `summon ${e.count}× ${e.unit}${e.duration ? ` for ${n(e.duration)} s` : ''}`;
    case 'pull': return `pull ${n(e.distance)}`;
    case 'push': return `push ${n(e.distance)}`;
    case 'blink': return `blink ${n(e.distance)}`;
    case 'reveal': return `reveal ${n(e.radius)} for ${n(e.duration)} s`;
    case 'mode': return `switch to ${e.to}`;
  }
}
