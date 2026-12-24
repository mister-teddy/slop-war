// Ember Raid: every Pipsqueak merges with a Fire Lantern; Firepips fire one burning pip, then slip back while it smoulders. See ../vine-raid/raid.ts.
import { defineBot } from '@slopwar/api';
import type plants from '../../races/plants/index.ts';
import { raid } from '../vine-raid/raid.ts';

export default defineBot<typeof plants>(raid({ shooter: 'cinderpod', tech: 'elder-sunbloom', wellAt: 24 }, { id: 'ember-raid', name: 'Ember Raid', desc: 'Tearjerkers taunt, Firepips burn' }));
