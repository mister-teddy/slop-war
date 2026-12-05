// Commander: the hardest built-in bot. Plays any race; see ./brain.ts.
import { defineBot } from '@slopwar/api';
import { commander } from './brain.ts';

export default defineBot(commander('hard', { id: 'commander', name: 'Commander', desc: 'Plays any race: macro, tech, counter, push' }));
