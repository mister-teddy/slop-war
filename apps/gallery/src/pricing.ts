// The checker's pricing model, imported by path: @slopwar/check's index also loads the
// TypeScript compiler and node:fs, which don't belong in a browser bundle.
import { K } from '../../../packages/check/src/pricing.ts';

export { priceDefense, priceRace, type Price } from '../../../packages/check/src/pricing.ts';
export { BUILDING_COST, TECH_COST } from '@slopwar/api';
/** Value a unit may carry per supply (SW3007). */
export const K_VALUE_PER_SUPPLY: number = K.valuePerSupply;
