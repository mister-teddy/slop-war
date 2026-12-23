import type { RaceMechanics } from '@slopwar/api';

/** One line describing a race's engine mechanics, for menus and help. */
export function mechanicsText(m: RaceMechanics): string {
  const build = { construct: 'Workers stay to construct (and repair).', crew: 'Up to 3 workers build together.', summon: 'Workers start buildings, which build themselves.', morph: 'Workers are used up to become buildings.' }[m.build];
  const prod = m.production === 'eggs' ? 'Every unit hatches from the townhall\'s eggs.' : 'Buildings train units from queues.';
  const place = m.placement === 'field' ? 'Buildings need a power field.' : m.placement === 'ground' ? 'Buildings stand on spreading ground.' : '';
  const sus = { repair: 'Machines and buildings are repaired.', shields: 'Shields regenerate out of combat.', regenerate: 'Everything heals over time.' }[m.sustain];
  const heroes = m.heroes === 'free' ? 'All heroes can fight at once.' : '';
  return [build, prod, place, sus, heroes].filter(Boolean).join(' ');
}
