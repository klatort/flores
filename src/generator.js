// Seed-driven parameter generation and palette lookup. Pure, no DOM.

export const SPECIES = ['rose', 'tulip', 'daisy', 'sunflower', 'lavender'];
export const VASES = ['tall', 'round', 'bud'];
export const ARRANGEMENTS = ['cluster', 'fan', 'radial'];

export const PALETTES = {
  reds: { rose: '#d7264c', tulip: '#e23b3b', daisy: '#f7f3f0', sunflower: '#f2b705', lavender: '#b08ad9', disc: '#4a2d13', stem: '#3f7d3a', leaf: '#4f9a44', vase: '#e8dcc6' },
  pastel: { rose: '#f7a8c4', tulip: '#ffc2d1', daisy: '#ffffff', sunflower: '#ffe08a', lavender: '#cdb8ef', disc: '#b08d57', stem: '#7fbf7f', leaf: '#9fd39f', vase: '#f0e6f6' },
  gold: { rose: '#e08a2e', tulip: '#f0a53c', daisy: '#fff4d6', sunflower: '#f2c200', lavender: '#b59ad6', disc: '#3d2b12', stem: '#6a8f3a', leaf: '#8fae4a', vase: '#cbb994' },
  mixed: { rose: '#d7264c', tulip: '#ff5a5f', daisy: '#ffffff', sunflower: '#f2c200', lavender: '#a98bde', disc: '#4a2d13', stem: '#3f7d3a', leaf: '#4f9a44', vase: '#cbb994' },
};
export const PALETTE_NAMES = Object.keys(PALETTES);

// mulberry32: tiny deterministic PRNG.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomSeed() { return (Math.random() * 0xffffffff) >>> 0; }

export function parseHex(h) {
  const s = h.replace('#', '');
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
}

export function paletteColors(name) {
  const p = PALETTES[name] || PALETTES.reds;
  const out = {};
  for (const k in p) out[k] = parseHex(p[k]);
  return out;
}

export function bloomCount(params) {
  return SPECIES.reduce((a, s) => a + (params.counts[s] || 0), 0);
}

export function paramsFromSeed(seed) {
  const s = seed >>> 0;
  const rnd = mulberry32((Math.imul(s, 2654435761) ^ 0x9e3779b9) >>> 0);
  const counts = {};
  for (const sp of SPECIES) counts[sp] = Math.floor(rnd() * 4); // 0..3
  if (SPECIES.reduce((a, sp) => a + counts[sp], 0) === 0) {
    counts[SPECIES[Math.floor(rnd() * SPECIES.length)]] = 1 + Math.floor(rnd() * 2);
  }
  const palette = PALETTE_NAMES[Math.floor(rnd() * PALETTE_NAMES.length)];
  const vase = VASES[Math.floor(rnd() * VASES.length)];
  const arrangement = ARRANGEMENTS[Math.floor(rnd() * ARRANGEMENTS.length)];
  return { seed: s, counts, palette, vase, arrangement, mono: false };
}

// Scale species counts proportionally to hit a total bloom count.
export function setBloomCount(params, target) {
  target = Math.max(1, Math.min(24, Math.round(target)));
  const cur = bloomCount(params) || 1;
  const raw = SPECIES.map((s) => ({ s, v: (params.counts[s] || 0) * target / cur }));
  const counts = {};
  let sum = 0;
  for (const { s, v } of raw) { counts[s] = Math.floor(v); sum += counts[s]; }
  const order = raw.slice().sort((a, b) => (b.v - Math.floor(b.v)) - (a.v - Math.floor(a.v)));
  for (let i = 0; i < target - sum; i++) counts[order[i % order.length].s]++;
  if (SPECIES.reduce((a, s) => a + counts[s], 0) === 0) counts[SPECIES[0]] = 1;
  return { ...params, counts };
}

export function encodeParams(params) {
  return encodeURIComponent(JSON.stringify(params));
}

export function normalizeParams(p) {
  if (!p || typeof p !== 'object') return null;
  const base = paramsFromSeed(p.seed >>> 0);
  const counts = {};
  for (const s of SPECIES) {
    const v = p.counts && Number.isFinite(p.counts[s]) ? Math.max(0, Math.min(9, Math.round(p.counts[s]))) : base.counts[s];
    counts[s] = v;
  }
  return {
    seed: p.seed >>> 0,
    counts,
    palette: PALETTES[p.palette] ? p.palette : base.palette,
    vase: VASES.includes(p.vase) ? p.vase : base.vase,
    arrangement: ARRANGEMENTS.includes(p.arrangement) ? p.arrangement : base.arrangement,
    mono: !!p.mono,
  };
}

export function decodeParams(str) {
  try { return normalizeParams(JSON.parse(decodeURIComponent(str))); }
  catch (e) { return null; }
}
