// Vine Raid: rapid-fire Volley Sprouts behind taunting Shellnuts. See ./raid.ts.
import { defineBot } from '@slopwar/api';
import type plants from '../../races/plants/index.ts';
import { raid } from './raid.ts';

export default defineBot<typeof plants>(raid({ shooter: 'tumblepea', wellAt: 100 }, { id: 'vine-raid', name: 'Vine Raid', desc: 'Shellnuts taunt, sprouts shoot' }));
