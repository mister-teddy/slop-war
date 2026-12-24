// Vine Raid: rapid-fire Pipsqueaks behind taunting Tearjerkers. See ./raid.ts.
import { defineBot } from '@slopwar/api';
import type plants from '../../races/plants/index.ts';
import { raid } from './raid.ts';

export default defineBot<typeof plants>(raid({ shooter: 'tumblepea', wellAt: 100 }, { id: 'vine-raid', name: 'Vine Raid', desc: 'Tearjerkers taunt, Pipsqueaks shoot' }));
