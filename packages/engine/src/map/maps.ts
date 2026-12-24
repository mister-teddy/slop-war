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
  const b = new MapBuilder('twin-craters', 96, 96, 'rot2', 'badlands', 7);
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
  const b = new MapBuilder('frostline', 112, 80, 'rot2', 'frost', 21);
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
  const b = new MapBuilder('four-corners', 128, 128, 'rot4', 'ash', 41);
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
  const b = new MapBuilder('salt-pan', 72, 72, 'rot2', 'salt', 53);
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
  const b = new MapBuilder('mistwood', 128, 128, 'rot2', 'jungle', 61);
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
  const b = new MapBuilder('caldera', 132, 132, 'rot3', 'lava', 71);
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
  const b = new MapBuilder('coral-isles', 144, 144, 'rot4', 'tropic', 81);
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
  const b = new MapBuilder('red-canyon', 176, 72, 'mirrorX', 'desert', 91);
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
  const b = new MapBuilder('golden-steppe', 168, 168, 'rot6', 'savanna', 101);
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
  const b = new MapBuilder('eight-kingdoms', 192, 192, 'rot4mirror', 'verdant', 111);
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

/** Everything is woods; `open` is cleared out of them. */
function wooded(b: MapBuilder, open: Shape, amp: number, seed: number): void {
  b.trees(rect(-2, -2, b.w + 2, b.h + 2));
  b.clearTrees(warp(open, amp, seed));
  b.nights();
}

function lanternHollow(): MapBuilder {
  const b = new MapBuilder('lantern-hollow', 112, 112, 'rot2', 'autumn', 121);
  b.fillElev(0);
  b.setElev(warp(poly([[-2, -2], [33, -2], [34, 14], [28, 27], [15, 34], [-2, 33]]), 1.2, 122), 1);
  b.addRamp(capsule(26, 26, 33, 33, 6));
  wooded(b, union(
    poly([[-2, -2], [31, -2], [32, 14], [26, 26], [14, 32], [-2, 31]]),
    path([[26, 26], [35, 35], [36, 46], [47, 52], [56, 56]], 8),
    disc(50, 15, 10.5), path([[36, 36], [46, 30], [50, 18]], 7),
    disc(14, 52, 10), path([[36, 46], [26, 52], [14, 52]], 6.5),
    ellipse(56, 56, 14, 12),
    path([[50, 15], [74, 18], [88, 14]], 6), disc(91, 15, 11),
    path([[14, 52], [18, 70], [22, 84]], 6),
  ), 1.5, 123);
  // the short cut: a second way down, shut by three rows of trees
  b.addRamp(capsule(15, 29, 15, 36, 5));
  b.clearTrees(capsule(15, 44, 14.5, 48, 5));
  b.addRock(warp(union(disc(56, 47, 1.6), disc(43, 40, 1.3)), 0.6, 124));
  b.addWater(warp(ellipse(68, 34, 5, 3.5), 1.2, 125));
  b.base(14.5, 14.5, NW, { start: true });
  b.base(50.5, 12.5, deg(-90));
  b.base(11.5, 53.5, PI);
  b.base(92.5, 13.5, deg(-45), { small: true });
  b.camp(49, 21, 'medium');
  b.camp(20, 52, 'small');
  b.camp(86, 19, 'medium');
  b.camp(50, 62, 'large');
  b.camp(70, 18, 'small');
  return b;
}

function frozenFerry(): MapBuilder {
  const b = new MapBuilder('frozen-ferry', 136, 96, 'rot2', 'pine', 131);
  b.fillElev(0);
  b.setElev(warp(poly([[-2, 26], [22, 27], [30, 36], [30, 60], [22, 70], [-2, 71]]), 1.2, 132), 1);
  b.addRamp(capsule(27, 40, 35, 38, 6));
  b.addRamp(capsule(20, 66, 24, 74, 6));
  wooded(b, union(
    poly([[-2, 28], [21, 29], [28, 37], [28, 59], [21, 68], [-2, 69]]),
    path([[28, 40], [42, 38], [58, 46], [68, 48]], 9),
    path([[22, 70], [28, 80], [46, 80], [60, 74]], 8),
    disc(30, 82, 11), disc(28, 13, 11), path([[42, 38], [36, 26], [30, 15]], 7),
    path([[30, 13], [48, 14], [60, 20]], 7), path([[46, 80], [48, 62], [44, 40]], 6),
    disc(53, 63, 5),
    path([[76, -4], [66, 14], [72, 32], [68, 48]], 15),
  ), 1.6, 133);
  const river = warp(path([[76, -4], [66, 14], [72, 32], [68, 48]], 8), 1.2, 134);
  const crossings = union(capsule(58, 48, 78, 48, 8), capsule(56, 19, 80, 23, 6));
  b.addWater(minus(river, crossings));
  b.addWater(minus(warp(path([[60, 100], [70, 82], [64, 64], [68, 48]], 8), 1.2, 134), union(crossings, capsule(80, 77, 56, 73, 6))));
  b.addRough(crossings);
  b.addRough(capsule(80, 77, 56, 73, 6));
  b.addRock(warp(union(disc(50, 40, 1.5), disc(40, 60, 1.6)), 0.6, 135));
  b.base(12.5, 48.5, PI, { start: true });
  b.base(30.5, 83.5, deg(90));
  b.base(28.5, 11.5, deg(-90));
  b.base(51.5, 12.5, deg(-90), { small: true });
  b.camp(36, 76, 'medium');
  b.camp(34, 18, 'medium');
  b.camp(54, 17, 'small');
  b.camp(68, 48, 'large');
  b.camp(53, 63, 'small');
  return b;
}

function redIdolPass(): MapBuilder {
  const b = new MapBuilder('red-idol-pass', 152, 88, 'rot2', 'highland', 141);
  b.fillElev(1);
  b.setElev(warp(union(path([[50, 43], [56, 42], [76, 44]], 9), ellipse(76, 44, 11, 8)), 1, 142), 0);
  b.setElev(warp(poly([[-2, 24], [20, 24], [29, 34], [29, 54], [20, 64], [-2, 64]]), 1, 143), 2);
  b.addRamp(capsule(26, 44, 34, 44, 6));
  b.addRamp(capsule(42, 43, 49, 43, 6));
  b.addRamp(capsule(76, 34, 76, 40, 6));
  wooded(b, union(
    poly([[-2, 26], [19, 26], [27, 35], [27, 53], [19, 62], [-2, 62]]),
    disc(36, 44, 7), path([[35, 44], [56, 42], [76, 44]], 8), ellipse(76, 44, 12, 9),
    path([[35, 42], [36, 26], [30, 14]], 7), disc(28, 13, 11),
    path([[30, 12], [54, 13], [76, 14], [100, 11], [120, 14]], 7.5),
    disc(62, 14, 9.5), path([[76, 14], [76, 36]], 6),
    path([[35, 46], [38, 62], [32, 74]], 7),
  ), 1.3, 144);
  b.addRock(warp(union(disc(56, 33, 2.2), disc(90, 30, 2.4), disc(47, 28, 2)), 0.8, 145));
  b.base(12.5, 44.5, PI, { start: true });
  b.base(26.5, 11.5, deg(-110));
  b.base(62.5, 11.5, deg(-90));
  b.camp(32, 19, 'medium');
  b.camp(63, 18, 'medium');
  b.camp(84, 15, 'small');
  b.camp(76, 44, 'large');
  b.camp(52, 42, 'small');
  return b;
}

function moonlitMoor(): MapBuilder {
  const b = new MapBuilder('moonlit-moor', 144, 144, 'rot4', 'moor', 151);
  b.fillElev(0);
  b.setElev(warp(poly([[-2, -2], [32, -2], [32, 17], [26, 27], [17, 32], [-2, 32]]), 1.2, 152), 1);
  b.addRamp(capsule(25, 25, 32, 32, 6));
  wooded(b, union(
    poly([[-2, -2], [30, -2], [30, 16], [25, 25], [16, 30], [-2, 30]]),
    path([[25, 25], [36, 36], [50, 50], [72, 72]], 9),
    disc(48, 14, 11), path([[36, 36], [42, 26], [48, 16]], 7),
    path([[48, 14], [72, 18], [94, 22], [108, 36]], 7), path([[72, 18], [72, 50]], 7),
    disc(72, 72, 27), disc(42, 54, 8),
  ), 1.8, 153);
  b.addWater(warp(ellipse(60, 32, 5, 4), 1.3, 154));
  b.addWater(warp(disc(72, 72, 4), 1.4, 155));
  // graveyards: rows of stones
  for (const [x, y] of [[62, 57], [66, 57], [70, 57], [62, 61], [66, 61]] as const) b.addRock(rect(x + 0.1, y + 0.1, x + 0.9, y + 0.9));
  b.addRough(warp(disc(66, 59, 6), 1, 156));
  b.base(13.5, 13.5, NW, { start: true });
  b.base(48.5, 11.5, deg(-90));
  b.base(42.5, 56.5, deg(135), { small: true });
  b.camp(49, 19, 'medium');
  b.camp(47, 51, 'medium');
  b.camp(72, 24, 'small');
  b.camp(72, 60, 'large');
  return b;
}

function fourShrines(): MapBuilder {
  const b = new MapBuilder('four-shrines', 152, 152, 'rot4', 'verdant', 161);
  b.fillElev(0);
  b.setElev(warp(poly([[-2, -2], [33, -2], [33, 18], [27, 28], [18, 33], [-2, 33]]), 1.2, 162), 1);
  b.addRamp(capsule(26, 26, 33, 33, 6));
  const shrine = disc(76, 24, 13);
  wooded(b, union(
    poly([[-2, -2], [31, -2], [31, 17], [26, 26], [17, 31], [-2, 31]]),
    path([[26, 26], [38, 38], [58, 56], [76, 76]], 9),
    disc(45, 17, 10.5), path([[38, 38], [42, 28], [45, 18]], 7),
    disc(18, 48, 9), path([[38, 38], [28, 44], [18, 48]], 6.5),
    shrine, path([[76, 34], [76, 50], [64, 60]], 7), path([[45, 18], [64, 22]], 6),
    disc(76, 76, 20),
  ), 1.5, 163);
  b.addRock(minus(minus(disc(76, 24, 13.5), disc(76, 24, 11.6)), union(rect(72.5, 32, 79.5, 40), rect(60, 20, 68, 25))));
  b.trees(rect(62, 19.5, 65.5, 25.5));
  b.addWater(warp(union(ellipse(60, 40, 5, 3.5), ellipse(94, 42, 4, 4)), 1.2, 164));
  b.addRock(warp(disc(76, 76, 4), 0.8, 165));
  b.addRough(warp(minus(disc(76, 76, 9), disc(76, 76, 5)), 1, 166));
  b.base(13.5, 13.5, NW, { start: true });
  b.base(45.5, 14.5, deg(-90));
  b.base(76, 21.5, deg(-90), { minerals: 9, geysers: 2 });
  b.base(15.5, 49.5, PI, { small: true });
  b.camp(46, 21.5, 'medium');
  b.camp(76, 29, 'large');
  b.camp(22, 46, 'small');
  b.camp(63, 63, 'medium');
  return b;
}

function sleepingGiants(): MapBuilder {
  const b = new MapBuilder('sleeping-giants', 208, 208, 'rot4mirror', 'jungle', 171);
  b.fillElev(0);
  b.setElev(warp(union(disc(68, 17, 15), rect(53, -2, 83, 8)), 1.2, 172), 1);
  b.addRamp(capsule(70, 28, 72, 36, 6));
  wooded(b, union(
    disc(68, 17, 14), rect(54, -2, 82, 8),
    path([[70, 28], [74, 42], [80, 62], [104, 104]], 8),
    disc(82, 46, 9.5), disc(28, 28, 13), path([[74, 42], [52, 44], [36, 36], [28, 28]], 7),
    disc(104, 15, 11), path([[82, 46], [96, 32], [104, 20]], 6.5),
    path([[80, 62], [104, 62]], 7), disc(104, 104, 27), disc(66, 66, 9), path([[80, 62], [66, 66]], 6),
  ), 1.8, 173);
  b.addRock(warp(minus(disc(104, 104, 9), disc(104, 104, 6)), 0.6, 174));
  b.addRock(warp(union(disc(52, 52, 2), disc(92, 56, 1.8), disc(42, 24, 1.6)), 0.8, 175));
  b.addWater(warp(union(ellipse(58, 34, 4, 3)), 1.2, 176));
  b.base(68.5, 15.5, deg(-90), { start: true });
  b.base(83.5, 46.5, deg(20));
  b.base(26.5, 26.5, NW);
  b.base(104, 12.5, deg(-90));
  b.base(64.5, 64.5, NW, { small: true });
  b.camp(77, 48, 'medium');
  b.camp(33, 33, 'large');
  b.camp(104, 20.5, 'medium');
  b.camp(70, 70, 'medium');
  b.camp(104, 84, 'large');
  return b;
}

function skyreefDrift(): MapBuilder {
  const b = new MapBuilder('skyreef-drift', 152, 112, 'rot2', 'sky', 181);
  b.fillElev(0);
  b.addWater(rect(-2, -2, 154, 114));
  b.clearWater(warp(union(
    ellipse(21, 55, 20, 17), ellipse(26, 88, 18, 15), capsule(24, 68, 26, 78, 10),
    ellipse(51, 57, 12, 12), capsule(38, 57, 44, 57, 8),
    ellipse(28, 19, 17, 14), ellipse(72, 20, 14, 13), ellipse(76, 56, 8.5, 10), ellipse(52, 34, 5, 4), ellipse(56, 78, 5, 4),
  ), 1.6, 182));
  b.setElev(warp(ellipse(18, 53, 14, 12), 1.2, 183), 1);
  b.addRamp(capsule(25, 61, 28, 67, 6));
  b.trees(warp(union(ellipse(36, 47, 4, 2.5), ellipse(13, 94, 4, 3), ellipse(39, 24, 3, 4), ellipse(66, 28, 5, 2), ellipse(69, 62, 3, 3)), 1, 184));
  b.addRock(warp(union(disc(50, 62, 1.4), disc(33, 92, 1.4), disc(17, 24, 1.5)), 0.6, 185));
  b.nights();
  b.islands();
  b.base(17.5, 53.5, PI, { start: true });
  b.base(26.5, 87.5, deg(90));
  b.base(50.5, 57.5, 0, { small: true });
  b.base(28.5, 17.5, deg(-90));
  b.base(72.5, 20.5, deg(-90), { small: true });
  b.camp(28, 25, 'medium');
  b.camp(72, 27, 'medium');
  b.camp(76, 56, 'large');
  b.camp(52, 34, 'small');
  return b;
}

function tallwood(): MapBuilder {
  // left and right mirror each other: the woods stand on the northern rims, where a tall trunk hides nothing
  const b = new MapBuilder('tallwood', 128, 96, 'mirrorX', 'tallwood', 191);
  b.fillElev(0);
  b.addWater(rect(-2, -2, 130, 98));
  const main = poly([[5, 13], [27, 9], [34, 18], [34, 36], [25, 47], [6, 45]]);
  b.clearWater(union(
    main,
    poly([[5, 59], [27, 55], [37, 65], [34, 83], [13, 89], [4, 79]]),
    poly([[37, 39], [51, 36], [57, 45], [52, 57], [41, 58], [36, 50]]),
    poly([[47, 9], [58, 5], [66, 5], [66, 24], [56, 26], [47, 21]]),
    rect(12, 44, 21, 60),
    path([[31, 24], [40, 20], [49, 17]], 6),
    path([[34, 70], [47, 65], [56, 54], [64, 48]], 7),
    capsule(47, 56, 49, 64, 6),
    path([[31, 78], [40, 84], [50, 84], [65, 80]], 5.5),
    capsule(60, 24, 63, 46, 6),
    ellipse(64, 48, 13, 8.5), disc(46, 84, 5.5),
  ));
  b.setElev(main, 1);
  b.addRamp(rect(13, 42, 20, 51));
  b.addRamp(rect(30, 20.5, 38, 26));
  b.trees(path([[39, 24], [44, 15]], 6));
  b.trees(union(
    ellipse(11, 12.5, 4, 2.5), ellipse(25, 10.5, 3.5, 2.5), ellipse(8, 58.5, 2.5, 2), ellipse(28, 57, 4, 2.5),
    ellipse(43, 38, 3, 1.8), ellipse(52, 7.5, 3.5, 2), ellipse(53, 41.5, 2, 1.8), ellipse(37, 81, 2.5, 1.8), ellipse(56, 79.5, 3, 1.6),
  ));
  b.beacon(64, 48);
  b.beacon(46, 84);
  b.base(16.5, 27.5, PI, { start: true });
  b.base(20.5, 71.5, deg(140));
  b.base(64, 15.5, deg(-90));
  b.base(46.5, 47.5, PI, { small: true, geysers: 1 });
  return b;
}

function backyard(): MapBuilder {
  const b = new MapBuilder('backyard', 120, 96, 'mirrorX', 'garden', 201);
  b.fillElev(0);
  // the raised bed of the main, its way down and a side door shut by a hedge
  b.setElev(warp(poly([[-2, -2], [34, -2], [35, 12], [33, 24], [25, 31], [-2, 31]]), 0.8, 202), 1);
  b.addRamp(rect(12, 27, 20, 36));
  b.addRamp(rect(30, 10, 39, 16));
  b.trees(union(
    // around the whole yard
    rect(0, 0, 120, 2), rect(0, 94, 120, 96), rect(0, 0, 2, 96),
    // outside the side door
    rect(42, 5, 45, 21), rect(34, 5, 45, 7), rect(34, 19, 45, 21),
    // the natural's garden wall, open in the middle
    rect(28, 31, 31, 43), rect(28, 52, 31, 65), rect(12, 62, 31, 65),
    // corners of the flower garden around the pond
    rect(44, 29, 55, 31), rect(44, 29, 46, 39), rect(44, 61, 55, 63), rect(44, 53, 46, 63),
    // the bottom lawn
    rect(41, 76, 44, 90),
  ));
  b.addWater(warp(minus(ellipse(60, 46, 11, 9), union(ellipse(60, 46, 6.2, 4.8), rect(57, 30, 63, 62))), 0.7, 203));
  // garden paths
  b.addRough(warp(union(
    ellipse(60, 46, 5, 4), path([[60, 19], [60, 76]], 4),
    path([[16, 37], [21, 42], [22, 47.5], [49, 46.5]], 3.4), path([[22, 47.5], [21, 56], [7, 60], [7, 67], [24, 71], [60, 72]], 3.4),
  ), 0.5, 205));
  // flower beds
  b.addRock(warp(union(ellipse(37, 27, 2.6, 1.8), ellipse(37, 67, 3, 1.8), ellipse(51, 24, 2.4, 1.5), ellipse(51, 67, 2.6, 1.6), ellipse(37.5, 39.5, 1.6, 2.4), ellipse(37.5, 55, 1.6, 2.4)), 0.5, 204));
  b.beacon(60, 46);
  b.base(13.5, 13.5, NW, { start: true });
  b.base(12.5, 47.5, PI);
  b.base(15.5, 80.5, deg(135));
  b.base(60, 11.5, deg(-90));
  b.base(60, 83.5, deg(90), { small: true, geysers: 1 });
  b.camp(24, 73, 'small');
  b.camp(52, 18, 'medium');
  return b;
}

/** A cell of the comb: column and row from the middle of a 112 x 112 hive. */
type Cell = readonly [number, number];
const cellAt = ([k, j]: Cell): [number, number] => [56 + 18 * k, 56 + 20.785 * (j + (k % 2 ? 0.5 : 0))];
/** Cells side by side without the walls between them. */
function chamber(...cells: Cell[]): Shape {
  const inner = 10.4;
  return union(
    ...cells.map((at) => {
      const [x, y] = cellAt(at);
      return poly([[x + inner, y], [x + inner / 2, y + inner * 0.866], [x - inner / 2, y + inner * 0.866], [x - inner, y], [x - inner / 2, y - inner * 0.866], [x + inner / 2, y - inner * 0.866]]);
    }),
    ...cells.slice(1).map((at) => passage(cells[0]!, at, 11)),
  );
}
const passage = (a: Cell, b: Cell, width: number): Shape => capsule(...cellAt(a), ...cellAt(b), width);

function beehive(): MapBuilder {
  const b = new MapBuilder('beehive', 112, 112, 'rot2', 'hive', 211);
  b.fillElev(0);
  b.trees(rect(-2, -2, 114, 114));
  b.clearTrees(union(
    chamber([-2, -2], [-3, -3], [-3, -2], [-1, -3]),
    chamber([-2, -1], [-3, -1]),
    chamber([-1, -1]), chamber([0, -1]), chamber([1, -1]), chamber([0, 0]),
    chamber([-1, -2]), chamber([1, -2]),
    chamber([0, -2], [0, -3], [1, -3]),
    chamber([2, -2], [3, -3], [3, -2]),
    chamber([2, -1], [3, -1], [2, 0]),
    // doors
    passage([-2, -2], [-2, -1], 7), passage([-2, -1], [-1, -1], 7),
    passage([-1, -1], [0, 0], 6), passage([0, -1], [0, 0], 6), passage([-1, -1], [0, -1], 6), passage([0, -1], [1, -1], 6),
    passage([-1, -1], [-1, -2], 6), passage([-1, -2], [0, -2], 6), passage([0, -1], [0, -2], 6),
    passage([0, -2], [1, -2], 6), passage([1, -2], [2, -2], 6), passage([1, -2], [1, -1], 6),
    passage([1, -1], [2, -1], 6), passage([2, -2], [2, -1], 6),
  ));
  b.addWater(warp(union(ellipse(42.5, 24, 2.6, 3.4), ellipse(56, 38.5, 3.6, 2), ellipse(80, 21, 2.4, 3)), 0.6, 212));
  b.addRock(union(disc(50, 50.5, 1.6), disc(33.5, 50.5, 1.4), disc(66, 21, 1.4), disc(90, 36, 1.4)));
  b.beacon(56, 56);
  b.base(16.5, 14.5, NW, { start: true });
  b.base(13.5, 39.5, PI);
  b.base(59.5, 11.5, deg(-90));
  b.base(95.5, 14.5, deg(-45));
  b.base(97.5, 45.5, 0, { small: true, geysers: 1 });
  b.camp(38, 22, 'small');
  b.camp(74, 25, 'medium');
  b.camp(90, 44, 'small');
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
  { id: 'tallwood', name: 'Tallwood', players: 2, desc: '1v1: mossy floors between giant trees and three towers to hold.', build: tallwood },
  { id: 'backyard', name: 'Backyard', players: 2, desc: '1v1: a sunny lawn where hedges open into short cuts.', build: backyard },
  { id: 'beehive', name: 'Beehive', players: 2, desc: '1v1: chambers of comb where every wax wall breaks.', build: beehive },
  { id: 'frostline', name: 'Frostline', players: 2, desc: '1v1: a frozen lake splits the front into two lanes.', build: frostline },
  { id: 'salt-pan', name: 'Salt Pan', players: 2, desc: '1v1: a tiny flat pan built for fast rushes.', build: saltPan },
  { id: 'mistwood', name: 'Mistwood', players: 2, desc: '1v1: jungle trails and a rocky stream with three fords.', build: mistwood },
  { id: 'red-canyon', name: 'Red Canyon', players: 2, desc: '1v1: a long canyon with one narrow gate and a high road.', build: redCanyon },
  { id: 'lantern-hollow', name: 'Lantern Hollow', players: 2, desc: '1v1: autumn woods with a short cut behind thin trees.', build: lanternHollow },
  { id: 'frozen-ferry', name: 'Frozen Ferry', players: 2, desc: '1v1: a frozen river with three guarded crossings.', build: frozenFerry },
  { id: 'red-idol-pass', name: 'Red Idol Pass', players: 2, desc: '1v1: a narrow gorge or the long ring road.', build: redIdolPass },
  { id: 'skyreef-drift', name: 'Skyreef Drift', players: 2, desc: '1v1: floating islands, won in the air.', build: skyreefDrift },
  { id: 'twin-craters', name: 'Twin Craters', players: 2, desc: '1v1: elevated mains, shared shelf expansions.', build: twinCraters },
  { id: 'caldera', name: 'Caldera', players: 3, desc: '3 players: lava rivers split a round volcano into three realms.', build: caldera },
  { id: 'four-corners', name: 'Four Corners', players: 4, desc: '4 players: free-for-all or 2v2 from four corner fortresses.', build: fourCorners },
  { id: 'coral-isles', name: 'Coral Isles', players: 4, desc: '4 players: islands joined by narrow sandbars.', build: coralIsles },
  { id: 'moonlit-moor', name: 'Moonlit Moor', players: 4, desc: '4 players: willow swamps and graveyards around an open moor.', build: moonlitMoor },
  { id: 'four-shrines', name: 'Four Shrines', players: 4, desc: '4 players: every side has a walled shrine worth clearing.', build: fourShrines },
  { id: 'golden-steppe', name: 'Golden Steppe', players: 6, desc: '6 players: an open grassland with few cliffs.', build: goldenSteppe },
  { id: 'eight-kingdoms', name: 'Eight Kingdoms', players: 8, desc: '8 players: a huge realm of hill keeps around a sunken heartland.', build: eightKingdoms },
  { id: 'sleeping-giants', name: 'Sleeping Giants', players: 8, desc: '8 players: giant ruins deep in the forest and long roads.', build: sleepingGiants },
];

const cache = new Map<string, GameMap>();

export function loadMap(id: string): GameMap {
  let m = cache.get(id);
  if (!m) {
    const { map, warnings } = buildMapWithWarnings(id);
    for (const w of warnings) console.warn(w);
    cache.set(id, (m = map));
  }
  return m;
}

export function buildMapWithWarnings(id: string): { map: GameMap; warnings: string[] } {
  const b = (MAPS.find((x) => x.id === id) ?? MAPS[0]).build();
  return { map: b.build(), warnings: b.warnings };
}
