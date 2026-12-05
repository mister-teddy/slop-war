// Cadet: the gentlest built-in bot. Plays any race; see ../commander/brain.ts.
import { defineBot } from '@slopwar/api';
import { commander } from '../commander/brain.ts';

export default defineBot(commander('easy', { id: 'cadet', name: 'Cadet', desc: 'Plays any race: slow build, one big wave' }));
