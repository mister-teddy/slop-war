#!/usr/bin/env node

// packages/mcp/src/server.ts
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";

// packages/api/src/rules.ts
var TIER_LIMITS = {
  1: {
    supply: [0.5, 2],
    sizes: ["small", "medium"],
    premium: 0,
    abilities: 1,
    effects: { summon: false, control: false, stun: false, wall: false },
    earliest: 120
  },
  2: {
    supply: [1, 4],
    sizes: ["small", "medium", "large"],
    premium: 0.15,
    abilities: 2,
    effects: { summon: true, control: false, stun: true, wall: true },
    earliest: 300
  },
  3: {
    supply: [2, 8],
    sizes: ["medium", "large", "massive"],
    premium: 0.3,
    abilities: 3,
    effects: { summon: true, control: true, stun: true, wall: true },
    earliest: 540
  }
};
var HERO = {
  limits: { supply: [3, 6], sizes: ["small", "medium", "large"], abilities: 4, effects: TIER_LIMITS[1].effects },
  /** Experience (the mineral value of what fell nearby) needed for level 1, 2, ... */
  xp: [0, 200, 600, 1300, 2400, 4e3],
  /** Heroes nearby share it, but between no more than this many. */
  sharers: 2,
  /** Extra health and damage per level after the first. */
  growth: 0.1,
  /** Share of full health a hero heals back by itself each second. */
  regen: 5e-3,
  /** Tiles from a dying enemy that still count. */
  reach: 10,
  /** Creeps teach nothing from this level on. */
  creepCap: 4,
  /** Share of cost and time to train a fallen hero again. */
  revive: 0.6,
  /** A hero costs the average of what it is worth at these levels. */
  pricedAt: [1, 3],
  /** Longest a hero takes to train, in seconds. */
  trainTime: 55
};
var UNIT_BOUNDS = {
  hp: [1, 1500],
  armor: [0, 5],
  shields: [0, 1e3],
  energyMax: [25, 250],
  speed: [0, 6],
  sight: [2, 14],
  weaponRange: [0.1, 14],
  weaponCooldown: [0.1, 30],
  weaponDamage: [1, 300],
  weaponHits: [1, 8],
  splashRadius: [0.25, 3],
  cargo: [1, 16],
  limit: [1, 3],
  abilityRange: [0, 14],
  abilityEnergy: [0, 250],
  abilityCooldown: [0, 300],
  effectRadius: [0.25, 6],
  effectDuration: [0.1, 60]
};
var ART_LIMITS = {
  parts: 96,
  /** How far a unit's art may reach from its centre, in collision radii (after `scale`): big units may be drawn past their collision circle. */
  reach: { small: 1.6, medium: 2, large: 2.6, massive: 3.4 },
  /** A building's art past 1 leaves its footprint (a warning); past this it is an error. */
  buildingReach: 1.6,
  /** Colours in one gradient. */
  stops: 5,
  tracksPerAnim: 8,
  keysPerTrack: 12
};
var SOUND_LIMITS = {
  tones: 6,
  duration: 2,
  freq: [20, 8e3]
};

// packages/check/src/schema.ts
var REF_NOUN = { units: "unit", buildings: "building", research: "research" };
var num = (min, max, int = false) => ({ t: "number", ...min !== void 0 && { min }, ...max !== void 0 && { max }, int });
var bound = (b) => num(b[0], b[1]);
var str = { t: "string", nonEmpty: true };
var bool = { t: "boolean" };
var ref = (to) => ({ t: "ref", to });
var en = (...values) => ({ t: "enum", values });
var arr = (of, min, max) => ({ t: "array", of, ...min !== void 0 && { min }, ...max !== void 0 && { max } });
var obj = (fields) => ({
  t: "object",
  fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, Array.isArray(v) ? { spec: v[0], required: true } : { spec: v }]))
});
var req = (s) => [s, "required"];
var shape = (name, fields) => ({ ...obj(fields), name });
var ATTR = ["light", "armored", "bio", "mech", "massive", "psionic"];
var ZONE_LOOKS = Object.keys({ field: 1, sparks: 1 });
var LOOKS = Object.keys({ bullet: 1, shell: 1, spit: 1, feather: 1, bubble: 1, spike: 1, orb: 1, beam: 1, pea: 1, firepea: 1, axe: 1, stone: 1, icicle: 1, leaf: 1, firepot: 1, spirit: 1 });
var MATTERS = Object.keys({ sparks: 1, splinters: 1, goo: 1, petals: 1, leaves: 1, feathers: 1, stars: 1, snow: 1, embers: 1, bones: 1, dust: 1, wax: 1, mist: 1, lightning: 1, pixels: 1 });
var LEVEL = en(...Object.values({ 1: 1, 3: 3, 5: 5 }));
var B = UNIT_BOUNDS;
var bonus = obj(Object.fromEntries([...ATTR, "structure", "summoned"].map((a) => [a, num(0, 200)])));
var STATUS = shape("Status", {
  speed: num(-0.9, 1),
  attackSpeed: num(-0.9, 1),
  damage: num(-0.9, 1),
  armor: num(-5, 5),
  root: bool,
  stun: bool,
  blind: bool,
  cloak: bool,
  dot: num(0, 100),
  hot: num(0, 100),
  control: bool,
  taunt: bool,
  leech: num(0, 1),
  energy: num(0, 10)
});
var FX = shape("Fx", { matter: req(en(...MATTERS)), color: req({ t: "color" }), glow: { t: "color" } });
var WEAPON = shape("Weapon", {
  name: req(str),
  damage: req(bound(B.weaponDamage)),
  hits: num(B.weaponHits[0], B.weaponHits[1], true),
  cooldown: req(bound(B.weaponCooldown)),
  range: req(bound(B.weaponRange)),
  minRange: num(0.5, 8),
  suicide: bool,
  targets: req(en("ground", "air", "both")),
  bonus,
  splash: obj({ radius: req(bound(B.splashRadius)), falloff: en("none", "linear"), friendly: bool }),
  line: obj({ width: req(num(0.2, 2.5)) }),
  cone: obj({ arc: req(num(15, 180)), friendly: bool }),
  bounce: obj({ count: req(num(1, 5, true)), range: req(num(1, 6)), decay: num(0.2, 1) }),
  slow: obj({ amount: req(num(0.05, 0.75)), duration: req(num(0.1, 10)) }),
  onHit: obj({ status: req(STATUS), duration: req(num(0.1, 15)) }),
  fireWhileMoving: bool,
  loot: num(1, 20, true),
  projectile: obj({ speed: req(num(1, 40)), look: req(en(...LOOKS)) }),
  fx: FX
});
var dur = bound(B.effectDuration);
var EFFECT = {
  t: "tagged",
  tag: "kind",
  name: "Effect",
  variants: {
    damage: obj({ kind: req(str), amount: req(num(0, 500)), bonus }),
    dispel: obj({ kind: req(str) }),
    heal: obj({ kind: req(str), amount: req(num(1, 500)) }),
    barrier: obj({ kind: req(str), amount: req(num(1, 500)), duration: req(dur) }),
    energy: obj({ kind: req(str), amount: req(num(-200, 200)), damage: num(0.1, 3) }),
    shields: obj({ kind: req(str), amount: req(num(-500, 500)) }),
    status: obj({ kind: req(str), status: req(STATUS), duration: req(dur) }),
    area: obj({ kind: req(str), radius: req(bound(B.effectRadius)), affects: req(en("enemies", "allies", "all")), effect: req({ t: "lazy", get: () => EFFECT }) }),
    cone: obj({ kind: req(str), radius: req(num(1, 10)), arc: req(num(15, 180)), affects: req(en("enemies", "allies", "all")), effect: req({ t: "lazy", get: () => EFFECT }) }),
    line: obj({ kind: req(str), length: req(num(1, 12)), width: req(num(0.2, 3)), affects: req(en("enemies", "allies", "all")), effect: req({ t: "lazy", get: () => EFFECT }) }),
    zone: obj({ kind: req(str), radius: req(bound(B.effectRadius)), duration: req(num(0.5, 30)), every: num(0.2, 5), affects: req(en("enemies", "allies", "all")), effect: req({ t: "lazy", get: () => EFFECT }), look: en(...ZONE_LOOKS) }),
    wall: obj({ kind: req(str), radius: req(num(0.5, 2.5)), duration: req(num(1, 20)) }),
    delay: obj({ kind: req(str), seconds: req(num(0.1, 10)), effect: req({ t: "lazy", get: () => EFFECT }) }),
    projectile: obj({ kind: req(str), speed: req(num(1, 40)), look: req(en(...LOOKS)), effect: req({ t: "lazy", get: () => EFFECT }) }),
    channel: obj({ kind: req(str), duration: req(dur), every: req(num(0.1, 5)), effect: req({ t: "lazy", get: () => EFFECT }), leash: num(1, 16) }),
    sequence: obj({ kind: req(str), effects: req(arr({ t: "lazy", get: () => EFFECT }, 1, 6)) }),
    summon: obj({ kind: req(str), unit: req(ref("units")), count: req(num(1, 8, true)), duration: dur, uses: en("corpses") }),
    pull: obj({ kind: req(str), distance: req(num(0.5, 12)) }),
    push: obj({ kind: req(str), distance: req(num(0.5, 12)) }),
    blink: obj({ kind: req(str), distance: req(num(0.5, 14)) }),
    reveal: obj({ kind: req(str), radius: req(num(1, 14)), duration: req(dur) }),
    mode: obj({ kind: req(str), to: req(str) })
  }
};
var ONLY = obj({ air: bool, ground: bool, attributes: arr(en(...ATTR), 1, 4), units: bool });
var AURA = shape("Aura", {
  radius: req(num(1, 10)),
  affects: req(en("allies", "enemies", "all")),
  status: req(STATUS),
  only: ONLY,
  level: LEVEL,
  fx: FX
});
var ABILITY = shape("Ability", {
  name: req(str),
  desc: req(str),
  target: req(en("self", "point", "unit", "ally", "enemy")),
  range: bound(B.abilityRange),
  energy: bound(B.abilityEnergy),
  cooldown: bound(B.abilityCooldown),
  hp: num(1, 200),
  only: ONLY,
  effect: req(EFFECT),
  research: ref("research"),
  level: LEVEL,
  autocast: bool,
  fx: FX
});
var coord = num(-16, 16);
var point = { t: "tuple", of: [coord, coord] };
var stops = req(arr({ t: "paint", solid: true }, 2, ART_LIMITS.stops));
var GRADIENT = {
  t: "tagged",
  tag: "kind",
  variants: {
    linear: obj({ kind: req(str), from: req(point), to: req(point), stops }),
    radial: obj({ kind: req(str), x: req(coord), y: req(coord), r: req(num(0.01, 16)), stops })
  }
};
var partBase = { part: str, fill: { t: "paint" }, stroke: { t: "paint" }, width: num(0.01, 5) };
var withName = (name, variants) => Object.fromEntries(Object.entries(variants).map(([k, o]) => [k, { ...o, name }]));
var CURVE_SEG = shape("CurveSegment", { cp1: req(point), cp2: point, to: req(point) });
var SHAPE = {
  t: "tagged",
  tag: "shape",
  name: "Shape",
  variants: withName("PartBase", {
    circle: obj({ shape: req(str), ...partBase, x: req(coord), y: req(coord), r: req(num(0.01, 16)) }),
    ellipse: obj({ shape: req(str), ...partBase, x: req(coord), y: req(coord), rx: req(num(0.01, 16)), ry: req(num(0.01, 16)), rotate: num(-360, 360) }),
    rect: obj({ shape: req(str), ...partBase, x: req(coord), y: req(coord), w: req(num(0.01, 32)), h: req(num(0.01, 32)), round: num(0, 1), rotate: num(-360, 360) }),
    poly: obj({ shape: req(str), ...partBase, points: req(arr(point, 3, 24)) }),
    line: obj({ shape: req(str), ...partBase, from: req(point), to: req(point) }),
    curve: obj({ shape: req(str), ...partBase, start: req(point), segments: req(arr(CURVE_SEG, 1, 16)), closed: bool })
  })
};
var TRACK = shape("Track", {
  part: req(str),
  period: req(num(0.1, 10)),
  keys: req(arr(shape("Keyframe", { t: req(num(0, 1)), dx: num(-0.5, 0.5), dy: num(-0.5, 0.5), rotate: num(-360, 360), scale: num(0.05, 2.5), stretch: num(0.4, 2.5), alpha: num(0, 1) }), 2, ART_LIMITS.keysPerTrack))
});
var clips = arr(TRACK, 0, ART_LIMITS.tracksPerAnim);
var CLIPS = Object.keys({ idle: 1, move: 1, attack: 1, death: 1 });
var drawing = { parts: req(arr(SHAPE, 1, ART_LIMITS.parts)), anim: shape("Clips", { idle: clips, move: clips, attack: clips, death: clips }) };
var scale = num(0.1, ART_LIMITS.reach.massive);
var DRAWING = shape("Drawing", drawing);
var PICTURE = shape("Picture", { ...drawing, scale });
var FACINGS = Object.keys({ s: 1, se: 1, e: 1, ne: 1, n: 1 });
var SPRITE = {
  t: "tagged",
  tag: "view",
  name: "Sprite",
  default: "top",
  variants: {
    top: shape("TopSprite", { view: str, ...drawing, scale }),
    "3/4": shape("ThreeQuarterSprite", { view: req(str), facings: req(obj(Object.fromEntries(FACINGS.map((f) => [f, req(DRAWING)])))), scale })
  }
};
var MODE = shape("Mode", {
  name: req(str),
  switchTime: req(num(0, 10)),
  speed: bound(B.speed),
  armor: bound(B.armor),
  weapons: arr(WEAPON, 0, 3),
  air: bool,
  hidden: bool,
  art: SPRITE
});
var TONE = shape("Tone", {
  wave: req(en("sine", "square", "saw", "triangle", "noise")),
  freq: { t: "numOrPair", min: SOUND_LIMITS.freq[0], max: SOUND_LIMITS.freq[1] },
  duration: req(num(0.01, SOUND_LIMITS.duration)),
  delay: num(0, 1.5),
  attack: num(0, 1),
  gain: num(0, 1),
  filter: obj({ type: req(en("lowpass", "highpass", "bandpass")), freq: req(num(20, 12e3)) })
});
var SOUND = arr(TONE, 1, SOUND_LIMITS.tones);
var SOUNDS = shape("Sounds", { attack: SOUND, death: SOUND, ready: SOUND, ability: { t: "record", of: SOUND } });
var UNIT = shape("UnitDef", {
  name: req(str),
  desc: req(str),
  tier: req(num(1, 3, true)),
  from: ref("buildings"),
  morphFrom: ref("units"),
  mergeFrom: arr(ref("units"), 2, 4),
  requires: arr(ref("buildings")),
  supply: req(num(0, 8)),
  hp: req(bound(B.hp)),
  armor: req(bound(B.armor)),
  shields: bound(B.shields),
  energy: obj({ max: req(bound(B.energyMax)), start: req(num(0, 250)) }),
  speed: req(bound(B.speed)),
  sight: req(bound(B.sight)),
  size: req(en("small", "medium", "large", "massive")),
  air: bool,
  attributes: req(arr(en(...ATTR), 0, 4)),
  weapons: arr(WEAPON, 0, 3),
  abilities: { t: "record", of: ABILITY },
  modes: { t: "record", of: MODE },
  onDeath: EFFECT,
  invulnerable: bool,
  aura: AURA,
  hero: bool,
  night: STATUS,
  openBack: num(0.25, 1),
  cargo: num(B.cargo[0], B.cargo[1], true),
  detector: bool,
  cloaked: bool,
  worker: bool,
  hangar: obj({ unit: req(ref("units")), max: req(num(1, 8, true)), build: req(num(1, 60)), range: req(num(3, 12)) }),
  gas: en("none", "low", "normal", "high", "only"),
  limit: num(B.limit[0], B.limit[1], true),
  art: req(SPRITE),
  sound: SOUNDS
});
var BUILDING = shape("BuildingDef", {
  name: req(str),
  desc: req(str),
  role: req(en("townhall", "supply", "gas", "production", "tech", "research", "defense", "utility")),
  footprint: req(en("small", "medium", "large")),
  techLevel: num(2, 3, true),
  upgradeOf: ref("buildings"),
  requires: arr(ref("buildings")),
  trains: arr(ref("units")),
  hp: req(num(1, 3e3)),
  armor: req(bound(B.armor)),
  shields: bound(B.shields),
  weapons: arr(WEAPON, 0, 2),
  aura: AURA,
  detector: bool,
  cargo: num(1, 8, true),
  field: num(2, 10),
  spread: num(2, 14),
  uproot: ref("units"),
  gas: en("none", "low", "normal", "high", "only"),
  art: req(PICTURE),
  sound: SOUNDS
});
var RESEARCH = shape("ResearchDef", {
  name: req(str),
  desc: req(str),
  at: req(ref("buildings")),
  tier: req(num(1, 3, true)),
  requires: arr(ref("buildings")),
  unit: req(ref("units")),
  stats: obj({ hp: num(1, 300), armor: num(1, 3), shields: num(1, 200), speed: num(0.1, 2), sight: num(1, 4), range: num(0.5, 3) }),
  unlocks: str
});
var RACE = shape("RaceDef", {
  id: req(str),
  name: req(str),
  desc: req(str),
  theme: req(str),
  emblem: req(PICTURE),
  fx: shape("RaceFx", { hit: FX, cast: FX, death: FX, ground: FX }),
  mechanics: req(shape("RaceMechanics", {
    build: req(en("construct", "crew", "summon", "morph")),
    production: req(en("queue", "eggs")),
    placement: req(en("anywhere", "field", "ground")),
    sustain: req(en("repair", "shields", "regenerate")),
    heroes: en("tech", "free")
  })),
  worker: req(ref("units")),
  townhall: req(ref("buildings")),
  // Members are validated individually (each has its own source location).
  units: req({ t: "record", of: { t: "lazy", get: () => ({ t: "boolean" }) } }),
  buildings: req({ t: "record", of: { t: "lazy", get: () => ({ t: "boolean" }) } }),
  research: req({ t: "record", of: { t: "lazy", get: () => ({ t: "boolean" }) } })
});
var literal = (v) => typeof v === "string" ? `'${v}'` : String(v);
function variantOf(spec, value) {
  const tag = (value && typeof value === "object" ? value[spec.tag] : void 0) ?? spec.default;
  return typeof tag === "string" && Object.hasOwn(spec.variants, tag) ? spec.variants[tag] : void 0;
}

// packages/check/src/codex.ts
function parseDocs(src) {
  const docs2 = {};
  const parents = {};
  let owner = null;
  let pending = null;
  let last = null;
  const put = (key) => {
    if (owner && last) (docs2[owner] ??= {})[key] = last;
    last = null;
  };
  for (const raw of src.split("\n")) {
    const line = raw.trim();
    const head = /^(?:export )?(?:interface|type) (\w+)(?:<.*?>)?(?: extends ([\w, ]+))?/.exec(raw);
    if (head) {
      owner = head[1];
      if (head[2]) parents[owner] = head[2].split(",").map((p) => p.trim());
      last = null;
      continue;
    }
    if (pending) {
      const end = line.includes("*/");
      pending.push(line.replace(/\*\/.*$/, "").replace(/^\*\s?/, ""));
      if (end) {
        last = pending.join(" ").replace(/\s+/g, " ").trim();
        pending = null;
      }
      continue;
    }
    if (line.startsWith("/**")) {
      const body = line.slice(3);
      if (body.includes("*/")) last = body.replace(/\*\/.*$/, "").trim();
      else pending = [body.trim()];
      continue;
    }
    const field = /^ {2}(\w+)\??:/.exec(raw);
    if (field) put(field[1]);
    const variant = /^ {2}\| \(?(?:\w+ & )?\{ (?:kind|shape): '(\w+)'/.exec(raw);
    if (variant) put(variant[1]);
    if (raw.startsWith("}")) owner = null;
  }
  const inherit = (name) => docs2[name] = Object.assign({}, ...(parents[name] ?? []).map(inherit), docs2[name]);
  for (const name of Object.keys(parents)) inherit(name);
  return docs2;
}
var resolve = (s) => s.t === "lazy" ? resolve(s.get()) : s;
function objectOf(spec, tag) {
  const s = resolve(spec);
  if (s.t === "object") return s;
  if (s.t === "tagged") return variantOf(s, { [s.tag]: tag }) ?? null;
  return null;
}
var fmt = (n) => String(+n.toFixed(3));
function typeLabel(spec, depth = 0) {
  const s = resolve(spec);
  switch (s.t) {
    case "number":
      return `${s.int ? "whole number" : "number"}${s.min !== void 0 && s.max !== void 0 ? ` ${fmt(s.min)}..${fmt(s.max)}` : ""}`;
    case "string":
      return "string";
    case "ref":
      return `${REF_NOUN[s.to]} id`;
    case "boolean":
      return "boolean";
    case "enum":
      return s.values.map(literal).join(" | ");
    case "array": {
      const lim = s.max !== void 0 ? ` (${s.min ? `${s.min}..` : "max "}${s.max})` : "";
      const item = typeLabel(s.of, depth + 1);
      return `${item.includes(" | ") ? `(${item})` : item}[]${lim}`;
    }
    case "tuple":
      return `[${s.of.map((x) => typeLabel(x, depth + 1)).join(", ")}]`;
    case "record":
      return `{ [id]: ${typeLabel(s.of, depth + 1)} }`;
    case "numOrPair":
      return `number ${fmt(s.min)}..${fmt(s.max)} or [start, end]`;
    case "color":
      return "'#rrggbb'";
    case "paint":
      return "'#rrggbb' | 'team' | 'team-dark' | 'team-light' | gradient";
    case "tagged":
      return s.name ?? `{ ${s.tag}: ... }`;
    case "object":
      if (s.name) return s.name;
      if (depth > 1) return "{ ... }";
      return `{ ${Object.entries(s.fields).map(([k, f]) => `${k}${f.required ? "" : "?"}: ${typeLabel(f.spec, depth + 1)}`).join("; ")} }`;
    case "lazy":
      return typeLabel(s.get(), depth);
    default:
      return s;
  }
}
function fieldsOf(spec, docs2, tag) {
  const o = objectOf(spec, tag);
  if (!o) return [];
  return Object.entries(o.fields).map(([key, f]) => ({ key, spec: f.spec, required: !!f.required, type: typeLabel(f.spec), doc: o.name && docs2[o.name]?.[key] || void 0 }));
}
function variantDoc(spec, value, docs2) {
  const s = resolve(spec);
  if (s.t !== "tagged") return void 0;
  const own = s.variants[value]?.name;
  return s.name && docs2[s.name]?.[value] || own && docs2[own]?.[s.tag] || void 0;
}
function namedTypes(...roots) {
  const found = /* @__PURE__ */ new Map();
  const visit = (spec) => {
    const s = resolve(spec);
    if (s.t === "array" || s.t === "record") visit(s.of);
    else if (s.t === "tuple") s.of.forEach(visit);
    if (s.t !== "object" && s.t !== "tagged") return;
    if (s.name) {
      if (found.has(s.name)) return;
      found.set(s.name, s);
    }
    for (const o of s.t === "object" ? [s] : Object.values(s.variants)) for (const f of Object.values(o.fields)) visit(f.spec);
  };
  roots.forEach(visit);
  return [...found].map(([name, spec]) => ({ title: name.replace(/Def$/, ""), spec }));
}
var CODEX = namedTypes(UNIT, BUILDING, RESEARCH, RACE);
function describeApi(docs2, only) {
  const out = ["Units of measure: distances in tiles, speeds in tiles/s, times in seconds, percentages 0..1. Costs are computed, never written.", `A gradient is { kind: 'linear', from: [x, y], to: [x, y], stops } or { kind: 'radial', x, y, r, stops }; stops are 2 to ${ART_LIMITS.stops} colours, '#rrggbb' or team ones, spread evenly.`, ""];
  const line = (f) => `  ${f.key}${f.required ? "*" : ""}: ${f.type}${f.doc ? `. ${f.doc}` : ""}`;
  for (const { title, spec } of CODEX) {
    if (only && only.toLowerCase() !== title.toLowerCase()) continue;
    const s = resolve(spec);
    if (s.t === "tagged") {
      out.push(`${title}: pick one by '${s.tag}'`);
      for (const [v, o] of Object.entries(s.variants)) {
        const doc = variantDoc(s, v, docs2);
        out.push(`  ${s.tag}: '${v}'${v === s.default ? " (default)" : ""}${doc ? `. ${doc}` : ""}`);
        for (const f of fieldsOf(o, docs2)) if (f.key !== s.tag) out.push(`  ${line(f)}`);
      }
    } else {
      out.push(`${title}`);
      for (const f of fieldsOf(s, docs2)) out.push(line(f));
    }
    out.push("");
  }
  return out.join("\n").trim();
}

// packages/mcp/src/api-docs.ts
var apiTypesSource = () => "// The Slop War content contract. Everything a race, unit or building can be is described\n// here. Costs are never written by content authors: the checker prices every unit from\n// its stats, abilities and tier (see @slopwar/check), so a \"god unit\" is legal but expensive.\n//\n// Units of measure (same everywhere):\n//   distances / ranges / radii: tiles        speeds: tiles per second\n//   times / cooldowns / durations: seconds   percentages: 0..1 (0.3 = 30 %)\n\n/** Tech tier. Tier 1 is available from the start; tiers 2 and 3 are unlocked by the\n * race's tech-level buildings, whose cost and build time are fixed by the engine. */\nexport type Tier = 1 | 2 | 3;\n\nexport type Attribute = 'light' | 'armored' | 'bio' | 'mech' | 'massive' | 'psionic';\n/** What bonus damage can key on: a unit attribute, any building, or any unit an ability or hangar summoned. */\nexport type BonusTag = Attribute | 'structure' | 'summoned';\nexport type Bonus = Partial<Record<BonusTag, number>>;\nexport type TargetFilter = 'ground' | 'air' | 'both';\n/** Collision size. 'massive' is tier 3 only. */\nexport type Size = 'small' | 'medium' | 'large' | 'massive';\n/** Footprint of a building, in tiles: small 2x2, medium 3x3, large 5x5. */\nexport type Footprint = 'small' | 'medium' | 'large';\n\n// ---------------------------------------------------------------------------\n// Race mechanics: engine-provided rules a race picks from (each pick changes how the\n// engine runs that race). New options are added by the engine, never by content.\n// ---------------------------------------------------------------------------\n\nexport interface RaceMechanics {\n  /** How workers make buildings.\n   *  'construct': the worker stays until the building is finished (can repair).\n   *  'crew': like 'construct', but up to 3 workers share a site; each one after the first adds 40 % speed.\n   *  'summon': the worker starts it and is free immediately; it builds itself.\n   *  'morph': the worker is consumed and becomes the building.\n   *  What the worker gives up (its mining time, or itself) comes off the building's price. */\n  build: 'construct' | 'crew' | 'summon' | 'morph';\n  /** How units are produced.\n   *  'queue': buildings train units one after another from a queue.\n   *  'eggs': the townhall lays eggs over time; any egg can hatch into any unlocked unit. */\n  production: 'queue' | 'eggs';\n  /** Where buildings may be placed.\n   *  'anywhere': any buildable ground.\n   *  'field': inside the field of a building with `field` set (power-pylon style).\n   *  'ground': on the race's own spreading ground (created by buildings with `spread`). */\n  placement: 'anywhere' | 'field' | 'ground';\n  /** How the race recovers health.\n   *  'repair': workers repair mechanical units and buildings.\n   *  'shields': units and buildings may have regenerating shields.\n   *  'regenerate': everything slowly heals over time. */\n  sustain: 'repair' | 'shields' | 'regenerate';\n  /** How many heroes may be out at once (always one of each).\n   *  'tech' (default): one per tech level.\n   *  'free': all of them. */\n  heroes?: 'tech' | 'free';\n}\n\n// ---------------------------------------------------------------------------\n// Combat\n// ---------------------------------------------------------------------------\n\nexport interface Weapon {\n  name: string;\n  /** Damage per hit, before armor. */\n  damage: number;\n  /** Hits per attack; armor applies to each hit. Default 1. */\n  hits?: number;\n  /** Seconds between attacks. */\n  cooldown: number;\n  /** Attack range in tiles. 1 or less is melee. */\n  range: number;\n  /** Can't hit targets closer than this (artillery). */\n  minRange?: number;\n  /** The attacker dies when it hits (suicide bomber). Priced as one burst, not damage over time. */\n  suicide?: boolean;\n  targets: TargetFilter;\n  /** Extra damage per hit against an attribute, buildings or summoned units. */\n  bonus?: Bonus;\n  /** Damage also hits everything within `radius` of the target. */\n  splash?: { radius: number; falloff?: 'none' | 'linear'; /** Also hurts own units. */ friendly?: boolean };\n  /** Penetrates along a line from attacker to max `range`, hitting enemies within `width` tiles. */\n  line?: { width: number };\n  /** Cleaves or sprays a forward cone of `arc` degrees out to `range`. */\n  cone?: { arc: number; /** Also hurts own units. */ friendly?: boolean };\n  /** Chains to up to `count` additional enemies within `range` tiles; each jump multiplies damage by `decay` (default 0.7). */\n  bounce?: { count: number; range: number; decay?: number };\n  /** Each hit slows the target. */\n  slow?: { amount: number; duration: number };\n  /** Each hit applies a status effect to the primary target. */\n  onHit?: { status: Status; duration: number };\n  /** Fires while moving without stopping to turn and plant. */\n  fireWhileMoving?: boolean;\n  /** Minerals its owner gains for each attack that hits an enemy building. */\n  loot?: number;\n  /** Drawn projectile; omitted = instant hit (beam, bite, bullet). */\n  projectile?: { speed: number; look: ProjectileLook };\n  /** What its hits throw. Default: the race's `fx.hit`. */\n  fx?: Fx;\n}\n\n/** `shell`, `spit`, `stone`, `axe` and `firepot` fly in an arc; the others fly straight. */\nexport type ProjectileLook =\n  | 'bullet' | 'shell' | 'spit' | 'feather' | 'bubble' | 'spike' | 'orb' | 'beam' | 'pea' | 'firepea'\n  | 'axe' | 'stone' | 'icicle' | 'leaf' | 'firepot' | 'spirit';\n\n/** What an effect is made of: it decides the particles, how they move, and the mark they leave. */\nexport type FxMatter =\n  | 'sparks' | 'splinters' | 'goo' | 'petals' | 'leaves' | 'feathers' | 'stars'\n  | 'snow' | 'embers' | 'bones' | 'dust' | 'wax' | 'mist' | 'lightning' | 'pixels';\nexport interface Fx {\n  matter: FxMatter;\n  color: Color;\n  /** Colour of its light. Default: `color`. */\n  glow?: Color;\n}\n/** A race's effects. A weapon, ability or aura with its own `fx` wins over these. */\nexport interface RaceFx {\n  hit?: Fx;\n  cast?: Fx;\n  death?: Fx;\n  /** What its ground is made of (placement: 'ground'). */\n  ground?: Fx;\n}\n/** How a zone looks: a glowing field on the ground, or balls of lightning circling its centre (best on a zone that follows a unit). */\nexport type ZoneLook = 'field' | 'sparks';\n\n// ---------------------------------------------------------------------------\n// Abilities: built from typed effect blocks. The checker prices each block, so\n// abilities are part of the unit's cost. `U` = this race's unit ids (for summon).\n// ---------------------------------------------------------------------------\n\nexport interface Status {\n  /** Movement speed change, e.g. -0.5 = 50 % slower, 0.3 = 30 % faster. */\n  speed?: number;\n  /** Attack speed change, same convention. */\n  attackSpeed?: number;\n  /** Damage dealt change, same convention. */\n  damage?: number;\n  /** Flat armor change. */\n  armor?: number;\n  /** Cannot move. */\n  root?: boolean;\n  /** Cannot move, attack or cast. */\n  stun?: boolean;\n  /** Attack range becomes melee. */\n  blind?: boolean;\n  /** Hidden unless detected. */\n  cloak?: boolean;\n  /** Damage per second. */\n  dot?: number;\n  /** Healing per second. */\n  hot?: number;\n  /** The caster controls the target (channeled). Tier 3 only. */\n  control?: boolean;\n  /** Must attack the caster, ignoring orders. */\n  taunt?: boolean;\n  /** Heals for this share of the damage it deals. */\n  leech?: number;\n  /** Extra energy per second. */\n  energy?: number;\n}\n\nexport type Effect<U extends string = never> =\n  | { kind: 'damage'; amount: number; bonus?: Bonus }\n  | { kind: 'heal'; amount: number }\n  /** Removes the statuses and barrier the target's own side gave it (on an enemy), or that enemies put on it (on an ally). */\n  | { kind: 'dispel' }\n  | { kind: 'barrier'; amount: number; duration: number }\n  /** Negative `amount` drains energy; `damage` then hurts the target per point actually drained (Feedback). */\n  | { kind: 'energy'; amount: number; damage?: number }\n  /** Positive `amount` restores shields; negative strips them without touching health (EMP). */\n  | { kind: 'shields'; amount: number }\n  | { kind: 'status'; status: Status; duration: number }\n  | { kind: 'area'; radius: number; affects: 'enemies' | 'allies' | 'all'; effect: Effect<U> }\n  | { kind: 'cone'; radius: number; arc: number; affects: 'enemies' | 'allies' | 'all'; effect: Effect<U> }\n  | { kind: 'line'; length: number; width: number; affects: 'enemies' | 'allies' | 'all'; effect: Effect<U> }\n  /** Persistent ground zone that pulses `effect` every `every` seconds (default 0.5) for `duration` seconds. */\n  | { kind: 'zone'; radius: number; duration: number; every?: number; affects: 'enemies' | 'allies' | 'all'; effect: Effect<U>; look?: ZoneLook }\n  /** Temporary impassable ground barrier (Force Field) of `radius` tiles for `duration` seconds. Tier 2+. */\n  | { kind: 'wall'; radius: number; duration: number }\n  | { kind: 'delay'; seconds: number; effect: Effect<U> }\n  | { kind: 'projectile'; speed: number; look: ProjectileLook; effect: Effect<U> }\n  | { kind: 'channel'; duration: number; every: number; effect: Effect<U>; /** Breaks if the target gets farther than this. */ leash?: number }\n  | { kind: 'sequence'; effects: readonly Effect<U>[] }\n  /** `uses: 'corpses'` raises fresh bodies within 4 tiles instead: one unit per body, up to `count`. */\n  | { kind: 'summon'; unit: U; count: number; duration?: number; uses?: 'corpses' }\n  | { kind: 'pull'; distance: number }\n  | { kind: 'push'; distance: number }\n  | { kind: 'blink'; distance: number }\n  | { kind: 'reveal'; radius: number; duration: number }\n  /** Switch to one of the unit's `modes`, or back to its normal stats with 'base'. */\n  | { kind: 'mode'; to: string };\n\nexport type AbilityTarget = 'self' | 'point' | 'unit' | 'ally' | 'enemy';\n\n/** The hero levels that open something new. Effects follow the tiers: level 1 like tier 1, 3 like tier 2, 5 like tier 3. */\nexport type HeroStep = 1 | 3 | 5;\n\nexport interface Ability<U extends string = never, R extends string = never> {\n  name: string;\n  desc: string;\n  target: AbilityTarget;\n  /** Cast range in tiles (not needed for 'self'). */\n  range?: number;\n  energy?: number;\n  cooldown?: number;\n  /** Health the caster pays per cast (e.g. a stim). */\n  hp?: number;\n  /** Restrict what it may target or affect (e.g. heal 'bio' only, a stun that only hits air). */\n  only?: { air?: boolean; ground?: boolean; attributes?: readonly Attribute[]; units?: boolean };\n  effect: Effect<U>;\n  /** Research that unlocks this ability. */\n  research?: R;\n  /** Hero level that opens it (heroes only). Default 1. */\n  level?: HeroStep;\n  /** Cast automatically when useful (heals, auras). */\n  autocast?: boolean;\n  /** What its cast, zone and hits are made of. Default: the race's `fx.cast`. */\n  fx?: Fx;\n}\n\n/** Continuous status aura emitted around a unit or defense/utility building. Several sources of the same aura count once. */\nexport interface Aura {\n  /** Radius in tiles. */\n  radius: number;\n  affects: 'allies' | 'enemies' | 'all';\n  status: Status;\n  only?: Ability['only'];\n  /** Hero level that opens it (heroes only). Default 1. */\n  level?: HeroStep;\n  /** What it is made of. Default: the race's `fx.cast`. */\n  fx?: Fx;\n}\n\n/** An alternate stat block the unit switches to with a `mode` effect (siege, burrow, land...).\n * Only the fields given change; everything else stays. */\nexport interface Mode {\n  name: string;\n  /** Seconds to switch. */\n  switchTime: number;\n  speed?: number;\n  armor?: number;\n  weapons?: readonly Weapon[];\n  air?: boolean;\n  /** Hidden (burrowed / submerged). */\n  hidden?: boolean;\n  /** Optional sprite override while in this mode (e.g. deployed siege artillery or folded wings). */\n  art?: Sprite;\n}\n\n// ---------------------------------------------------------------------------\n// Art & sound: data, drawn and synthesized by the engine (SVG-like conventions).\n// Coordinates are normalized: for a unit, its collision circle is radius 1 and it faces +x (seen from above),\n// or toward each of its 5 facings (view: '3/4');\n// for a building, its footprint spans -1..1 in x and y and the art must stay inside it. A unit must stay within\n// ART_LIMITS.reach for its size (after `scale`). y points down, like SVG/canvas.\n// ---------------------------------------------------------------------------\n\nexport type Color = `#${string}`;\n/** A literal colour, or one derived from the owning player's team colour. */\nexport type PaintColor = Color | 'team' | 'team-dark' | 'team-light';\n/** Two or more colours, spread evenly from start to end. */\ntype Stops = readonly [PaintColor, PaintColor, ...PaintColor[]];\n/** Linear or radial gradient in sprite space. */\nexport type GradientPaint =\n  | { kind: 'linear'; from: readonly [number, number]; to: readonly [number, number]; stops: Stops }\n  | { kind: 'radial'; x: number; y: number; r: number; stops: Stops };\nexport type Paint = PaintColor | GradientPaint;\n\ninterface PartBase {\n  /** Name, so animations can move it. */\n  part?: string;\n  fill?: Paint;\n  stroke?: Paint;\n  /** Stroke width in unit space. */\n  width?: number;\n}\n/** A quadratic (`cp1`, `to`) or cubic (`cp1`, `cp2`, `to`) Bezier curve segment. */\nexport interface CurveSegment {\n  cp1: readonly [number, number];\n  cp2?: readonly [number, number];\n  to: readonly [number, number];\n}\nexport type Shape =\n  | (PartBase & { shape: 'circle'; x: number; y: number; r: number })\n  | (PartBase & { shape: 'ellipse'; x: number; y: number; rx: number; ry: number; rotate?: number })\n  /** x, y = top-left corner (like SVG); `rotate` turns it around its centre. */\n  | (PartBase & { shape: 'rect'; x: number; y: number; w: number; h: number; round?: number; rotate?: number })\n  | (PartBase & { shape: 'poly'; points: readonly (readonly [number, number])[] })\n  | (PartBase & { shape: 'line'; from: readonly [number, number]; to: readonly [number, number] })\n  | (PartBase & { shape: 'curve'; start: readonly [number, number]; segments: readonly CurveSegment[]; closed?: boolean });\n\nexport interface Keyframe {\n  /** 0..1 position within the loop (or over the one-shot 'death' clip). */\n  t: number;\n  dx?: number;\n  dy?: number;\n  /** Degrees. */\n  rotate?: number;\n  scale?: number;\n  /** Squash and stretch: 1.2 is taller and thinner, 0.8 is flat and wide. */\n  stretch?: number;\n  /** Opacity multiplier 0..1. */\n  alpha?: number;\n}\n/** Motion eases smoothly through its keys; two keys alone move at an even pace. */\nexport interface Track {\n  part: string;\n  /** Seconds per loop (for 'death', total duration of this track). */\n  period: number;\n  keys: readonly Keyframe[];\n}\nexport interface Clips {\n  idle?: readonly Track[];\n  move?: readonly Track[];\n  attack?: readonly Track[];\n  death?: readonly Track[];\n}\n/** Shapes and how they move. */\nexport interface Drawing {\n  parts: readonly Shape[];\n  /** Tracks per clip: idle, move, attack, and death (played once). */\n  anim?: Clips;\n}\ninterface Fit {\n  /** Multiplies every coordinate and size (default 1): draw at any size, then fit it. */\n  scale?: number;\n}\n/** Art that keeps one pose: a building or an emblem. */\nexport interface Picture extends Drawing, Fit {}\nexport interface TopSprite extends Picture {\n  /** Quick look: 1 drawing seen from above, facing +x, which the game rotates to any heading. */\n  view?: 'top';\n}\n/** Where a 3/4 drawing faces: s is toward the camera, n away from it. */\nexport type Facing = 's' | 'se' | 'e' | 'ne' | 'n';\n/** One drawing per facing, each with the ground below and light from the top left. */\nexport type Facings = Readonly<Record<Facing, Drawing>>;\nexport interface ThreeQuarterSprite extends Fit {\n  /** High-quality look: the classic RTS 3/4 view: 5 drawings (front, back, side and diagonals), mirrored to 8 facings. */\n  view: '3/4';\n  /** Mirrored to face sw, w and nw. Use the same part names in each so they move alike. */\n  facings: Facings;\n}\nexport type Sprite = TopSprite | ThreeQuarterSprite;\n\nexport interface Tone {\n  wave: 'sine' | 'square' | 'saw' | 'triangle' | 'noise';\n  /** Hz, or [start, end] for a sweep. Ignored for noise. */\n  freq?: number | readonly [number, number];\n  /** Seconds. */\n  duration: number;\n  delay?: number;\n  attack?: number;\n  /** 0..1 */\n  gain?: number;\n  filter?: { type: 'lowpass' | 'highpass' | 'bandpass'; freq: number };\n}\n/** One sound = up to 6 tones played together. */\nexport type Sound = readonly Tone[];\n\nexport interface Sounds {\n  attack?: Sound;\n  death?: Sound;\n  /** Played when the unit is created or selected. */\n  ready?: Sound;\n  /** Per ability id. */\n  ability?: Readonly<Record<string, Sound>>;\n}\n\n// ---------------------------------------------------------------------------\n// Units, buildings, research, race. Type parameters tie references together:\n//   U = unit ids, B = building ids, R = research ids of the same race.\n// ---------------------------------------------------------------------------\n\nexport type GasShare = 'none' | 'low' | 'normal' | 'high' | 'only';\n\nexport interface UnitDef<U extends string = string, B extends string = string, R extends string = string> {\n  name: string;\n  desc: string;\n  tier: Tier;\n  /** Building that trains it. Eggs races omit it (every unit hatches at the townhall and is\n   * unlocked by `requires`). Summon-only units omit it too: they cost no supply and are paid\n   * for by the ability that summons them. */\n  from?: B;\n  /** Grows from another unit of the race instead of being trained (costs the difference). */\n  morphFrom?: U;\n  /** Grows from 2 to 4 units (any mix, repeats allowed) merging within 4 tiles of each other; pays the difference. */\n  mergeFrom?: readonly U[];\n  /** Buildings that must exist first. */\n  requires?: readonly B[];\n  supply: number;\n  hp: number;\n  armor: number;\n  /** Only for races with `sustain: 'shields'`. */\n  shields?: number;\n  energy?: { max: number; start: number };\n  speed: number;\n  /** Vision radius in tiles. */\n  sight: number;\n  size: Size;\n  air?: boolean;\n  attributes: readonly Attribute[];\n  weapons?: readonly Weapon[];\n  abilities?: Readonly<Record<string, Ability<U, R>>>;\n  modes?: Readonly<Record<string, Mode>>;\n  /** Effect triggered at the unit's position when it dies. */\n  onDeath?: Effect<U>;\n  /** Can't be targeted, damaged or affected. Either a summon with a `duration` (e.g. a steerable blast whose `onDeath` fires when its\n   * time runs out), or a flyer that only watches: no weapons, abilities, modes, aura, hangar or cargo. */\n  invulnerable?: boolean;\n  /** Continuous status aura around this unit. */\n  aura?: Aura;\n  /** Gains levels 1 to 6 from enemies that die near it: +10 % health and damage a level, and what `level` opens.\n   * One of each at a time, 1 hero per tech level (see `RaceMechanics.heroes`). A fallen hero is trained again for 60 % of the price and keeps its level.\n   * Heroes slowly heal by themselves. */\n  hero?: boolean;\n  /** Status it has while it is night (maps with a day and night cycle). Priced at half. */\n  night?: Status;\n  /** Its back is open: weapons that hit it from the rear third deal this much more (0.5 = +50 %). Lowers its price. */\n  openBack?: number;\n  /** Transport capacity in slots (small 1, medium 2, large 4). */\n  cargo?: number;\n  /** Carrier: grows up to `max` drones of the summon-only air unit `unit`, one every `build` seconds, for free.\n   * The carrier itself can't attack (no weapons): its drones launch at enemies within `range` tiles, circle and\n   * shoot them (drones with a melee weapon slash through them in passes instead), then fly back to dock. Lost drones regrow. Tier 2+. */\n  hangar?: { unit: U; max: number; build: number; range: number };\n  detector?: boolean;\n  /** Permanently cloaked. */\n  cloaked?: boolean;\n  /** Gathers resources and builds. Exactly one worker per race. */\n  worker?: boolean;\n  /** Share of the price paid in gas. Default 'normal'. */\n  gas?: GasShare;\n  /** Maximum number alive at once (flagships). */\n  limit?: number;\n  art: Sprite;\n  sound?: Sounds;\n}\n\n/** Building roles. Costs and build times of every role except 'defense' are fixed by the\n * engine so every race has the same economy; defenses are priced like units. */\nexport type BuildingRole = 'townhall' | 'supply' | 'gas' | 'production' | 'tech' | 'research' | 'defense' | 'utility';\n\nexport interface BuildingDef<U extends string = string, B extends string = string, R extends string = string> {\n  name: string;\n  desc: string;\n  role: BuildingRole;\n  footprint: Footprint;\n  /** Tech level this building unlocks (role 'tech' only). Every race has exactly one\n   * level-2 and one level-3 tech building; their cost and build time are fixed. */\n  techLevel?: 2 | 3;\n  /** Built by upgrading another building in place (e.g. townhall -> tech townhall). The upgraded\n   * building keeps everything the old one did (a townhall upgrade still trains workers, lays\n   * eggs and spreads ground), plus its own role. */\n  upgradeOf?: B;\n  requires?: readonly B[];\n  /** For production: 'queue' races train units here; listed for documentation and checks. */\n  trains?: readonly U[];\n  hp: number;\n  armor: number;\n  shields?: number;\n  weapons?: readonly Weapon[];\n  /** Continuous status aura around this building ('defense' or 'utility' roles only). */\n  aura?: Aura;\n  detector?: boolean;\n  /** Garrison slots (bunker): ground units inside shoot out with +1 range and can't be hit. */\n  cargo?: number;\n  /** Radius of the power field (placement: 'field'). */\n  field?: number;\n  /** Radius of the race's ground this building spreads (placement: 'ground'). */\n  spread?: number;\n  /** The unit it becomes when it pulls up its roots, to walk and root again anywhere it fits. That unit has no\n   * `from`, uses 0 supply and may be worth at most 1.25 times the building's cost. */\n  uproot?: U;\n  /** Share of a defense building's price paid in gas (role 'defense' only). Default 'none'. */\n  gas?: GasShare;\n  art: Picture;\n  sound?: Sounds;\n}\n\nexport interface ResearchDef<U extends string = string, B extends string = string> {\n  name: string;\n  desc: string;\n  /** Building that researches it. */\n  at: B;\n  /** Must match its tech gate: the highest tech level needed by `at`, `requires` and the unit.\n   * Cost and time are fixed per tier (see RESEARCH_COST). */\n  tier: Tier;\n  requires?: readonly B[];\n  /** What it improves. Stat gains are limited to 20 % of the unit's price. */\n  unit: U;\n  stats?: Partial<Pick<UnitDef, 'hp' | 'armor' | 'shields' | 'speed' | 'sight'>> & { range?: number };\n  /** Makes an ability available (the ability must name this research in `research`). */\n  unlocks?: string;\n}\n\nexport interface RaceDef<U extends string = string, B extends string = string, R extends string = string> {\n  id: string;\n  name: string;\n  desc: string;\n  /** Inspiration, for docs (e.g. \"industrious, mechanical, defensive\"). */\n  theme: string;\n  /** The race's flag, drawn wherever the race is named (radius-1 space, centred). */\n  emblem: Picture;\n  /** Default look of its hits, casts, deaths and ground. */\n  fx?: RaceFx;\n  mechanics: RaceMechanics;\n  worker: U;\n  townhall: B;\n  units: Readonly<Record<U, UnitDef<U, B, R>>>;\n  buildings: Readonly<Record<B, BuildingDef<U, B, R>>>;\n  research: Readonly<Record<R, ResearchDef<U, B>>>;\n}\n";
var botApiSource = () => "// ---- import { brain } from '@slopwar/ai/v1';\n/** A unit you play yourself: everything it can do, and two moves that look at the fight for you. */\nexport type Controlled<R, K extends BotUnitType<R>> = UnitOf<R, K> & {\n  /** Casts `spell` where it hits at least `hits` enemies and spares your own. False: not now. */\n  cast(spell: BotAbilityType<R, K>, when: { hits: number }): boolean;\n  /** Steps back from enemies closer than `tiles`. False: nobody is that close. */\n  keepAway(tiles: number): boolean;\n};\n\n/** Your second player: tell it what you want, play what you care about, and leave the rest to it. */\nexport interface Brain<R = RaceDef> {\n  /**\n   * Make this unit or building, with the tech, training places and spells it takes. What you ask for\n   * first comes first. With a `count` the autopilot adds the rest of the army; without one it makes as\n   * many as it can and nothing you did not ask for.\n   */\n  want(what: BotUnitType<R> | BotBuildingType<R>, count?: number): void;\n  /**\n   * Play each unit of this type yourself. One you give no order stays with the army. Its spells are\n   * yours alone.\n   */\n  control<K extends BotUnitType<R>>(unit: K, play: (unit: Controlled<R, K>) => void): void;\n  /** All your units of this type, to decide for the group. */\n  units<K extends BotUnitType<R>>(unit: K): UnitOf<R, K>[];\n  /** Grow to this many workers and bases. Left out: 70 workers on 4 bases. */\n  economy(size: { workers?: number; bases?: number }): void;\n  /** Keep an eye on the enemy, so the army can answer what they build. */\n  scout(): void;\n  /** Build towers at the front, and have workers help against an attack the army can't hold. */\n  defend(how: { towers?: number; workers?: boolean }): void;\n  /**\n   * Attack at this much army supply: sooner when clearly stronger, later when the enemy has more, and\n   * back home when it goes badly. `after`: seconds to wait first. `allIn`: go at that supply and stay.\n   */\n  attack(when: { supply: number; after?: number; allIn?: boolean }): void;\n  /** Plays everyone you gave no order this step. Call it last. */\n  autopilot(): void;\n}\n\nexport declare function brain<R = RaceDef>(ctx: BotContext<R>): Brain<R>;\n\n// ---- import { defineBot } from '@slopwar/api';\n// Typed Bot API contract (`@slopwar/api`).\n//\n// Key design choices:\n//  - 100% tile coordinates everywhere (matching UnitDef / BuildingDef).\n//  - Unit-narrowed autocomplete: in a race-typed bot (`defineBot<typeof bears>({...})`),\n//    narrowing `if (u.type === 'crawler')` restricts `u.cast(...)` ONLY to the Crawler's own\n//    abilities with exact target types (self vs point vs unit). Same for `b.train(...)`\n//    and `b.research(...)` on buildings.\n//  - Race-agnostic bots (`defineBot({ ... })`) can inspect any house or custom race\n//    at runtime via `ctx.data`.\n//  - Strict fog-of-war observation: bots see only what their own Vision reveals.\n//  - Deterministic execution: no Math.random / Date / network; use `ctx.rng`, `ctx.tick`.\n//  - Never crashes: invalid commands return structured SW8xxx rejections in `ctx.lastErrors`.\n\nimport type {\n  Ability,\n  AbilityTarget,\n  Attribute,\n  Bonus,\n  BuildingDef,\n  Effect,\n  BuildingRole,\n  RaceDef,\n  RaceMechanics,\n  ResearchDef,\n  Size,\n  TargetFilter,\n  Tier,\n  UnitDef,\n} from './types.ts';\n\n/** How many simulation ticks pass between bot `onStep` calls (20 Hz / 4 = 5 Hz). */\nexport const BOT_STEP_INTERVAL = 4;\n\n/** Maximum SW7xxx sandbox faults before a bot forfeits the match. */\nexport const BOT_MAX_FAULTS = 50;\n\n/** 2D position in tile coordinates (fractional tiles for units, integer tiles for building placement). */\nexport interface Vec2 {\n  readonly x: number;\n  readonly y: number;\n}\n\n/** Reference to any entity with an id and tile position. */\nexport interface EntityRef extends Vec2 {\n  readonly id: number;\n}\n\n// ---------------------------------------------------------------------------\n// Type-level extraction from a RaceDef for strict per-unit / per-building autocomplete\n// ---------------------------------------------------------------------------\n\ntype UnitMap<R> = R extends { readonly units: infer U } ? U : Record<string, UnitDef>;\ntype BuildingMap<R> = R extends { readonly buildings: infer B } ? B : Record<string, BuildingDef>;\ntype ResearchMap<R> = R extends { readonly research: infer Rs } ? Rs : Record<string, ResearchDef>;\n\nexport type BotUnitType<R> = Extract<keyof UnitMap<R>, string>;\nexport type BotBuildingType<R> = Extract<keyof BuildingMap<R>, string>;\nexport type BotResearchType<R> = Extract<keyof ResearchMap<R>, string>;\n\ntype AbilitiesOf<U> = U extends { readonly abilities?: infer A }\n  ? NonNullable<A> extends Record<string, Ability<string, string>>\n    ? NonNullable<A>\n    : {}\n  : {};\n\n/** Spells of unit `K`. */\nexport type BotAbilityType<R, K extends BotUnitType<R>> = Extract<keyof AbilitiesOf<UnitMap<R>[K & keyof UnitMap<R>]>, string>;\n\ntype TargetArgFor<T extends AbilityTarget> =\n  T extends 'self' ? [] :\n  T extends 'point' ? [target: Vec2] :\n  [target: number | EntityRef];\n\ntype CastFnFor<A extends Record<string, Ability<string, string>>> =\n  [keyof A] extends [never]\n    ? never\n    : <K extends Extract<keyof A, string>>(\n        ability: K,\n        ...args: A[K] extends { readonly target: infer T extends AbilityTarget }\n          ? TargetArgFor<T>\n          : [target?: number | Vec2 | EntityRef]\n      ) => void;\n\ntype GenericCastFn = (ability: string, target?: number | Vec2 | EntityRef, opts?: { queue?: boolean }) => void;\n\ntype TrainsOf<R, B> =\n  R extends { readonly mechanics: { readonly production: 'eggs' }; readonly townhall: infer TH }\n    ? B extends TH\n      ? BotUnitType<R>\n      : never\n    : BuildingMap<R>[B & keyof BuildingMap<R>] extends { readonly trains?: readonly (infer U extends string)[] }\n      ? U\n      : never;\n\ntype ResearchesAt<R, B> = {\n  [K in BotResearchType<R>]: ResearchMap<R>[K & keyof ResearchMap<R>] extends { readonly at: B } ? K : never;\n}[BotResearchType<R>];\n\ntype UpgradesFrom<R, B> = {\n  [K in BotBuildingType<R>]: BuildingMap<R>[K & keyof BuildingMap<R>] extends { readonly upgradeOf: B } ? K : never;\n}[BotBuildingType<R>];\n\ntype MorphsFrom<R, U> = {\n  [K in BotUnitType<R>]: UnitMap<R>[K & keyof UnitMap<R>] extends { readonly morphFrom: U } ? K\n    : UnitMap<R>[K & keyof UnitMap<R>] extends { readonly mergeFrom: readonly (infer M)[] } ? (U extends M ? K : never)\n    : never;\n}[BotUnitType<R>];\n\ntype IsGenericRace<R> = string extends BotUnitType<R> ? true : false;\n\n// ---------------------------------------------------------------------------\n// Runtime read-only entity snapshots (100% tile coordinates)\n// ---------------------------------------------------------------------------\n\nexport type OrderKind =\n  | 'idle'\n  | 'move'\n  | 'amove'\n  | 'attack'\n  | 'patrol'\n  | 'hold'\n  | 'gather'\n  | 'return'\n  | 'build'\n  | 'construct'\n  | 'repair'\n  | 'ability'\n  | 'load'\n  | 'pickup'\n  | 'unload'\n  | 'root'\n  | 'fell';\n\nexport interface UnitOrderView {\n  readonly kind: OrderKind;\n  readonly x?: number;\n  readonly y?: number;\n  readonly targetId?: number;\n  readonly ability?: string;\n  readonly buildType?: string;\n}\n\nexport interface UnitSnapshotBase extends EntityRef {\n  readonly id: number;\n  /** Short race-local key (e.g. 'slinger', 'crawler'). */\n  readonly type: string;\n  /** Fully-qualified engine def id (e.g. 'bears:slinger'). */\n  readonly defId: string;\n  readonly owner: number;\n  readonly race: string;\n  readonly x: number;\n  readonly y: number;\n  readonly radius: number;\n  /** Where it looks, in radians (0 = right, a quarter turn = down). */\n  readonly facing: number;\n  readonly hp: number;\n  readonly maxHp: number;\n  readonly shields: number;\n  readonly maxShields: number;\n  readonly energy: number;\n  readonly maxEnergy: number;\n  readonly armor: number;\n  readonly air: boolean;\n  readonly worker: boolean;\n  readonly detector: boolean;\n  readonly cloaked: boolean;\n  readonly speed: number;\n  readonly attributes: readonly Attribute[];\n  readonly kills: number;\n  readonly cargo: readonly number[];\n  readonly cargoMax: number;\n  readonly mode?: string;\n  readonly morphingTo?: string;\n  readonly carrying?: 'minerals' | 'gas' | null;\n  readonly idle: boolean;\n  /** A person plays this unit alongside you: they took it over in a replay of the match. It ignores your orders,\n   * so it does not count as `idle`, and it won't merge with your units or ride in your transports. */\n  readonly variant?: boolean;\n  readonly order: UnitOrderView;\n  readonly ordersCount: number;\n  readonly abilities: readonly string[];\n  readonly cooldowns: Readonly<Record<string, number>>;\n  readonly weaponCooldown: number;\n  readonly stunned: boolean;\n  readonly rooted: boolean;\n  readonly autocast: boolean;\n  /** Id of the refinery, transport or bunker this unit is inside (position is the container's), or 0.\n   * Units inside can't take commands until they come out. */\n  readonly inside: number;\n  /** Heroes only: level 1 to 6 and the experience it holds (see `HERO.xp`). */\n  readonly hero?: HeroView;\n  /** A walking building: the building type it takes root as (`act.root`). */\n  readonly rootsAs?: string;\n}\n\nexport interface HeroView {\n  readonly level: number;\n  readonly xp: number;\n}\n\n/** Own egg at a townhall (production: 'eggs'). An egg that is hatching is a cocoon with `hatching` set. */\nexport interface EggView extends EntityRef {\n  readonly id: number;\n  readonly x: number;\n  readonly y: number;\n  /** Townhall that laid it. */\n  readonly hive: number;\n  /** Unit type being hatched (cocoon), or undefined for an idle egg. */\n  readonly hatching?: string;\n  /** 0..1 hatch progress (0 for idle eggs). */\n  readonly progress: number;\n  readonly hp: number;\n  readonly maxHp: number;\n}\n\nexport interface BuildingSnapshotBase extends EntityRef {\n  readonly id: number;\n  readonly type: string;\n  readonly defId: string;\n  readonly owner: number;\n  readonly race: string;\n  /** Centre position in tiles. */\n  readonly x: number;\n  readonly y: number;\n  /** Top-left tile coordinate. */\n  readonly tx: number;\n  readonly ty: number;\n  readonly tw: number;\n  readonly th: number;\n  readonly hp: number;\n  readonly maxHp: number;\n  readonly shields: number;\n  readonly maxShields: number;\n  readonly energy: number;\n  readonly maxEnergy: number;\n  readonly built: boolean;\n  /** 0..1 construction progress. */\n  readonly progress: number;\n  readonly powered: boolean;\n  readonly role: BuildingRole;\n  readonly queue: readonly { readonly kind: 'unit' | 'research' | 'morph' | 'uproot'; readonly id: string; readonly progress: number }[];\n  readonly eggs: number;\n  readonly cargo: readonly number[];\n  readonly cargoMax: number;\n  readonly rally?: { readonly x: number; readonly y: number; readonly targetId?: number };\n  readonly abilities: readonly string[];\n  readonly cooldowns: Readonly<Record<string, number>>;\n  /** A person plays this building alongside you: it ignores your orders, and what it trains is theirs. It still counts\n   * towards your tech and supply, and your workers can still bring resources to it. */\n  readonly variant?: boolean;\n}\n\nexport interface EnemyView extends EntityRef {\n  readonly id: number;\n  readonly type: string;\n  readonly defId: string;\n  readonly owner: number;\n  readonly race: string;\n  readonly isBuilding: boolean;\n  readonly x: number;\n  readonly y: number;\n  readonly radius: number;\n  readonly hp: number;\n  readonly maxHp: number;\n  readonly shields: number;\n  readonly maxShields: number;\n  readonly energy: number;\n  readonly air: boolean;\n  readonly worker: boolean;\n  readonly cloaked: boolean;\n  readonly built: boolean;\n  readonly attributes: readonly Attribute[];\n  /** Hero level (absent: not a hero). */\n  readonly level?: number;\n}\n\nexport interface ResourceView extends EntityRef {\n  readonly id: number;\n  readonly kind: 'mineral' | 'geyser' | 'refinery';\n  readonly x: number;\n  readonly y: number;\n  readonly tx: number;\n  readonly ty: number;\n  /** Footprint in tiles. */\n  readonly tw: number;\n  readonly th: number;\n  readonly amount: number;\n  readonly owner: number;\n  readonly hasRefinery: boolean;\n}\n\nexport interface EffectView extends Vec2 {\n  readonly id: number;\n  readonly kind: 'reveal' | 'marker' | 'area' | 'zone' | 'wall';\n  readonly x: number;\n  readonly y: number;\n  readonly radius: number;\n  readonly owner: number;\n  readonly harmful: boolean;\n  readonly remainingSec: number;\n  readonly ability?: string;\n}\n\n// ---------------------------------------------------------------------------\n// Ergonomic unit/building views with narrow per-type action methods\n// ---------------------------------------------------------------------------\n\nexport interface UnitCommonActions<R> {\n  move(pos: Vec2, opts?: { queue?: boolean }): void;\n  amove(pos: Vec2, opts?: { queue?: boolean }): void;\n  /** Attack any unit or building, your own included (to break out of your own wall). */\n  attack(target: number | EntityRef, opts?: { queue?: boolean }): void;\n  patrol(pos: Vec2, opts?: { queue?: boolean }): void;\n  stop(): void;\n  hold(): void;\n  gather(resource: number | EntityRef, opts?: { queue?: boolean }): void;\n  returnCargo(opts?: { queue?: boolean }): void;\n  repair(target: number | EntityRef, opts?: { queue?: boolean }): void;\n  build(\n    building: IsGenericRace<R> extends true ? string : BotBuildingType<R>,\n    tile: Vec2,\n    opts?: { queue?: boolean },\n  ): void;\n  load(carrierOrPassenger: number | EntityRef, opts?: { queue?: boolean }): void;\n  unload(pos?: Vec2, opts?: { queue?: boolean }): void;\n  setAutocast(on: boolean): void;\n  /** A walking building settles with its top-left corner on `tile`. */\n  root(tile: Vec2, opts?: { queue?: boolean }): void;\n  /** Cut down the tree on `tile` (ground weapon). */\n  fell(tile: Vec2, opts?: { queue?: boolean }): void;\n}\n\ntype SpecificOwnedUnit<R, K extends BotUnitType<R>> = Omit<UnitSnapshotBase, 'type'> &\n  UnitCommonActions<R> & {\n    readonly type: K;\n    readonly morph: [MorphsFrom<R, K>] extends [never]\n      ? never\n      : (to: MorphsFrom<R, K>) => void;\n    readonly cast: CastFnFor<AbilitiesOf<UnitMap<R>[K & keyof UnitMap<R>]>>;\n  };\n\nexport type OwnedUnit<R = RaceDef> = IsGenericRace<R> extends true\n  ? UnitSnapshotBase &\n      UnitCommonActions<R> & {\n        morph(to: string): void;\n        cast: GenericCastFn;\n      }\n  : { [K in BotUnitType<R>]: SpecificOwnedUnit<R, K> }[BotUnitType<R>];\n\nexport interface BuildingCommonActions {\n  rally(pos: Vec2, target?: number | EntityRef): void;\n  cancel(slot?: number): void;\n  unload(): void;\n  /** Get up and walk (buildings whose data has `uproot`). */\n  uproot(): void;\n  stop(): void;\n}\n\ntype SpecificOwnedBuilding<R, B extends BotBuildingType<R>> = Omit<BuildingSnapshotBase, 'type'> &\n  BuildingCommonActions & {\n    readonly type: B;\n    readonly train: [TrainsOf<R, B>] extends [never] ? never : (unit: TrainsOf<R, B>) => void;\n    readonly research: [ResearchesAt<R, B>] extends [never] ? never : (id: ResearchesAt<R, B>) => void;\n    readonly morph: [UpgradesFrom<R, B>] extends [never] ? never : (to: UpgradesFrom<R, B>) => void;\n    readonly cast: GenericCastFn;\n  };\n\nexport type OwnedBuilding<R = RaceDef> = IsGenericRace<R> extends true\n  ? BuildingSnapshotBase &\n      BuildingCommonActions & {\n        train(unit: string): void;\n        research(id: string): void;\n        morph(to: string): void;\n        cast: GenericCastFn;\n      }\n  : { [B in BotBuildingType<R>]: SpecificOwnedBuilding<R, B> }[BotBuildingType<R>];\n\n// ---------------------------------------------------------------------------\n// Runtime game-data introspection (for race-agnostic bots facing custom races!)\n// ---------------------------------------------------------------------------\n\nexport interface WeaponDataView {\n  readonly name: string;\n  readonly damage: number;\n  readonly hits: number;\n  readonly cooldown: number;\n  readonly dps: number;\n  readonly range: number;\n  readonly minRange: number;\n  readonly targets: TargetFilter;\n  readonly splashRadius: number;\n  readonly suicide: boolean;\n  /** Minerals its owner gets for each attack on an enemy building. */\n  readonly loot: number;\n  /** Extra damage per hit against an attribute (or against buildings). */\n  readonly bonus: Readonly<Bonus>;\n}\n\n/** An alternate stat block of a unit (siege, burrow, land...). Only modes that change something are listed. */\nexport interface ModeDataView {\n  /** Mode key, as named by `AbilityDataView.mode`. */\n  readonly key: string;\n  readonly name: string;\n  readonly speed: number;\n  readonly armor: number;\n  readonly air: boolean;\n  /** Hidden (burrowed / submerged) while in this mode. */\n  readonly hidden: boolean;\n  readonly weapons: readonly WeaponDataView[];\n}\n\nexport interface UnitDataView {\n  readonly type: string;\n  readonly defId: string;\n  readonly race: string;\n  readonly name: string;\n  readonly tier: Tier;\n  readonly minerals: number;\n  readonly gas: number;\n  readonly time: number;\n  readonly supply: number;\n  readonly hp: number;\n  readonly shields: number;\n  readonly armor: number;\n  readonly speed: number;\n  readonly sight: number;\n  readonly radius: number;\n  readonly size: Size;\n  readonly air: boolean;\n  readonly worker: boolean;\n  readonly detector: boolean;\n  readonly cloaked: boolean;\n  readonly attributes: readonly Attribute[];\n  readonly from: readonly string[];\n  readonly requires: readonly string[];\n  readonly morphFrom?: string;\n  /** Units that merge into this one; `morph` on one of them pulls in the others from within 4 tiles. */\n  readonly mergeFrom?: readonly string[];\n  /** Can't be targeted or damaged (e.g. a steerable blast). */\n  readonly invulnerable?: boolean;\n  /** Area its death effect covers, if it has one. */\n  readonly onDeath?: { readonly radius: number; readonly affects: 'enemies' | 'allies' | 'all' };\n  /** Can be trained or hatched (false: summon-only or evolution-only). */\n  readonly trainable: boolean;\n  /** Ability keys whose `summon` effect creates this unit. */\n  readonly summonedBy: readonly string[];\n  /** Maximum alive at once (flagships). */\n  readonly limit?: number;\n  /** One of each alive, one more hero per tech level (`mechanics.heroes: 'free'` lifts that), and it grows with kills. */\n  readonly hero: boolean;\n  /** Gets a bonus at night. */\n  readonly nocturnal: boolean;\n  /** Extra share of damage it takes from weapons that hit it from behind; 0 for most units. */\n  readonly openBack: number;\n  readonly weapons: readonly WeaponDataView[];\n  /** Alternate modes; their weapons replace `weapons` while the unit is in that mode. */\n  readonly modes: readonly ModeDataView[];\n  readonly abilities: readonly string[];\n}\n\nexport interface BuildingDataView {\n  readonly type: string;\n  readonly defId: string;\n  readonly race: string;\n  readonly name: string;\n  readonly role: BuildingRole;\n  readonly minerals: number;\n  readonly gas: number;\n  readonly time: number;\n  readonly hp: number;\n  readonly shields: number;\n  readonly armor: number;\n  readonly size: readonly [number, number];\n  readonly providesSupply: number;\n  readonly requires: readonly string[];\n  readonly trains: readonly string[];\n  readonly researches: readonly string[];\n  readonly morphs: readonly string[];\n  readonly needsPower: boolean;\n  readonly powerRadius: number;\n  readonly spreadRadius: number;\n  readonly refinery: boolean;\n  readonly townhall: boolean;\n  /** Tech level this building unlocks (role 'tech'). */\n  readonly techLevel?: 2 | 3;\n  /** Built by morphing this building in place. */\n  readonly upgradeOf?: string;\n  /** Must stand on the race's own spreading ground (placement: 'ground'). */\n  readonly needsGround: boolean;\n  readonly detector: boolean;\n  /** Defense weapons; `targets` tells whether it hits air, ground or both. */\n  readonly weapons: readonly WeaponDataView[];\n  /** Garrison slots (bunker). */\n  readonly cargo: number;\n  /** Unit type it walks as. */\n  readonly uproot?: string;\n}\n\n/** Kind of an ability effect block (see `Effect`). */\nexport type EffectKind = Effect['kind'];\n\nexport interface AbilityDataView {\n  readonly id: string;\n  readonly key: string;\n  readonly name: string;\n  readonly target: AbilityTarget;\n  readonly range: number;\n  readonly energy: number;\n  readonly cooldown: number;\n  /** Research key that unlocks it. */\n  readonly requires?: string;\n  /** Kind of the outermost effect block (undefined for built-in commands like gather or build). */\n  readonly effect?: EffectKind;\n  /** Every effect kind it contains, outermost first (e.g. ['area', 'damage']). */\n  readonly effects: readonly EffectKind[];\n  /** Who the outermost area / cone / line / zone affects. */\n  readonly affects?: 'enemies' | 'allies' | 'all';\n  /** Largest area radius in tiles (0 if none). */\n  readonly radius: number;\n  /** Longest duration in seconds (0 if instant). */\n  readonly duration: number;\n  /** Mode key it switches to ('base' = back to normal stats); see `UnitDataView.modes`. */\n  readonly mode?: string;\n  /** Unit type it summons. */\n  readonly summons?: string;\n  /** Needs fresh bodies within 4 tiles (see `ctx.corpses`). */\n  readonly usesCorpses: boolean;\n  /** Hero level that opens it (1: from the start). */\n  readonly level: number;\n  /** What it may target or affect. */\n  readonly only?: { readonly air?: boolean; readonly ground?: boolean; readonly attributes?: readonly Attribute[]; readonly units?: boolean };\n  readonly autocast: boolean;\n}\n\nexport interface ResearchDataView {\n  readonly id: string;\n  readonly key: string;\n  readonly name: string;\n  readonly race: string;\n  readonly at: string;\n  readonly minerals: number;\n  readonly gas: number;\n  readonly time: number;\n  readonly requires: readonly string[];\n  readonly tier: Tier;\n  /** Unit type it improves. */\n  readonly unit: string;\n  /** Ability key it unlocks. */\n  readonly unlocks?: string;\n  readonly stats: Readonly<{ hp?: number; armor?: number; shields?: number; speed?: number; sight?: number; range?: number }>;\n}\n\nexport interface RaceDataView {\n  readonly id: string;\n  readonly name: string;\n  readonly worker: string;\n  readonly townhall: string;\n  readonly supplyBuilding?: string;\n  readonly refineryBuilding?: string;\n  readonly mechanics: RaceMechanics;\n  readonly units: readonly string[];\n  readonly buildings: readonly string[];\n  readonly research: readonly string[];\n}\n\nexport interface DataCatalog {\n  race(raceId?: string): RaceDataView | undefined;\n  unit(typeOrDefId: string, raceId?: string): UnitDataView | undefined;\n  building(typeOrDefId: string, raceId?: string): BuildingDataView | undefined;\n  ability(idOrKey: string): AbilityDataView | undefined;\n  research(idOrKey: string, raceId?: string): ResearchDataView | undefined;\n  allUnits(raceId?: string): readonly UnitDataView[];\n  allBuildings(raceId?: string): readonly BuildingDataView[];\n}\n\n// ---------------------------------------------------------------------------\n// Map, events, errors, batch actions & BotContext\n// ---------------------------------------------------------------------------\n\nexport interface BaseLocation extends Vec2 {\n  /** Top-left townhall placement tile. */\n  readonly tx: number;\n  readonly ty: number;\n  /** Centre in tiles. */\n  readonly x: number;\n  readonly y: number;\n  readonly isStart: boolean;\n  readonly minerals: number;\n  readonly geysers: number;\n}\n\n/** A connected patch of ramp tiles between two elevations: the map's chokepoints. */\nexport interface RampView extends Vec2 {\n  /** Centre in tiles. */\n  readonly x: number;\n  readonly y: number;\n  readonly tiles: number;\n  /** Elevations it connects. */\n  readonly low: number;\n  readonly high: number;\n  /** Walkable point just above / below the ramp. */\n  readonly top: Vec2;\n  readonly bottom: Vec2;\n}\n\n/** A creep camp. Its guards are in `ctx.wild` while you see them. */\nexport interface CampView extends Vec2 {\n  readonly x: number;\n  readonly y: number;\n  readonly size: 'small' | 'medium' | 'large';\n  /** You saw the spot with no guard left. */\n  readonly cleared: boolean;\n}\n\n/** A beacon: stand within 3.5 tiles with no enemy near for 8 seconds to take it. It pays its holder 60 minerals a minute and shows what is around it. */\nexport interface BeaconView extends Vec2 {\n  readonly x: number;\n  readonly y: number;\n  /** Who holds it. Everyone can see that. */\n  readonly holder: 'me' | 'ally' | 'enemy' | null;\n}\n\nexport interface MapView {\n  readonly id: string;\n  readonly width: number;\n  readonly height: number;\n  readonly bases: readonly BaseLocation[];\n  readonly startLocations: readonly BaseLocation[];\n  readonly enemyStarts: readonly BaseLocation[];\n  readonly ramps: readonly RampView[];\n  readonly camps: readonly CampView[];\n  readonly beacons: readonly BeaconView[];\n  /** It has day and night, 4 minutes each. */\n  readonly nights: boolean;\n  /** Trees block it until they are cut down (known fallen trees count as open). */\n  walkable(tx: number, ty: number): boolean;\n  /** A standing tree, as far as you know. */\n  tree(tx: number, ty: number): boolean;\n  isRamp(tx: number, ty: number): boolean;\n  buildable(tx: number, ty: number): boolean;\n  elevation(tx: number, ty: number): number;\n  visible(tx: number, ty: number): boolean;\n  explored(tx: number, ty: number): boolean;\n  hasPower(x: number, y: number): boolean;\n  hasGround(tx: number, ty: number): boolean;\n  /** Check if a building of `buildingType` can be placed at top-left tile `(tx, ty)`, with the engine's\n   * rules applied to what you know: explored tiles only, structures you have seen (fogged enemy\n   * structures are remembered where last seen), resource gap for townhalls, spreading ground, power,\n   * and visible enemy ground units, own cocoons and morphing units in the way. */\n  canPlace(buildingType: string, tx: number, ty: number): boolean;\n  /** Find a valid top-left placement tile near `near` (tile coords) for `buildingType`. It skips spots that\n   * would wall off an area so units can't get stuck, and any spot `accept` turns down. It keeps `gap` tiles\n   * free on every side: 2, or 1 when a small base has no room for that. */\n  findPlacement(buildingType: string, near?: Vec2, maxRadius?: number, accept?: (spot: Vec2) => boolean, gap?: 1 | 2): Vec2 | null;\n  /** Walking distance in tiles over the static terrain (4-way steps, structures ignored), or null if unreachable. */\n  pathDistance(from: Vec2, to: Vec2): number | null;\n}\n\nexport type BotEvent =\n  | { readonly kind: 'unitCreated'; readonly tick: number; readonly id: number; readonly type: string; readonly x: number; readonly y: number }\n  | { readonly kind: 'buildingComplete'; readonly tick: number; readonly id: number; readonly type: string; readonly x: number; readonly y: number }\n  | { readonly kind: 'unitLost'; readonly tick: number; readonly id: number; readonly type: string; readonly isBuilding: boolean; readonly x: number; readonly y: number }\n  | { readonly kind: 'enemySpotted'; readonly tick: number; readonly id: number; readonly type: string; readonly isBuilding: boolean; readonly x: number; readonly y: number }\n  /** An enemy you could see (or saw last step) died. */\n  | { readonly kind: 'enemyKilled'; readonly tick: number; readonly id: number; readonly type: string; readonly owner: number; readonly isBuilding: boolean; readonly x: number; readonly y: number }\n  | { readonly kind: 'underAttack'; readonly tick: number; readonly x: number; readonly y: number }\n  | { readonly kind: 'researchComplete'; readonly tick: number; readonly id: string };\n\n/** SW8xxx runtime command rejection delivered back to the bot in `ctx.lastErrors`. */\nexport interface BotCommandError {\n  readonly code: string;\n  readonly tick: number;\n  readonly command: string;\n  readonly message: string;\n  readonly hint?: string;\n  readonly nearestValid?: Vec2;\n}\n\n/** SW7xxx runtime sandbox fault (counts toward BOT_MAX_FAULTS forfeit). */\nexport interface BotFault {\n  readonly code: string;\n  readonly tick: number;\n  readonly message: string;\n  readonly stack?: string;\n  readonly faultsUsed: number;\n  readonly faultsMax: number;\n}\n\n/** Deterministic PRNG exposed to bots (replaces forbidden Math.random). */\nexport interface BotRng {\n  /** Uniform float in [0, 1). */\n  next(): number;\n  /** Integer in [min, max] inclusive. */\n  int(min: number, max: number): number;\n  /** Pick a deterministic element from a non-empty array. */\n  pick<T>(items: readonly T[]): T | undefined;\n}\n\n/** Deterministic math utilities exposed to bots. */\nexport interface BotMath {\n  dist(a: Vec2, b: Vec2): number;\n  distSq(a: Vec2, b: Vec2): number;\n  angle(from: Vec2, to: Vec2): number;\n  clamp(v: number, lo: number, hi: number): number;\n  lerp(a: number, b: number, t: number): number;\n  nearest<T extends Vec2>(from: Vec2, items: readonly T[]): T | undefined;\n  inRange<T extends Vec2>(from: Vec2, items: readonly T[], radius: number): T[];\n  centroid(items: readonly Vec2[]): Vec2 | null;\n}\n\nexport interface PlayerInfo {\n  readonly index: number;\n  readonly team: number;\n  readonly race: string;\n  readonly minerals: number;\n  readonly gas: number;\n  readonly supplyUsed: number;\n  readonly supplyMax: number;\n  readonly mechanics: RaceMechanics;\n  /** Counts of completed tech structures by short key (e.g. `{ lodge: 1, den: 2 }`). */\n  readonly tech: Readonly<Record<string, number>>;\n  /** Completed research ids (short keys). */\n  readonly upgrades: readonly string[];\n  /** Highest tech level unlocked by completed tech buildings (1 at start). */\n  readonly techLevel: Tier;\n  /** Your fallen heroes and their level: training one again costs 60% and it keeps the level. */\n  readonly fallen: Readonly<Record<string, number>>;\n  readonly startPos: Vec2;\n}\n\n/** Batch command issuer (in addition to methods on individual units/buildings). */\nexport interface BatchActions<R = RaceDef> {\n  move(units: readonly (number | EntityRef)[], pos: Vec2, opts?: { queue?: boolean }): void;\n  amove(units: readonly (number | EntityRef)[], pos: Vec2, opts?: { queue?: boolean }): void;\n  attack(units: readonly (number | EntityRef)[], target: number | EntityRef, opts?: { queue?: boolean }): void;\n  patrol(units: readonly (number | EntityRef)[], pos: Vec2, opts?: { queue?: boolean }): void;\n  stop(units: readonly (number | EntityRef)[]): void;\n  hold(units: readonly (number | EntityRef)[]): void;\n  gather(workers: readonly (number | EntityRef)[], resource: number | EntityRef, opts?: { queue?: boolean }): void;\n  returnCargo(workers: readonly (number | EntityRef)[], opts?: { queue?: boolean }): void;\n  repair(workers: readonly (number | EntityRef)[], target: number | EntityRef, opts?: { queue?: boolean }): void;\n  build(\n    worker: number | EntityRef,\n    building: IsGenericRace<R> extends true ? string : BotBuildingType<R>,\n    tile: Vec2,\n    opts?: { queue?: boolean },\n  ): void;\n  train(\n    building: number | EntityRef,\n    unit: IsGenericRace<R> extends true ? string : BotUnitType<R>,\n  ): void;\n  research(\n    building: number | EntityRef,\n    research: IsGenericRace<R> extends true ? string : BotResearchType<R>,\n  ): void;\n  morph(\n    entity: number | EntityRef,\n    to: IsGenericRace<R> extends true ? string : BotUnitType<R> | BotBuildingType<R>,\n  ): void;\n  cancel(building: number | EntityRef, slot?: number): void;\n  rally(building: number | EntityRef, pos: Vec2, target?: number | EntityRef): void;\n  cast(\n    casters: number | EntityRef | readonly (number | EntityRef)[],\n    ability: string,\n    target?: number | Vec2 | EntityRef,\n    opts?: { queue?: boolean },\n  ): void;\n  load(units: readonly (number | EntityRef)[], carrier: number | EntityRef, opts?: { queue?: boolean }): void;\n  unload(carrier: number | EntityRef, pos?: Vec2, opts?: { queue?: boolean }): void;\n  setAutocast(units: readonly (number | EntityRef)[], on: boolean): void;\n  uproot(buildings: readonly (number | EntityRef)[]): void;\n  root(walker: number | EntityRef, tile: Vec2, opts?: { queue?: boolean }): void;\n  fell(units: readonly (number | EntityRef)[], tile: Vec2, opts?: { queue?: boolean }): void;\n  surrender(): void;\n}\n\n/** Wire format of tile-space commands returned from the sandbox each step. */\nexport type BotWireCommand =\n  | { c: 'move'; ids: number[]; x: number; y: number; q?: boolean }\n  | { c: 'amove'; ids: number[]; x: number; y: number; q?: boolean }\n  | { c: 'attack'; ids: number[]; t: number; q?: boolean }\n  | { c: 'patrol'; ids: number[]; x: number; y: number; q?: boolean }\n  | { c: 'stop'; ids: number[] }\n  | { c: 'hold'; ids: number[] }\n  | { c: 'gather'; ids: number[]; t: number; q?: boolean }\n  | { c: 'return'; ids: number[]; q?: boolean }\n  | { c: 'repair'; ids: number[]; t: number; q?: boolean }\n  | { c: 'build'; ids: number[]; d: string; tx: number; ty: number; q?: boolean }\n  | { c: 'train'; ids: number[]; d: string }\n  | { c: 'research'; ids: number[]; r: string }\n  | { c: 'morph'; ids: number[]; d: string }\n  | { c: 'cancel'; id: number; slot: number }\n  | { c: 'rally'; ids: number[]; x: number; y: number; t?: number }\n  | { c: 'ability'; ids: number[]; a: string; x?: number; y?: number; t?: number; q?: boolean }\n  | { c: 'autocast'; ids: number[]; on: boolean }\n  | { c: 'load'; ids: number[]; t: number; q?: boolean }\n  | { c: 'unload'; ids: number[]; x?: number; y?: number; q?: boolean }\n  | { c: 'uproot'; ids: number[] }\n  | { c: 'root'; id: number; tx: number; ty: number; q?: boolean }\n  | { c: 'fell'; ids: number[]; tx: number; ty: number; q?: boolean }\n  | { c: 'surrender' };\n\nexport interface BotContext<R = RaceDef> {\n  readonly tick: number;\n  /** Elapsed match time in seconds (`tick / 20`). */\n  readonly time: number;\n  /** Simulation ticks between `onStep` calls (default 4). */\n  readonly stepInterval: number;\n  readonly me: PlayerInfo;\n  readonly units: readonly OwnedUnit<R>[];\n  readonly buildings: readonly OwnedBuilding<R>[];\n  /** Own eggs and cocoons (production: 'eggs'; empty otherwise). */\n  readonly eggs: readonly EggView[];\n  /** Currently visible enemy units and structures (strictly fog-of-war filtered), without the invulnerable ones. */\n  readonly enemies: readonly EnemyView[];\n  /** Visible creeps: wild camp guards. They pay minerals and experience, and sleep at night. */\n  readonly wild: readonly EnemyView[];\n  /** Fresh bodies you can see (only in matches where a race can raise them). */\n  readonly corpses: readonly Vec2[];\n  /** It is night: everyone sees 30% less far. */\n  readonly night: boolean;\n  /** Visible/explored mineral patches, geysers, and friendly refineries. */\n  readonly resources: readonly ResourceView[];\n  /** Active battlefield zones, delayed spell markers, reveals, and force-field walls. */\n  readonly effects: readonly EffectView[];\n  readonly map: MapView;\n  readonly data: DataCatalog;\n  /** Events that happened since the previous step. */\n  readonly events: readonly BotEvent[];\n  /** Structured SW8xxx rejections for any invalid commands from the previous step. */\n  readonly lastErrors: readonly BotCommandError[];\n  readonly act: BatchActions<R>;\n  readonly rng: BotRng;\n  readonly math: BotMath;\n  /** Persistent per-match state object kept across `onStep` calls. */\n  readonly memory: Record<string, unknown>;\n}\n\n/** The team colours a bot's avatar can wear. */\nexport const BOT_COLORS = ['red', 'blue', 'teal', 'purple', 'yellow', 'orange', 'green', 'pink'] as const;\nexport type BotColor = (typeof BOT_COLORS)[number];\n\n/** Longest bot `desc` (characters): it must fit on one line of an Arena card. */\nexport const BOT_DESC_MAX = 48;\n\n/** Arena rating every bot starts from. */\nexport const START_ELO = 1200;\n\n/** A race-typed bot (`defineBot<typeof plants>`) must name that race; a race-agnostic one may omit it. */\ntype BotRace<R> = IsGenericRace<R> extends true\n  ? {\n      /** Target race id (e.g. 'bears'). Omit for a race-agnostic bot that plays any race. */\n      race?: string;\n      /** The unit drawn as its Arena avatar, as `race:unit` (e.g. 'bears:bruin'), SW6010. */\n      avatar: `${string}:${string}`;\n    }\n  : {\n      /** The race this bot plays: the id of the race in `defineBot<typeof race>`. */\n      race: R extends { id: infer I extends string } ? I : string;\n      /** A unit of the bot's race drawn as its Arena avatar (default: its first fighter), SW6010. */\n      avatar?: BotUnitType<R>;\n    };\n\nexport type BotDef<R = RaceDef> = BotRace<R> & BotBody<R>;\n\ninterface BotBody<R> {\n  /** Slug id (1-40 lowercase letters, digits or single hyphens). */\n  id: string;\n  name: string;\n  /** One-line pitch, at most `BOT_DESC_MAX` characters (checked by `slop check`, SW6009). */\n  desc?: string;\n  /** The team colour its avatar wears in the Arena (default: red). */\n  color?: BotColor;\n  /** Called once at match start (tick 0) before the first `onStep`. */\n  onStart?: (ctx: BotContext<R>) => void;\n  /** Called every `BOT_STEP_INTERVAL` ticks (5 Hz) to issue commands. */\n  onStep: (ctx: BotContext<R>) => void;\n}\n\n/**\n * Define a Slop War bot. Pass `typeof myRace` as the type parameter for compile-time\n * per-unit ability and per-building train/research autocomplete, or omit it for a\n * race-agnostic bot that works with any race via `ctx.data`.\n */\nexport function defineBot<R = RaceDef>(def: BotDef<R>): BotDef<R> {\n  return def;\n}\n";

// packages/mcp/src/bridge.ts
import http from "node:http";

// packages/mcp/src/protocol.ts
var BRIDGE_PORTS = [47717, 47718, 47719, 47720, 47721];
var bridgeOrigin = (port) => `http://127.0.0.1:${port}`;
var PAIR_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
var PAIR_CODE_LENGTH = 4;
var REQUEST_TIMEOUT_MS = 18e4;
function isPairCode(code) {
  return code.length === PAIR_CODE_LENGTH && [...code].every((c) => PAIR_ALPHABET.includes(c));
}

// packages/mcp/src/bridge.ts
var BridgeError = class extends Error {
};
async function holderOf(port) {
  try {
    const res = await fetch(bridgeOrigin(port), { signal: AbortSignal.timeout(500) });
    const { pid, agent } = await res.json();
    return `${port}: process ${pid}, the Slop War MCP server of ${agent || "an agent that has not paired"}`;
  } catch {
    return `${port}: another program`;
  }
}
async function startBridge(ports) {
  for (const port of ports) {
    try {
      return await listen(port);
    } catch (e) {
      if (e.code !== "EADDRINUSE") throw e;
    }
  }
  throw new BridgeError(`Every port of the Editor bridge is in use. Stop one of these and retry.
${(await Promise.all(ports.map(holderOf))).join("\n")}`);
}
function listen(port) {
  const sessions = /* @__PURE__ */ new Map();
  const pending = /* @__PURE__ */ new Map();
  let paired = null;
  let nextId = 1;
  const send = (code, ev) => {
    const s = sessions.get(code);
    if (!s) return false;
    s.res.write(`data: ${JSON.stringify(ev)}

`);
    return true;
  };
  const cors = (res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Private-Network", "true");
  };
  const server = http.createServer((req2, res) => {
    const url = new URL(req2.url ?? "/", "http://127.0.0.1");
    if (req2.method === "GET" && url.pathname === "/") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ pid: process.pid, agent: agentName }));
      return;
    }
    cors(res);
    const code = (url.searchParams.get("code") ?? "").toUpperCase();
    if (req2.method === "OPTIONS") {
      res.writeHead(204, { "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Allow-Headers": "Content-Type" });
      res.end();
      return;
    }
    if (!isPairCode(code)) {
      res.writeHead(400, { "Content-Type": "text/plain" });
      res.end("bad pair code");
      return;
    }
    if (req2.method === "GET" && url.pathname === "/events") {
      const old = sessions.get(code);
      if (old) {
        old.res.write(`data: ${JSON.stringify({ type: "replaced" })}

`);
        clearInterval(old.keepAlive);
        old.res.end();
      }
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
      const keepAlive = setInterval(() => res.write(": ping\n\n"), 15e3);
      const session = { res, keepAlive };
      sessions.set(code, session);
      send(code, paired === code ? { type: "paired", agent: agentName } : { type: "hello" });
      req2.on("close", () => {
        clearInterval(keepAlive);
        if (sessions.get(code) === session) sessions.delete(code);
      });
      return;
    }
    if (req2.method === "POST" && url.pathname === "/reply") {
      let body = "";
      req2.setEncoding("utf8");
      req2.on("data", (chunk) => {
        body += chunk;
        if (body.length > 4e6) req2.destroy();
      });
      req2.on("end", () => {
        let reply;
        try {
          reply = JSON.parse(body);
        } catch {
          res.writeHead(400).end();
          return;
        }
        const p = pending.get(reply.id);
        if (p && code === paired) {
          pending.delete(reply.id);
          clearTimeout(p.timer);
          p.resolve(reply);
        }
        res.writeHead(204).end();
      });
      return;
    }
    res.writeHead(404).end();
  });
  let agentName = "";
  return new Promise((resolve2, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      server.off("error", reject);
      const bridge = {
        port: server.address().port,
        get paired() {
          return paired;
        },
        async pair(raw, agent, waitMs = 5e3) {
          const code = raw.trim().toUpperCase();
          if (!isPairCode(code)) throw new BridgeError(`'${raw}' is not a pair code. The Editor shows a 4-character code after you click Connect agent.`);
          const until = Date.now() + waitMs;
          while (!sessions.has(code) && Date.now() < until) await new Promise((r) => setTimeout(r, 100));
          if (!sessions.has(code)) {
            throw new BridgeError(
              `No Editor with code ${code} is connected. Open the Editor on slop-war.com, click Connect agent, and allow local network access if the browser asks.`
            );
          }
          paired = code;
          agentName = agent;
          send(code, { type: "paired", agent });
        },
        request(op, args) {
          const code = paired;
          if (!code) return Promise.reject(new BridgeError("Not paired with an Editor yet. Ask the player for the code shown in the Editor, then call pair_editor."));
          const id = nextId++;
          return new Promise((res, rej) => {
            const timer = setTimeout(() => {
              pending.delete(id);
              rej(new BridgeError("The Editor did not answer in time (it may be paused or closed)."));
            }, REQUEST_TIMEOUT_MS);
            pending.set(id, {
              timer,
              resolve: (r) => r.ok ? res(r.result) : rej(new BridgeError(r.error))
            });
            if (!send(code, { type: "request", req: { id, op, args } })) {
              clearTimeout(timer);
              pending.delete(id);
              rej(new BridgeError(`The Editor with code ${code} is not connected. Reopen it, click Connect agent and pair again.`));
            }
          });
        },
        close() {
          for (const s of sessions.values()) {
            clearInterval(s.keepAlive);
            s.res.end();
          }
          for (const p of pending.values()) clearTimeout(p.timer);
          return new Promise((r) => server.close(() => r()));
        }
      };
      resolve2(bridge);
    });
  });
}

// packages/mcp/src/server.ts
var SERVER_NAME = "slop-war";
var VERSION = "0.1.0";
var API_URI = "slop-war://api";
var BOT_TOPIC = "Bot";
var docs;
var codex = (only) => only === BOT_TOPIC ? botApiSource() : describeApi(docs ??= parseDocs(apiTypesSource()), only);
var INSTRUCTIONS = `Slop War Editor bridge. The player has the Slop War Editor open in their browser and sees everything you do there.
1. Ask the player for the 4-character code the Editor shows after they click Connect agent, then call pair_editor.
2. read_file opens a file for the player and returns its source and issues; write_file replaces it and returns the issues left.
   Keep issues at zero errors. Make a few focused changes at a time so the player can follow.
3. Races: call describe_api once to learn every field, its range and meaning. Tune a unit with set_unit_fields. Units are priced from their stats:
   never write costs. A unit fails SW3007 when price.budget > 1 (worth more than 115 value per supply).
   Unit art comes in 2 looks: view 'top' (quick, 1 drawing) or view '3/4' (high quality, 5 facings). Keep one look across a race.
   Draw in a file on disk (a script of yours may print it) and pass write_file its path. Look at the result with preview_art, then fix single shapes with set_unit_fields.
4. Bots: call describe_api with topic Bot once, and read the house bots (Easy, Medium and Hard: ids cadet, captain, commander) for examples.
   Try how a bot handles its units with play_scene: a small fight, done in seconds and the same every time, so a change in the result comes from your change.
   Then test_match for the whole game. Pass the map and seed of a report to play the same match again with your new code.
5. In a report, read faults and refused orders first, then orders (did the bot do what you wrote?) and the story. console.log in the bot shows up in logs.
6. To learn from a ranked match, call match_report with its id.`;
var FILE_KINDS = {
  unit: "a unit",
  building: "a building",
  research: "a research",
  race: "a race's own fields: name, mechanics, economy (id: race id)",
  bot: "a bot, TypeScript against @slopwar/api; `brain(ctx)` from @slopwar/ai/v1 plays whatever the bot leaves to it"
};
var ART_KINDS = Object.keys({ unit: 1, building: 1, race: 1 });
var RACE_PROP = { type: "string", description: "Race id. Default: the race open in the Editor." };
var UNIT_PROPS = { race: RACE_PROP, unit: { type: "string", description: "Unit id, e.g. crawler. Default: the unit open in the Editor." } };
var FILE_PROPS = {
  kind: { type: "string", enum: Object.keys(FILE_KINDS), description: Object.entries(FILE_KINDS).map(([k, v]) => `${k}: ${v}`).join("; ") },
  race: { ...RACE_PROP, description: "Race of a unit, building or research. Default: the race open in the Editor." },
  id: { type: "string", description: "Its id. write_file with a new id makes a new one." }
};
var ARMY = {
  type: "object",
  minProperties: 1,
  additionalProperties: { type: "integer", minimum: 1, maximum: 99 }
};
var given = (a, ...keys) => Object.fromEntries(keys.filter((k) => a[k] !== void 0 && a[k] !== null && a[k] !== "").map((k) => [k, a[k]]));
function fileRef(a) {
  const kind = a.kind;
  switch (kind) {
    case "race":
      return { kind, race: str2(a.id ?? a.race, "id") };
    case "bot":
      return { kind, id: str2(a.id, "id") };
    case "unit":
    case "building":
    case "research":
      return { kind, ...given(a, "race"), id: str2(a.id, "id") };
    default:
      throw new BridgeError(`'kind' is one of ${Object.keys(FILE_KINDS).join(", ")}.`);
  }
}
function artRef(a) {
  const ref2 = fileRef(a);
  if (ref2.kind === "bot" || ref2.kind === "research") throw new BridgeError(`A ${ref2.kind} has no art: 'kind' is one of ${ART_KINDS.join(", ")}.`);
  return ref2;
}
function fileSource(a) {
  const { source, path } = given(a, "source", "path");
  if (source === void 0 === (path === void 0)) throw new BridgeError("Pass either 'source' or 'path'.");
  if (path === void 0) return str2(source, "source");
  const file = str2(path, "path");
  if (!file.endsWith(".ts")) throw new BridgeError(`'path' is a .ts file, not ${file}.`);
  return readFileSync(file, "utf8");
}
var TOOLS = [
  {
    name: "describe_api",
    description: `Every field a unit (and its weapons, abilities, effects, auras, art, sounds), building, research or race accepts: type, allowed range or choices, required (*) and meaning. Read from the game's own checker, so always current. Topic ${BOT_TOPIC}: the TypeScript types a bot is written against, \`ctx\` and \`brain\`.`,
    inputSchema: {
      type: "object",
      properties: { topic: { type: "string", enum: [...CODEX.map((c) => c.title), BOT_TOPIC], description: `Only this part. Omit for everything about races. ${BOT_TOPIC} comes only by name.` } },
      additionalProperties: false
    }
  },
  {
    name: "pair_editor",
    description: "Connect to the Slop War Editor open in the player's browser, using the 4-character code it shows after Connect agent.",
    inputSchema: { type: "object", properties: { code: { type: "string", description: "Pair code, e.g. K7Q4" } }, required: ["code"], additionalProperties: false }
  },
  {
    name: "get_editor_state",
    description: "What the player has: their races, the units (with their error counts), buildings and research of the open one, their bots with the scenes of each, and the file they are looking at.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false }
  },
  {
    name: "set_unit_fields",
    description: "Change fields of a unit (default: the open one). Paths are dot paths into the unit definition: hp, armor, speed, sight, supply, tier, size, shields, weapons.0.damage, weapons.0.cooldown, weapons.0.range, weapons.0.bonus.armored, abilities.<id>.cooldown, art.parts.3.fill, art.facings.se.parts.12, sound.attack.0.gain, ... Lists count from 0. A null value removes an optional field or a list item. Returns its source without art and sound, new price, budget and issues.",
    inputSchema: {
      type: "object",
      properties: {
        ...UNIT_PROPS,
        changes: {
          type: "array",
          minItems: 1,
          items: {
            type: "object",
            properties: { path: { type: "string" }, value: { description: "Any JSON value" } },
            required: ["path", "value"],
            additionalProperties: false
          }
        }
      },
      required: ["changes"],
      additionalProperties: false
    }
  },
  {
    name: "play_scene",
    description: "Play a small fight in the Editor to test how a bot handles its units: `mine` against `enemies`, everything researched, full energy, 2 game minutes at most. Enemies attack and cast by themselves. Armies without `scene` make a new scene tab, with `scene` they change that tab first, and `scene` alone plays the tab as it is. The player sees the tab and can play it too. Same scene and same code, same fight. Returns who won, who is left on both sides, the orders and spells the game took from your bot, the story, faults (with stack), refused orders (SW8xxx, with hints) and console.log lines. Takes seconds.",
    inputSchema: {
      type: "object",
      properties: {
        bot: { type: "string", description: "One of the player's bots. Default: the bot open in the Editor." },
        scene: { type: "integer", minimum: 1, description: "Which of the bot's scene tabs, 1 is the first (get_editor_state lists them). Change only those you made, unless the player asks." },
        mine: { ...ARMY, description: 'Your army as race:unit and count, e.g. { "fish:torpedo-ray": 6 }. A bot tied to a race only leads that race.' },
        enemies: { ...ARMY, description: "The enemy army, of any races." },
        map: { type: "string", description: "1v1 map id: the fight is on open ground near its middle. Default: the one picked in the Editor." }
      },
      additionalProperties: false
    }
  },
  {
    name: "test_match",
    description: "Play a practice match in the player's browser: a bot against another, each on the race it names (drafts applied). A race-agnostic bot plays the race picked in the Editor, its opponent mirrors it. Returns the same report as play_scene, plus the map and seed to play this match again.",
    inputSchema: {
      type: "object",
      properties: {
        bot: { type: "string", description: "Bot flying your race: a house bot (cadet, captain, commander) or one of the player's. Default: the bot open in the Editor, else commander." },
        vs: { type: "string", description: "Bot to play against: a house bot or one of the player's. Default: the one picked in the Editor." },
        map: { type: "string", description: "1v1 map id, e.g. twin-craters, mistwood or red-canyon. Default: the one picked in the Editor, else random." },
        seed: { type: "integer", minimum: 1, description: "Seed of an earlier report, with its map: plays that match again. Default: random." },
        minutes: { type: "number", minimum: 1, maximum: 20, description: "Game minutes before it is decided on score. Default 20, the ranked length." }
      },
      additionalProperties: false
    }
  },
  {
    name: "match_report",
    description: "Report on a ranked match that already happened (an id from the digest email or the Arena): replays it in the player's browser and returns the same report as test_match for one side, plus which bot played. Use it on a loss, then read_file the bot, write_file a fix and play it.",
    inputSchema: {
      type: "object",
      properties: {
        match: { type: "string", description: "Match id, e.g. 01M95YFH488K1DAH5XJD6Z37B4 (the replay= part of a replay link)." },
        player: { type: "string", description: "Handle whose side to report. Default: the signed-in player, else the loser." }
      },
      required: ["match"],
      additionalProperties: false
    }
  },
  {
    name: "reset_unit",
    description: "Drop every change to a unit (default: the open one) and go back to its saved definition.",
    inputSchema: { type: "object", properties: UNIT_PROPS, additionalProperties: false }
  },
  {
    name: "read_file",
    description: "Open a unit, building, research, race or bot in the Editor, where the player sees it, and return its TypeScript source, issues and (of a unit) price. House races (bears, fish, bugs) and other loaded races are read-only: their source comes back without opening. Art, sound and emblem are left out unless look is true.",
    inputSchema: {
      type: "object",
      properties: { ...FILE_PROPS, look: { type: "boolean", description: "Include art, sound and emblem. Default false." } },
      required: ["kind", "id"],
      additionalProperties: false
    }
  },
  {
    name: "write_file",
    description: "Replace the whole source of a unit, building, research, race or bot, as if the player typed it in the Code tab. Pass the text as source, or the path of a file that has it: better for art, which is long. Only a bot is code that runs. The others are read as plain values: numbers, strings, true/false, null, [ ] and { }, without constants, helpers or spreads. To compute art, run your own script and let it print the finished file. Leave out art, sound or emblem to keep the current ones. Returns the source as it is now and its issues: SWxxxx with a fix, or for a bot its type errors by line. Read a file first (for a new id, one of the same kind) and keep its shape.",
    inputSchema: {
      type: "object",
      properties: {
        ...FILE_PROPS,
        source: { type: "string", description: "The whole file. Leave out when you pass path." },
        path: { type: "string", description: "Absolute path of a .ts file on this computer with the whole file." }
      },
      required: ["kind", "id"],
      additionalProperties: false
    }
  },
  {
    name: "preview_art",
    description: "See the art of a unit, building or race emblem as the game draws it: a picture with every facing, 5 frames of each animation, and its real size in a match in two team colours. Look after every change to art. House races work too, to compare with.",
    inputSchema: {
      type: "object",
      properties: { ...FILE_PROPS, kind: { type: "string", enum: ART_KINDS }, id: { type: "string", description: "Its id; for an emblem the race id." } },
      required: ["kind", "id"],
      additionalProperties: false
    }
  }
];
var str2 = (v, name) => {
  if (typeof v !== "string" || !v) throw new BridgeError(`'${name}' must be a non-empty string.`);
  return v;
};
var SlopMcp = class {
  bridge = null;
  agent = "";
  ports;
  constructor(ports = BRIDGE_PORTS) {
    this.ports = ports;
  }
  /** Open the bridge right away so the Editor can connect before the first tool call. */
  async warmUp() {
    try {
      await this.getBridge();
    } catch (e) {
      process.stderr.write(`${e.message}
`);
    }
  }
  getBridge() {
    return this.bridge ??= startBridge(this.ports).catch((e) => {
      this.bridge = null;
      throw e;
    });
  }
  ask(op, args) {
    return this.getBridge().then((b) => b.request(op, args));
  }
  async callTool(name, args) {
    switch (name) {
      case "describe_api":
        return codex(given(args, "topic").topic);
      case "pair_editor": {
        const b = await this.getBridge();
        await b.pair(str2(args.code, "code"), this.agent);
        return b.request("state", {});
      }
      case "get_editor_state":
        return this.ask("state", {});
      case "set_unit_fields": {
        const raw = args.changes;
        if (!Array.isArray(raw) || !raw.length) throw new BridgeError("'changes' must be a non-empty array of { path, value }.");
        const changes = raw.map((c, i) => {
          const o = c ?? {};
          return { path: str2(o.path, `changes[${i}].path`), value: o.value === void 0 ? null : o.value };
        });
        return this.ask("set", { ...given(args, "race", "unit"), changes });
      }
      case "reset_unit":
        return this.ask("reset", given(args, "race", "unit"));
      case "play_scene":
        return this.ask("scene", given(args, "bot", "scene", "mine", "enemies", "map"));
      case "test_match":
        return this.ask("match", given(args, "bot", "vs", "map", "seed", "minutes"));
      case "match_report":
        return this.ask("report", { match: str2(args.match, "match"), ...given(args, "player") });
      case "read_file":
        return this.ask("read", { ...fileRef(args), ...args.look === true ? { look: true } : {} });
      case "write_file":
        return this.ask("write", { file: fileRef(args), source: fileSource(args) });
      default:
        throw new BridgeError(`Unknown tool '${name}'.`);
    }
  }
  /** Handle one JSON-RPC message; returns the response, or null for notifications. */
  async handle(msg) {
    const id = msg.id ?? null;
    const ok = (result) => ({ jsonrpc: "2.0", id, result });
    if (msg.id === void 0) return null;
    switch (msg.method) {
      case "initialize": {
        const p = msg.params ?? {};
        const { name = "" } = p.clientInfo ?? {};
        this.agent = (name.charAt(0).toUpperCase() + name.slice(1, 18)).split("-")[0];
        return ok({
          protocolVersion: typeof p.protocolVersion === "string" ? p.protocolVersion : "2025-06-18",
          capabilities: { tools: {}, resources: {} },
          serverInfo: { name: SERVER_NAME, version: VERSION },
          instructions: INSTRUCTIONS
        });
      }
      case "ping":
        return ok({});
      case "tools/list":
        return ok({ tools: TOOLS });
      case "resources/list":
        return ok({ resources: [{ uri: API_URI, name: "Slop War content API", description: "Every field, range and meaning (same as describe_api).", mimeType: "text/plain" }] });
      case "resources/read":
        if (msg.params?.uri !== API_URI) return { jsonrpc: "2.0", id, error: { code: -32602, message: `Unknown resource ${String(msg.params?.uri)}` } };
        return ok({ contents: [{ uri: API_URI, mimeType: "text/plain", text: codex() }] });
      case "tools/call": {
        const p = msg.params ?? {};
        const args = p.arguments ?? {};
        try {
          if (p.name === "preview_art") {
            const { png } = await this.ask("picture", artRef(args));
            return ok({ content: [{ type: "image", data: png, mimeType: "image/png" }] });
          }
          const result = await this.callTool(String(p.name), args);
          return ok({ content: [{ type: "text", text: typeof result === "string" ? result : JSON.stringify(result, null, 1) }] });
        } catch (e) {
          return ok({ content: [{ type: "text", text: e.message }], isError: true });
        }
      }
      default:
        return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${msg.method}` } };
    }
  }
  async close() {
    await (await this.bridge)?.close();
  }
};
async function runMcp() {
  const mcp = new SlopMcp();
  void mcp.warmUp();
  const rl = createInterface({ input: process.stdin });
  const write = (o) => process.stdout.write(JSON.stringify(o) + "\n");
  const inflight = /* @__PURE__ */ new Set();
  rl.on("line", (line) => {
    if (!line.trim()) return;
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      write({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
      return;
    }
    const job = mcp.handle(msg).then((res) => {
      if (res) write(res);
    });
    inflight.add(job);
    void job.finally(() => inflight.delete(job));
  });
  await new Promise((r) => rl.once("close", () => r()));
  await Promise.allSettled([...inflight]);
  await mcp.close();
}

// packages/mcp/src/main.ts
await runMcp();
