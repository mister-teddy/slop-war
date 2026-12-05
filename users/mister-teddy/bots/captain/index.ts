// Captain: the middle built-in bot. Plays any race; see ../commander/brain.ts.
import { defineBot } from '@slopwar/api';
import { commander } from '../commander/brain.ts';

export default defineBot(commander('normal', { id: 'captain', name: 'Captain', desc: 'Plays any race: steady macro and timed pushes' }));
