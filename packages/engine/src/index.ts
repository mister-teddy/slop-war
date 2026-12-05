// @slopwar/engine: the deterministic lockstep simulation. Register races and bots (or import
// './races.ts' and './bots.ts' for the built-in ones), build a Game from a map and player setups, then
// step() it with each tick's commands.
export * from './constants.ts';
export * from './data/index.ts';
export { adaptRace } from './data/adapter.ts';
export { Game, type GameInit } from './game.ts';
export { Entity, type Order, type QueueItem } from './entity.ts';
export { Player, type PlayerSetup, type PlayerStats } from './player.ts';
export * from './types.ts';
export * from './stats.ts';
export * from './math.ts';
export { MAPS, loadMap, buildMapWithWarnings } from './map/maps.ts';
export { GameMap } from './map/gamemap.ts';
export * from './replay.ts';
export * from './bot-registry.ts';
export { BOT_RUNTIME_JS, createNativeBotDriver } from './bot-runtime.ts';
export { measureRace, measureUnit, type UnitMeasurement } from './measure.ts';
export { applyCommand, applyCommandDetailed, findNearestBuildTile, type CommandRejection } from './commands.ts';
export * from './bot-bridge.ts';
export * from './duel.ts';
