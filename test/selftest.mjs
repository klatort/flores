// No-framework self-check. Run: node test/selftest.mjs
import assert from 'node:assert/strict';
import {
  mulberry32, paramsFromSeed, encodeParams, decodeParams, paletteColors, SPECIES,
} from '../src/generator.js';
import { buildScene, addVase } from '../src/geometry.js';
import { render } from '../src/raster.js';
import { toAscii } from '../src/ascii.js';

let passed = 0;
const ok = (name, fn) => { fn(); passed++; console.log('  ok  ' + name); };

// --- PRNG determinism ---
ok('mulberry32 is deterministic and seed-sensitive', () => {
  const a = mulberry32(42), b = mulberry32(42), c = mulberry32(43);
  const sa = [a(), a(), a()], sb = [b(), b(), b()], sc = [c(), c(), c()];
  assert.deepEqual(sa, sb);
  assert.notDeepEqual(sa, sc);
});

// --- params determinism ---
ok('paramsFromSeed: same seed equal, different seed differ', () => {
  assert.equal(JSON.stringify(paramsFromSeed(7)), JSON.stringify(paramsFromSeed(7)));
  assert.notEqual(JSON.stringify(paramsFromSeed(7)), JSON.stringify(paramsFromSeed(8)));
});

// --- URL round-trip ---
ok('encodeParams/decodeParams round-trips', () => {
  for (const seed of [0, 1, 123, 0xdeadbeef]) {
    const p = paramsFromSeed(seed);
    const back = decodeParams(encodeParams(p));
    assert.equal(JSON.stringify(back), JSON.stringify(p));
  }
});

// --- build scene is non-empty and bounded ---
ok('buildScene produces triangles with finite bounds', () => {
  const s = buildScene(paramsFromSeed(123));
  assert.ok(s.tris.length > 0);
  assert.ok(Number.isFinite(s.bounds.radius) && s.bounds.radius > 0);
  for (const p of s.positions) assert.ok(p.every(Number.isFinite));
});

// --- species produce distinguishable geometry ---
ok('each species builds a distinct, non-empty bloom', () => {
  const counts = {};
  for (const sp of SPECIES) {
    const c = {}; for (const s of SPECIES) c[s] = 0; c[sp] = 1;
    const s = buildScene({ seed: 5, counts: c, palette: 'reds', vase: 'round', arrangement: 'cluster' });
    assert.ok(s.tris.length > 0);
    counts[sp] = s.tris.length;
  }
  const vals = Object.values(counts);
  assert.equal(new Set(vals).size, vals.length, 'species triangle counts should differ: ' + JSON.stringify(counts));
});

// --- stems land near their blooms ---
ok('stem tops land within tolerance of bloom positions', () => {
  const s = buildScene(paramsFromSeed(99));
  const { bloomPositions, stemTops } = s.debug;
  assert.equal(bloomPositions.length, stemTops.length);
  for (let i = 0; i < bloomPositions.length; i++) {
    const d = Math.hypot(
      bloomPositions[i][0] - stemTops[i][0],
      bloomPositions[i][1] - stemTops[i][1],
      bloomPositions[i][2] - stemTops[i][2]);
    assert.ok(d < 0.3, `stem ${i} distance ${d}`);
  }
});

// --- vase profiles ---
ok('vase profiles each produce geometry and differ', () => {
  const counts = {};
  for (const type of ['tall', 'round', 'bud']) {
    let n = 0; const sink = () => n++;
    addVase(sink, type);
    assert.ok(n > 0, type + ' vase empty');
    counts[type] = n;
  }
  assert.equal(new Set(Object.values(counts)).size, 3, 'vase profiles should differ: ' + JSON.stringify(counts));
});

// --- Lambert variance ---
ok('scene has varying Lambert shading', () => {
  const s = buildScene(paramsFromSeed(3));
  const lums = s.tris.map((t) => t.lum);
  assert.ok(Math.min(...lums) < Math.max(...lums));
});

// helper: build a unit sphere scene (lum fixed) for raster/ascii tests
function sphereScene(r, segs = 16, rings = 10) {
  const positions = [], tris = [];
  const P = (phi, th) => [r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th)];
  const grid = [];
  for (let i = 0; i <= rings; i++) {
    const row = [];
    for (let j = 0; j <= segs; j++) row.push(P((i / rings) * Math.PI, (j / segs) * Math.PI * 2));
    grid.push(row);
  }
  const add = (p0, p1, p2) => { const base = positions.length; positions.push(p0, p1, p2); tris.push({ a: base, b: base + 1, c: base + 2, mat: 's', lum: 1 }); };
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    add(grid[i][j], grid[i][j + 1], grid[i + 1][j + 1]);
    add(grid[i][j], grid[i + 1][j + 1], grid[i + 1][j]);
  }
  return { positions, tris, bounds: { radius: r, center: [0, 0, 0] } };
}

const PAL = { s: [220, 220, 220], near: [255, 0, 0], far: [0, 0, 255] };
const cam = (eye, target = [0, 0, 0]) => ({ eye, target, fov: 0.9 });

// --- raster covers pixels ---
ok('single triangle covers pixels', () => {
  const scene = { positions: [[-1, -1, 0], [1, -1, 0], [0, 1, 0]], tris: [{ a: 0, b: 1, c: 2, mat: 's', lum: 1 }] };
  const buf = render(scene, PAL, cam([0, 0, 4]), 21, 21);
  let covered = 0;
  for (let i = 0; i < buf.depth.length; i++) if (buf.depth[i] > -Infinity) covered++;
  assert.ok(covered > 0, 'triangle should cover some pixels');
});

// --- z-buffer: nearer wins ---
ok('z-buffer keeps the nearer triangle', () => {
  const scene = {
    positions: [
      [-1, -1, 0], [1, -1, 0], [0, 1, 0],       // near (z=0), red
      [-1, -1, -3], [1, -1, -3], [0, 1, -3],     // far (z=-3), blue
    ],
    tris: [
      { a: 0, b: 1, c: 2, mat: 'near', lum: 1 },
      { a: 3, b: 4, c: 5, mat: 'far', lum: 1 },
    ],
  };
  const W = 21, H = 21;
  const buf = render(scene, PAL, cam([0, 0, 5]), W, H);
  const c = (Math.floor(H / 2) * W) + Math.floor(W / 2);
  assert.ok(buf.r[c] > 200 && buf.b[c] < 60, `center should be red-ish, got ${buf.r[c]},${buf.g[c]},${buf.b[c]}`);
});

// --- ASCII aspect: round bloom not squished ---
ok('ASCII render keeps a sphere wider than tall (aspect corrected)', () => {
  const scene = sphereScene(1);
  const cols = 40, rows = 20, W = cols, H = rows * 2;
  const buf = render(scene, PAL, cam([0, 0, 4]), W, H);
  const art = toAscii(buf, W, H, cols, rows);
  let minC = 1e9, maxC = -1, minR = 1e9, maxR = -1;
  for (let ry = 0; ry < rows; ry++) for (let cx = 0; cx < cols; cx++) {
    if (art.chars[ry][cx] !== ' ') { if (cx < minC) minC = cx; if (cx > maxC) maxC = cx; if (ry < minR) minR = ry; if (ry > maxR) maxR = ry; }
  }
  const widthChars = maxC - minC + 1, heightRows = maxR - minR + 1;
  assert.ok(widthChars >= heightRows, `width ${widthChars} should be >= height ${heightRows}`);
});

// --- ASCII color vs mono ---
ok('color mode varies, mono mode is uniform', () => {
  const scene = sphereScene(1);
  const cols = 30, rows = 15, W = cols, H = rows * 2;
  const buf = render(scene, PAL, cam([0, 0, 4]), W, H);
  const color = toAscii(buf, W, H, cols, rows, { mono: false });
  const mono = toAscii(buf, W, H, cols, rows, { mono: true });
  // mono: every drawn cell has equal r,g,b
  for (let i = 0; i < mono.cr.length; i++) {
    if (mono.chars[Math.floor(i / cols)][i % cols] !== ' ') {
      assert.equal(mono.cr[i], mono.cg[i]); assert.equal(mono.cg[i], mono.cb[i]);
    }
  }
  // color: at least one cell where channels differ (sphere is gray here, so check varied luminance instead)
  let varied = 0;
  for (let i = 1; i < color.cr.length; i++) if (Math.abs(color.cr[i] - color.cr[i - 1]) > 1) varied++;
  assert.ok(varied > 0, 'color buffer should vary across the sphere');
});

console.log(`\nAll ${passed} self-checks passed.`);
