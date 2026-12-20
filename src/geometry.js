// Procedural flower geometry -> triangle soup. Pure, no DOM.
// Every triangle carries a material id ('rose','stem','vase',...) and a
// precomputed Lambert shading factor so the rasterizer can recolor without
// rebuilding geometry.

import { SPECIES, mulberry32 } from './generator.js';

const LIGHT = normalize([0.45, 1.0, 0.65]);
const AMBIENT = 0.30;
const TWO_PI = Math.PI * 2;

// ---- small vector helpers -------------------------------------------------
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function normalize(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

function faceNormal(p0, p1, p2) { return normalize(cross(sub(p1, p0), sub(p2, p0))); }
function shade(n) { return Math.min(1.35, AMBIENT + 0.85 * Math.abs(dot(n, LIGHT))); }

// ---- species presets ------------------------------------------------------
const SPECIES_PRESETS = {
  rose: { petals: 12, spiral: true, tilt: 0.7, rise: 0.06, petal: { length: 0.5, width: 0.26, cup: 0.10, bend: 0.16 }, disc: null },
  tulip: { petals: 6, spiral: false, tilt: 0.32, rise: 0.0, petal: { length: 0.72, width: 0.30, cup: 0.26, bend: -0.04 }, disc: null },
  daisy: { petals: 16, spiral: false, tilt: 1.35, rise: 0.0, petal: { length: 0.55, width: 0.10, cup: 0.03, bend: 0.02 }, disc: { r: 0.13, y: 0.02 } },
  sunflower: { petals: 20, spiral: false, tilt: 1.4, rise: 0.0, petal: { length: 0.5, width: 0.085, cup: 0.02, bend: 0.02 }, disc: { r: 0.20, y: 0.03 } },
  lavender: { type: 'spike', florets: 24, length: 0.85, radius: 0.10 },
};

// ---- scene builder --------------------------------------------------------
export function buildScene(params) {
  const positions = [];
  const tris = [];
  const sink = (p0, p1, p2, mat) => {
    const base = positions.length;
    positions.push(p0, p1, p2);
    tris.push({ a: base, b: base + 1, c: base + 2, mat, lum: shade(faceNormal(p0, p1, p2)) });
  };

  const mouth = addVase(sink, params.vase);

  const rnd = mulberry32((params.seed ^ 0x85ebca6b) >>> 0);
  const speciesList = [];
  for (const s of SPECIES) for (let k = 0; k < (params.counts[s] || 0); k++) speciesList.push(s);

  const pts = layoutBlooms(speciesList.length, params.arrangement, rnd);
  const bloomPositions = [];
  const stemTops = [];
  speciesList.forEach((sp, i) => {
    const pos = pts[i];
    const bt = bloomTransform(pos, Math.atan2(pos[2], pos[0]) || 0, rnd);
    addBloom(sink, sp, bt, rnd);
    bloomPositions.push(pos);
    const base = [0, mouth.y, 0];
    const top = [pos[0] * 0.7, pos[1] - 0.16, pos[2] * 0.7];
    addStem(sink, base, top, 0.022, rnd);
    stemTops.push(top);
    addLeaf(sink, base, top, rnd);
  });

  return { positions, tris, bounds: computeBounds(positions), debug: { bloomPositions, stemTops, bloomCount: speciesList.length } };
}

function computeBounds(positions) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const p of positions) for (let i = 0; i < 3; i++) { if (p[i] < min[i]) min[i] = p[i]; if (p[i] > max[i]) max[i] = p[i]; }
  if (!positions.length) return { min: [0, 0, 0], max: [0, 0, 0], center: [0, 0, 0], radius: 1 };
  const center = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
  const radius = Math.max(0.5, Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2);
  return { min, max, center, radius };
}

// ---- bloom placement ------------------------------------------------------
function layoutBlooms(n, arrangement, rnd) {
  const pts = [];
  const R = 0.52, yBase = 1.0, ySpread = 0.5;
  for (let i = 0; i < n; i++) {
    let x, z, y;
    if (arrangement === 'radial') {
      const ang = (i / Math.max(1, n)) * TWO_PI + rnd() * 0.25;
      const rr = R * (0.8 + 0.2 * rnd());
      x = Math.cos(ang) * rr; z = Math.sin(ang) * rr;
      y = yBase + 0.28 * (1 - rr / R) + rnd() * 0.08;
    } else if (arrangement === 'fan') {
      const t = n === 1 ? 0.5 : i / (n - 1);
      const ang = (t - 0.5) * 2.2;
      const rr = R * (0.6 + 0.4 * rnd());
      x = Math.sin(ang) * rr; z = Math.cos(ang) * 0.16;
      y = yBase + Math.cos(ang) * 0.22 + rnd() * 0.08;
    } else { // cluster
      const ang = rnd() * TWO_PI; const rr = R * Math.sqrt(rnd());
      x = Math.cos(ang) * rr; z = Math.sin(ang) * rr;
      y = yBase + (1 - rr / R) * 0.18 + rnd() * ySpread * 0.6;
    }
    pts.push([x, y, z]);
  }
  return pts;
}

function bloomTransform(pos, outward, rnd) {
  const yaw = rnd() * TWO_PI;
  const scale = 0.72 + 0.2 * rnd();
  const lean = 0.12 + 0.28 * rnd();
  const a = outward + yaw * 0.15;
  const cl = Math.cos(lean), sl = Math.sin(lean);
  const ca = Math.cos(a), sa = Math.sin(a);
  return (p) => {
    const x = p[0] * scale, y = p[1] * scale, z = p[2] * scale;
    const y2 = y * cl - z * sl, z2 = y * sl + z * cl;
    const x3 = x * ca + z2 * sa, z3 = -x * sa + z2 * ca;
    return [x3 + pos[0], y2 + pos[1], z3 + pos[2]];
  };
}

function addBloom(sink, sp, transform, rnd) {
  const P = SPECIES_PRESETS[sp] || SPECIES_PRESETS.rose;
  if (P.type === 'spike') { addSpike(sink, transform, P, rnd); return; }
  for (let i = 0; i < P.petals; i++) {
    const frac = i / P.petals;
    const angle = i * 2.399963 + (rnd() - 0.5) * 0.15; // golden angle
    const layerR = P.spiral ? 0.015 + 0.09 * frac : 0.02;
    const scale = 1 - 0.22 * frac;
    const tilt = P.tilt * (0.55 + 0.7 * frac);
    const off = [Math.cos(angle) * layerR, P.rise * frac, Math.sin(angle) * layerR];
    addPetal(sink, transform, angle, tilt, off, scale, P.petal, sp);
  }
  if (P.disc) addDisc(sink, transform, P.disc, sp);
}

// A petal is a curved NxM grid surface, grown along +Y with a cup and bend.
function addPetal(sink, transform, angle, tilt, off, scale, petal, mat) {
  const NU = 4, NV = 3;
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  const ca = Math.cos(angle), sa = Math.sin(angle);
  const place = (u, v) => {
    const w = petal.width * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.03)));
    let x = v * w, y = u * petal.length, z = petal.cup * (v * v) - petal.bend * u * u;
    x *= scale; y *= scale; z *= scale;
    const y2 = y * ct - z * st, z2 = y * st + z * ct;
    const x3 = x * ca + z2 * sa, z3 = -x * sa + z2 * ca;
    return transform([x3 + off[0], y2 + off[1], z3 + off[2]]);
  };
  const grid = [];
  for (let iu = 0; iu <= NU; iu++) {
    const row = [];
    for (let iv = 0; iv <= NV; iv++) row.push(place(iu / NU, (iv / NV) * 2 - 1));
    grid.push(row);
  }
  for (let iu = 0; iu < NU; iu++) for (let iv = 0; iv < NV; iv++) {
    const a = grid[iu][iv], b = grid[iu][iv + 1], c = grid[iu + 1][iv + 1], d = grid[iu + 1][iv];
    sink(a, b, c, mat); sink(a, c, d, mat);
  }
}

function addDisc(sink, transform, d, mat) {
  const rings = 4, segs = 8, R = d.r, cy = d.y || 0.03;
  const grid = [];
  for (let i = 0; i <= rings; i++) {
    const phi = (i / rings) * Math.PI;
    const row = [];
    for (let j = 0; j <= segs; j++) {
      const th = (j / segs) * TWO_PI;
      const x = Math.sin(phi) * Math.cos(th) * R;
      const z = Math.sin(phi) * Math.sin(th) * R;
      const y = Math.cos(phi) * R * 0.5 + cy;
      row.push(transform([x, y, z]));
    }
    grid.push(row);
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    const a = grid[i][j], b = grid[i][j + 1], c = grid[i + 1][j + 1], e = grid[i + 1][j];
    sink(a, b, c, 'disc'); sink(a, c, e, 'disc');
  }
}

// Lavender: a vertical spike of tiny florets (small fuzzy spheres).
function addSpike(sink, transform, P, rnd) {
  const n = P.florets;
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1);
    const y = t * P.length;
    const rr = P.radius * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.05))) * (0.6 + 0.4 * rnd());
    const ang = i * 2.399963 + rnd() * 0.3;
    const R = P.radius * (0.9 - 0.5 * t) * (0.7 + 0.3 * rnd());
    addFloret(sink, transform, [Math.cos(ang) * rr, y, Math.sin(ang) * rr], R, 'lavender');
  }
}

function addFloret(sink, transform, c, R, mat) {
  const rings = 3, segs = 6;
  const grid = [];
  for (let i = 0; i <= rings; i++) {
    const phi = (i / rings) * Math.PI;
    const row = [];
    for (let j = 0; j <= segs; j++) {
      const th = (j / segs) * TWO_PI;
      const x = Math.sin(phi) * Math.cos(th) * R + c[0];
      const y = Math.cos(phi) * R * 0.8 + c[1];
      const z = Math.sin(phi) * Math.sin(th) * R + c[2];
      row.push(transform([x, y, z]));
    }
    grid.push(row);
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    const a = grid[i][j], b = grid[i][j + 1], cc = grid[i + 1][j + 1], e = grid[i + 1][j];
    sink(a, b, cc, mat); sink(a, cc, e, mat);
  }
}

// ---- stems / leaves -------------------------------------------------------
function addStem(sink, base, top, r, rnd) {
  const dir = normalize(sub(top, base));
  let up = [0, 1, 0];
  if (Math.abs(dot(dir, up)) > 0.9) up = [1, 0, 0];
  const s1 = normalize(cross(dir, up));
  const s2 = normalize(cross(dir, s1));
  const segs = 6, rings = 5;
  const rTop = r * 0.7;
  const pts = [];
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const c = [base[0] + (top[0] - base[0]) * t, base[1] + (top[1] - base[1]) * t, base[2] + (top[2] - base[2]) * t];
    const rr = r + (rTop - r) * t;
    const ring = [];
    for (let j = 0; j < segs; j++) {
      const a = (j / segs) * TWO_PI;
      ring.push([c[0] + (s1[0] * Math.cos(a) + s2[0] * Math.sin(a)) * rr,
                 c[1] + (s1[1] * Math.cos(a) + s2[1] * Math.sin(a)) * rr,
                 c[2] + (s1[2] * Math.cos(a) + s2[2] * Math.sin(a)) * rr]);
    }
    pts.push(ring);
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    const j2 = (j + 1) % segs;
    sink(pts[i][j], pts[i][j2], pts[i + 1][j2], 'stem');
    sink(pts[i][j], pts[i + 1][j2], pts[i + 1][j], 'stem');
  }
}

function addLeaf(sink, base, top, rnd) {
  const dir = normalize(sub(top, base));
  let up = [0, 1, 0];
  if (Math.abs(dot(dir, up)) > 0.9) up = [1, 0, 0];
  let side = normalize(cross(dir, up));
  if (rnd() < 0.5) side = [-side[0], -side[1], -side[2]];
  const t = 0.55;
  const m = [base[0] + (top[0] - base[0]) * t, base[1] + (top[1] - base[1]) * t, base[2] + (top[2] - base[2]) * t];
  const L = 0.22;
  const tip = [m[0] + side[0] * L, m[1] + side[1] * L - 0.02, m[2] + side[2] * L];
  const a = [m[0] + side[0] * L * 0.4 + dir[0] * 0.04, m[1] + side[1] * L * 0.4 + dir[1] * 0.04, m[2] + side[2] * L * 0.4 + dir[2] * 0.04];
  const b = [m[0] + side[0] * L * 0.4 - dir[0] * 0.04, m[1] + side[1] * L * 0.4 - dir[1] * 0.04, m[2] + side[2] * L * 0.4 - dir[2] * 0.04];
  sink(m, a, tip, 'leaf'); sink(m, tip, b, 'leaf');
}

// ---- vase -----------------------------------------------------------------
const PROFILES = {
  tall: [[0.15, 0], [0.19, 0.06], [0.18, 0.16], [0.12, 0.30], [0.10, 0.40], [0.135, 0.50], [0.15, 0.55]],
  round: [[0.14, 0], [0.23, 0.09], [0.25, 0.20], [0.21, 0.31], [0.13, 0.40], [0.14, 0.46]],
  bud: [[0.12, 0], [0.18, 0.06], [0.16, 0.14], [0.10, 0.24], [0.11, 0.32]],
};

export function addVase(sink, type) {
  const prof = PROFILES[type] || PROFILES.round;
  const segs = 16;
  const ring = (r, y) => {
    const row = [];
    for (let j = 0; j <= segs; j++) { const a = (j / segs) * TWO_PI; row.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
    return row;
  };
  for (let i = 0; i < prof.length - 1; i++) {
    const [r0, y0] = prof[i], [r1, y1] = prof[i + 1];
    const A = ring(r0, y0), B = ring(r1, y1);
    for (let j = 0; j < segs; j++) {
      sink(A[j], A[j + 1], B[j + 1], 'vase');
      sink(A[j], B[j + 1], B[j], 'vase');
    }
  }
  // bottom cap so it doesn't look hollow from below
  const [r0, y0] = prof[0];
  const c0 = [0, y0, 0];
  const A0 = ring(r0, y0);
  for (let j = 0; j < segs; j++) sink(c0, A0[j + 1], A0[j], 'vase');
  const [rm, ym] = prof[prof.length - 1];
  return { y: ym, r: rm };
}

export { SPECIES_PRESETS };
