import { GameMap } from './gamemap.ts';
import { MapBuilder, capsule, disc, ellipse, minus, poly, rect, union, warp, type Shape } from './builder.ts';
import { PI, dcos, dsin } from '../math.ts';

const NW = -2.356194490192345; // minerals toward the top-left corner

/** Degrees clockwise from east (y points down) to radians. */
const deg = (d: number): number => (d * PI) / 180;

/** Tile centre at distance r from (c, c), d degrees clockwise from east. */
function polar(c: number, r: number, d: number): [number, number] {
  return [Math.floor(c + r * dcos(deg(d))) + 0.5, Math.floor(c + r * dsin(deg(d))) + 0.5];
}

/** A chain of capsules through the given points. */
function path(pts: [number, number][], width: number): Shape {
  return union(...pts.slice(1).map(([x, y], i) => capsule(pts[i]![0], pts[i]![1], x, y, width)));
}

function twinCraters(): MapBuilder {
  const b = new MapBuilder('twin-craters', 'Twin Craters', 96, 96, 'rot2', 'badlands', 7);
  b.desc = '1v1. Elevated mains overlook a shared shelf with two expansions and two exits.';
  b.fillElev(0);
  // mid-level shelf around the main
  b.setElev(warp(poly([[-2, -2], [60, -2], [60, 16], [45, 30], [30, 45], [16, 60], [-2, 60]]), 1.6, 3), 1);
  // main plateau
  b.setElev(warp(poly([[-2, -2], [33, -2], [33, 17], [27, 27], [17, 33], [-2, 33]]), 1.2, 5), 2);
  // main ramp, down onto the shelf
  b.addRamp(capsule(24.5, 24.5, 30, 30, 5));
  // shelf exits to the low ground
  b.addRamp(capsule(42, 27, 49, 34, 5));
  b.addRamp(capsule(27, 42, 34, 49, 5));
  // centre lake and rock formations (each is mirrored for the other side)
  b.addWater(warp(ellipse(48, 48, 7, 5), 1.5, 11));
  b.addRock(warp(disc(40, 62, 3), 1, 13));
  b.addRock(warp(disc(70, 30, 2.6), 1, 17));
  b.addRock(warp(ellipse(20, 72, 2.5, 3.5), 1, 23));
  // bases (hall centres); the builder mirrors everything for the second player
  b.base(14.5, 14.5, NW, { start: true });
  b.base(46.5, 10.5, -1.25);
  b.base(10.5, 46.5, 2.82);
  b.base(83.5, 12.5, -0.785);
  return b;
}

function frostline(): MapBuilder {
  const b = new MapBuilder('frostline', 'Frostline', 112, 80, 'rot2', 'frost', 21);
  b.desc = '1v1. A wide frozen front: the central lake splits the battlefield into a northern and southern lane.';
  b.fillElev(0);
  // natural shelf south-east of the main, running to the map edge (painted first)
  b.setElev(warp(poly([[22, 50], [44, 48], [54, 52], [56, 62], [54, 84], [22, 84]]), 1.2, 32), 1);
  // main plateau on the west edge
  b.setElev(warp(poly([[-2, 12], [24, 12], [31, 24], [31, 56], [26, 64], [-2, 64]]), 1.3, 31), 2);
  b.addRamp(capsule(26, 58, 31.5, 63, 5));
  b.addRamp(capsule(51, 64, 59, 64, 5));
  // frozen lake in the centre and lane rocks
  b.addWater(warp(ellipse(56, 40, 6.5, 8), 1.4, 33));
  b.addRock(warp(disc(46, 26, 2.6), 1, 34));
  // bases
  b.base(12.5, 38.5, Math.PI, { start: true });
  b.base(38.5, 71.5, 1.57);
  b.base(40.5, 11.5, -1.57);
  return b;
}

function fourCorners(): MapBuilder {
  const b = new MapBuilder('four-corners', 'Four Corners', 128, 128, 'rot4', 'ash', 41);
  b.desc = '4 players (FFA or 2v2). Corner fortresses, edge expansions and a rocky crater in the middle.';
  b.fillElev(0);
  b.setElev(warp(poly([[-2, -2], [31, -2], [31, 18], [25, 27], [16, 31], [-2, 31]]), 1.2, 42), 2);
  b.setElev(warp(union(disc(45, 14, 11.5), rect(33, -3, 57, 14)), 1.2, 43), 1);
  b.addRamp(capsule(28.5, 15.5, 35, 17, 5));
  b.addRamp(capsule(49, 23, 54, 30, 5));
  // central crater
  b.addRock(warp(disc(64, 64, 5), 1.2, 44));
  b.addRock(warp(disc(52, 52, 2.4), 0.8, 45));
  b.addRough(warp(disc(64, 64, 9), 1, 46));
  b.base(13.5, 13.5, NW, { start: true });
  b.base(46.5, 10.5, -1.4);
  b.base(36.5, 42.5, -2.4);
  b.base(72.5, 8.5, -1.57, { small: true });
  return b;
}

function saltPan(): MapBuilder {
  const b = new MapBuilder('salt-pan', 'Salt Pan', 72, 72, 'rot2', 'salt', 53);
  b.desc = '1v1. A tiny flat salt pan: no ramps, a short rush and one natural each.';
  b.fillElev(0);
  b.addRough(warp(ellipse(36, 36, 13, 9), 1.6, 54));
  b.addWater(warp(ellipse(36, 36, 6, 3.5), 1.2, 55));
  b.addWater(warp(ellipse(43, 20, 3.5, 2.5), 1, 56));
  b.addRock(warp(disc(27, 25, 2.2), 0.8, 57));
  b.addRock(warp(disc(9, 33, 1.8), 0.6, 58));
  b.base(11.5, 11.5, NW, { start: true });
  b.base(12.5, 44.5, PI);
  b.base(60.5, 11.5, deg(-45), { small: true, minerals: 6, geysers: 1 });
  return b;
}

function mistwood(): MapBuilder {
  const b = new MapBuilder('mistwood', 'Mistwood', 128, 128, 'rot2', 'jungle', 61);
  b.desc = '1v1. Dense jungle with narrow trails, split by a rocky stream that can be forded in three places.';
  b.fillElev(0);
  b.addRock(rect(-2, -2, 130, 130));
  const stream = warp(path([[-4, 132], [18, 106], [36, 96], [50, 76], [64, 64]], 8), 1.4, 62);
  const fords = union(ellipse(64, 64, 6, 6), capsule(26, 96, 34, 104, 6));
  const boulders = union(
    disc(44, 86, 1.6),
    disc(57, 71, 1.3),
    disc(12, 113, 1.5),
    disc(39, 92, 1.2),
    disc(6, 121, 1.2),
    disc(18, 108, 1),
    disc(49, 80, 1),
    disc(53, 76, 1.2),
  );
  b.clearRock(
    warp(
      union(
        poly([[-2, -2], [36, -2], [36, 20], [30, 30], [20, 36], [-2, 36]]),
        disc(47, 14, 12),
        disc(15, 50, 10),
        ellipse(64, 64, 15, 15),
        disc(77, 12, 11),
        disc(16, 80, 9),
        path([[30, 30], [44, 44], [64, 64]], 8),
        path([[47, 15], [76, 14], [96, 30], [100, 28]], 7),
        path([[15, 50], [16, 80], [30, 100]], 7),
        path([[47, 15], [56, 36], [44, 44]], 6),
        path([[15, 50], [34, 58], [44, 44]], 6),
        stream,
      ),
      1.6,
      63,
    ),
  );
  b.setElev(warp(poly([[-2, -2], [32, -2], [32, 16], [26, 26], [16, 32], [-2, 32]]), 1.2, 64), 1);
  b.addRamp(capsule(26, 26, 33, 33, 6));
  b.addRock(boulders);
  b.addRock(warp(union(disc(54, 44, 2.6), disc(36, 64, 2.4)), 0.8, 65));
  b.addWater(minus(stream, union(fords, boulders)));
  b.addRough(warp(fords, 0.8, 66));
  b.addRough(warp(union(disc(30, 50, 3), disc(60, 30, 3), disc(86, 22, 2.5), disc(22, 86, 2.5)), 1.2, 67));
  b.base(14.5, 14.5, NW, { start: true });
  b.base(47.5, 14.5, deg(-90));
  b.base(14.5, 50.5, PI);
  b.base(77.5, 12.5, deg(-70), { small: true });
  return b;
}

function caldera(): MapBuilder {
  const b = new MapBuilder('caldera', 'Caldera', 132, 132, 'rot3', 'lava', 71);
  b.desc = '3 players. A round volcano: lava rivers split the rim into three realms joined by basalt bridges.';
  const c = 66;
  b.fillElev(1);
  b.setElev(warp(disc(c, c, 23), 1.4, 72), 0);
  b.setElev(warp(union(ellipse(66, 14, 17, 15), disc(66, 22, 11)), 1.2, 73), 2);
  b.addRamp(capsule(...polar(c, 36, -100), ...polar(c, 29, -104), 6));
  b.addRamp(capsule(...polar(c, 25, -62), ...polar(c, 19, -62), 6));
  b.addRamp(capsule(...polar(c, 25, -128), ...polar(c, 19, -128), 6));
  const river = warp(path([polar(c, 9, -30), polar(c, 34, -24), polar(c, 66, -33)], 6), 1.2, 74);
  const bridges = union(capsule(...polar(c, 30, -44), ...polar(c, 30, -10), 5), capsule(...polar(c, 50, -42), ...polar(c, 50, -20), 5));
  b.addWater(minus(river, bridges));
  b.addWater(warp(minus(rect(-2, -2, 134, 134), disc(c, c, 61)), 1.6, 75));
  b.addWater(warp(disc(c, c, 7), 1, 76));
  b.addRock(warp(union(disc(...polar(c, 40, -60), 2.4), disc(...polar(c, 16, -120), 1.8)), 0.8, 77));
  b.base(...polar(c, 50, -90), deg(-90), { start: true });
  b.base(...polar(c, 42, -126), deg(-140));
  b.base(...polar(c, 50, -55), deg(-40));
  b.base(...polar(c, 15, -90), deg(-90), { small: true });
  return b;
}

function coralIsles(): MapBuilder {
  const b = new MapBuilder('coral-isles', 'Coral Isles', 144, 144, 'rot4', 'tropic', 81);
  b.desc = '4 players. Islands in a warm sea joined by narrow sandbars, with a lagoon atoll in the middle.';
  b.fillElev(0);
  b.addWater(rect(-2, -2, 146, 146));
  b.clearWater(
    union(
      warp(union(disc(25, 25, 22), rect(-2, -2, 30, 30), ellipse(14, 47, 12, 11)), 2, 82),
      warp(disc(62, 15, 11), 1.6, 83),
      warp(minus(disc(72, 72, 28), disc(72, 72, 9)), 1.6, 84),
      warp(disc(44, 49, 5), 1.2, 85),
      capsule(41, 30, 55, 19, 5),
      capsule(35, 42, 52, 56, 5),
      capsule(68, 25, 70, 46, 5),
    ),
  );
  b.setElev(warp(union(disc(20, 20, 15), rect(-2, -2, 22, 22)), 1.2, 86), 1);
  b.addRamp(capsule(29, 29, 34, 34, 6));
  b.addRough(warp(disc(44, 49, 2.5), 1, 87));
  b.base(16.5, 16.5, NW, { start: true });
  b.base(13.5, 47.5, PI);
  b.base(61.5, 13.5, deg(-90), { small: true });
  b.base(...polar(72, 16, -135), deg(-135));
  return b;
}

function redCanyon(): MapBuilder {
  const b = new MapBuilder('red-canyon', 'Red Canyon', 176, 72, 'mirrorX', 'desert', 91);
  b.desc = '1v1. A long desert canyon: one narrow gate on the floor and a high road along the northern rim.';
  b.fillElev(0);
  b.setElev(warp(rect(28, -2, 148, 17), 2.2, 92), 1);
  b.setElev(warp(poly([[22, 46], [60, 50], [70, 45], [106, 45], [116, 50], [154, 46], [180, 74], [-4, 74]]), 2.2, 93), 1);
  b.setElev(warp(poly([[-2, -2], [24, -2], [30, 10], [27, 26], [31, 40], [28, 56], [20, 74], [-2, 74]]), 1.2, 94), 2);
  b.addRamp(capsule(25, 50, 33, 50, 6));
  b.addRamp(capsule(58, 44, 58, 52, 6));
  b.addRamp(capsule(52, 13, 52, 22, 5));
  b.addRock(warp(union(rect(84, 17, 92, 30), rect(84, 35, 92, 74)), 0.6, 95));
  b.addRock(warp(union(disc(70, 30, 2.4), disc(40, 32, 2), disc(58, 66, 2)), 0.8, 96));
  b.addRough(warp(union(path([[34, 32], [52, 36], [66, 33], [82, 32]], 3), ellipse(40, 12, 5, 2.5)), 1.2, 97));
  b.base(12.5, 36.5, PI, { start: true });
  b.base(41.5, 61.5, deg(90));
  b.base(72.5, 59.5, deg(90));
  b.base(66.5, 9.5, deg(-90));
  b.base(88, 9.5, deg(-90), { small: true });
  b.base(44.5, 28.5, PI, { small: true });
  return b;
}

function goldenSteppe(): MapBuilder {
  const b = new MapBuilder('golden-steppe', 'Golden Steppe', 168, 168, 'rot6', 'savanna', 101);
  b.desc = '6 players. A wide open grassland with low rises, tall grass and scattered kopjes; few cliffs anywhere.';
  const c = 84;
  b.fillElev(0);
  b.addRock(warp(minus(rect(-2, -2, 170, 170), disc(c, c, 80)), 2.4, 102));
  b.setElev(warp(disc(...polar(c, 68, -90), 14), 1.4, 103), 1);
  b.addRamp(capsule(...polar(c, 58, -90), ...polar(c, 51, -90), 9));
  b.addRough(warp(union(ellipse(...polar(c, 46, -70), 6, 4), disc(...polar(c, 18, -90), 4)), 1.6, 104));
  b.addRock(warp(union(disc(...polar(c, 50, -75), 2.2), disc(...polar(c, 36, -100), 1.8)), 0.8, 105));
  b.addWater(warp(disc(...polar(c, 40, -82), 2.6), 1, 106));
  b.base(...polar(c, 68, -90), deg(-90), { start: true });
  b.base(...polar(c, 46, -106), deg(-160));
  b.base(...polar(c, 64, -60), deg(-60));
  b.base(...polar(c, 30, -60), deg(-60), { small: true });
  b.base(c, c, deg(-90), { small: true, minerals: 6 });
  return b;
}

function eightKingdoms(): MapBuilder {
  const b = new MapBuilder('eight-kingdoms', 'Eight Kingdoms', 192, 192, 'rot4mirror', 'verdant', 111);
  b.desc = '8 players. A huge realm: eight hill keeps split by forests and ponds around a sunken heartland lake.';
  b.fillElev(1);
  b.setElev(warp(disc(96, 96, 42), 2, 112), 0);
  b.setElev(warp(union(disc(65, 18, 15), rect(50, -2, 80, 8)), 1.4, 113), 2);
  b.addRamp(capsule(71, 30, 74, 37, 6));
  b.addRamp(capsule(...polar(96, 44, -112.5), ...polar(96, 37, -112.5), 6));
  b.addWater(warp(union(ellipse(96, 30, 2.5, 6), ellipse(96, 48, 2.5, 4.5)), 1.4, 114));
  b.addRough(warp(ellipse(96, 39, 4, 2.5), 1, 119));
  b.addWater(warp(disc(96, 96, 10), 1.4, 115));
  b.addRock(warp(union(capsule(34, 34, 42, 42, 5), capsule(52, 52, 62, 62, 6)), 1.6, 116));
  b.addRock(warp(union(disc(96, 82, 2.2), disc(48, 26, 2), disc(84, 30, 1.8)), 0.8, 117));
  b.addRough(warp(union(ellipse(30, 48, 4, 7), ellipse(96, 72, 6, 3)), 1.2, 118));
  b.base(65.5, 17.5, deg(-90), { start: true });
  b.base(80.5, 47.5, deg(-60));
  b.base(24.5, 24.5, NW);
  b.base(96, 12.5, deg(-90));
  b.base(96, 66.5, deg(-90));
  b.base(74.5, 74.5, NW, { small: true });
  return b;
}

export interface MapInfo {
  id: string;
  name: string;
  players: number;
  desc: string;
  build: () => MapBuilder;
}

export const MAPS: MapInfo[] = [
  { id: 'twin-craters', name: 'Twin Craters', players: 2, desc: '1v1: elevated mains, shared shelf expansions.', build: twinCraters },
  { id: 'frostline', name: 'Frostline', players: 2, desc: '1v1: a frozen lake splits the front into two lanes.', build: frostline },
  { id: 'salt-pan', name: 'Salt Pan', players: 2, desc: '1v1: a tiny flat pan built for fast rushes.', build: saltPan },
  { id: 'mistwood', name: 'Mistwood', players: 2, desc: '1v1: jungle trails and a rocky stream with three fords.', build: mistwood },
  { id: 'red-canyon', name: 'Red Canyon', players: 2, desc: '1v1: a long canyon with one narrow gate and a high road.', build: redCanyon },
  { id: 'caldera', name: 'Caldera', players: 3, desc: '3 players: lava rivers split a round volcano into three realms.', build: caldera },
  { id: 'four-corners', name: 'Four Corners', players: 4, desc: '4 players: free-for-all or 2v2 from four corner fortresses.', build: fourCorners },
  { id: 'coral-isles', name: 'Coral Isles', players: 4, desc: '4 players: islands joined by narrow sandbars.', build: coralIsles },
  { id: 'golden-steppe', name: 'Golden Steppe', players: 6, desc: '6 players: an open grassland with few cliffs.', build: goldenSteppe },
  { id: 'eight-kingdoms', name: 'Eight Kingdoms', players: 8, desc: '8 players: a huge realm of hill keeps around a sunken heartland.', build: eightKingdoms },
];

const cache = new Map<string, GameMap>();

export function loadMap(id: string): GameMap {
  let m = cache.get(id);
  if (!m) {
    const info = MAPS.find((x) => x.id === id) ?? MAPS[0];
    const b = info.build();
    m = b.build();
    for (const w of b.warnings) console.warn(w);
    cache.set(id, m);
  }
  return m;
}

export function buildMapWithWarnings(id: string): { map: GameMap; warnings: string[] } {
  const info = MAPS.find((x) => x.id === id) ?? MAPS[0];
  const b = info.build();
  const map = b.build();
  return { map, warnings: b.warnings };
}
