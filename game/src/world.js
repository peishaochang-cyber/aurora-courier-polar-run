// world.js — the polar-night valley: a snow heightfield with a frozen
// lake, a pine forest, a lantern-lit village, a lighthouse on the point
// and the home ice-strip. Everything is procedural and deterministic,
// so the valley is the same on every visit and every screenshot.

export const RUNWAY = { x: 0, z: 0, heading: 0, length: 620, width: 46 };

// Eight lantern rings strung around the valley. The courier threads
// them in order, then comes home to the ice-strip.
export const RINGS = [
  { x: 0,     z: 900,   y: 150, r: 62 },
  { x: 620,   z: 1500,  y: 190, r: 62 },
  { x: 1080,  z: 1200,  y: 240, r: 64 },
  { x: 1120,  z: 250,   y: 255, r: 64 },
  { x: 950,   z: -650,  y: 250, r: 66 },
  { x: 150,   z: -1150, y: 215, r: 66 },
  { x: -800,  z: -850,  y: 245, r: 64 },
  { x: -950,  z: 150,   y: 195, r: 62 },
];

// Deterministic hash noise in [0,1) for scatter placement and sparkle.
export function hash(a, b) {
  let n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function ridge(x, z) {
  // Two mountain walls east and west, closing in far north and south,
  // broken up by spurs so the skyline is jagged, not a smooth ramp.
  const side = Math.max(0, Math.abs(x) - 980) / 820;
  const ends = Math.max(0, Math.abs(z) - 1850) / 850;
  const spur = 0.72 + 0.28 * Math.sin(z * 0.004 + Math.sign(x) * 2.0) +
               0.16 * Math.sin(x * 0.006 - z * 0.002);
  return (side * side * 390 + ends * ends * 350) * spur;
}

// Ground height at a world point. The valley floor sits near 0, the
// frozen lake is dead flat at -4, and the ice-strip plateau is levelled.
export function groundHeight(x, z) {
  let h = ridge(x, z);
  h += 26 * Math.sin(x * 0.0016 + 1.7) * Math.cos(z * 0.0013);
  h += 13 * Math.sin(x * 0.0042) * Math.sin(z * 0.0037 + 0.6);
  h += 5 * Math.sin(x * 0.011 + z * 0.008);
  // Frozen lake basin, south-east of the strip.
  const lakeD = Math.hypot((x - 780) / 620, (z + 420) / 480);
  if (lakeD < 1.25) {
    const t = Math.min(1, Math.max(0, (1.25 - lakeD) / 0.45));
    h = h * (1 - t) + -4 * t;
  }
  // Level the ice-strip and its apron.
  const stripD = Math.max(Math.abs(x) / 130, Math.abs(z) / 430);
  if (stripD < 1.6) {
    const t = Math.min(1, Math.max(0, (1.6 - stripD) / 0.7));
    h = h * (1 - t);
  }
  return h;
}

export function isLake(x, z) {
  return Math.hypot((x - 780) / 620, (z + 420) / 480) < 0.98;
}

export function onRunway(x, z) {
  return Math.abs(x - RUNWAY.x) < RUNWAY.width / 2 &&
         Math.abs(z - RUNWAY.z) < RUNWAY.length / 2;
}

// Pine forest: scattered once, kept off the lake, strip and village.
export const PINES = [];
for (let i = 0; i < 2200 && PINES.length < 720; i++) {
  const x = (hash(i, 1) - 0.5) * 3400;
  const z = (hash(i, 2) - 0.5) * 4200;
  if (isLake(x, z) || Math.abs(x) < 170 && Math.abs(z) < 520) continue;
  if (Math.hypot(x + 520, z - 620) < 260) continue; // village clearing
  const h = groundHeight(x, z);
  if (h > 300) continue;
  PINES.push({ x, z, h, s: 0.75 + hash(i, 3) * 0.9 });
}

// Village cabins west of the strip, each with warm windows.
export const CABINS = [];
for (let i = 0; i < 26; i++) {
  const a = hash(i, 7) * Math.PI * 2;
  const d = 40 + hash(i, 8) * 190;
  const x = -520 + Math.cos(a) * d;
  const z = 620 + Math.sin(a) * d * 0.8;
  CABINS.push({ x, z, h: groundHeight(x, z), s: 0.8 + hash(i, 9) * 0.7,
                rot: hash(i, 10) * Math.PI });
}

export const LIGHTHOUSE = { x: 1180, z: -980 };
LIGHTHOUSE.h = groundHeight(LIGHTHOUSE.x, LIGHTHOUSE.z);

// Runway edge lights, amber, down both sides of the ice-strip.
export const STRIP_LIGHTS = [];
for (let z = -RUNWAY.length / 2; z <= RUNWAY.length / 2; z += 62) {
  STRIP_LIGHTS.push({ x: -RUNWAY.width / 2 - 6, z });
  STRIP_LIGHTS.push({ x: RUNWAY.width / 2 + 6, z });
}
