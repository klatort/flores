// Entry point: wires generator, geometry, rasterizer, ASCII, camera, and UI.

import { paramsFromSeed, decodeParams, encodeParams, randomSeed, paletteColors } from './generator.js';
import { buildScene } from './geometry.js';
import { render } from './raster.js';
import { toAscii } from './ascii.js';
import { createCamera, orbit, zoom, toRenderCamera } from './camera.js';
import { buildControls } from './ui.js';

const canvas = document.getElementById('view');
const ctx = canvas.getContext('2d');
const stage = document.getElementById('stage');
const seedval = document.getElementById('seedval');
const rerollBtn = document.getElementById('reroll');

let params, scene, camera, sceneRadius = 1;
let dirty = true, dragging = false, autoSpin = true;
let lastRender = 0;
const view = { cell: 11, ss: 2 }; // cell px size + supersampling factor

function init() {
  const q = new URLSearchParams(location.search).get('p');
  params = (q && decodeParams(q)) || paramsFromSeed(randomSeed());
  rebuildScene();
  rebuildControls();
  setupInput();
  updateUrl();
  window.addEventListener('resize', () => { dirty = true; });
  requestAnimationFrame(loop);
}

function rebuildControls() {
  buildControls(document.getElementById('controls'), params, view, {
    onChange(kind) {
      if (kind === 'structural') rebuildScene();
      else dirty = true; // 'recolor', 'render', 'view' only need a redraw
      if (kind !== 'view') updateUrl();
    },
  });
}

function rebuildScene() {
  scene = buildScene(params);
  const c = scene.bounds.center;
  sceneRadius = scene.bounds.radius;
  if (!camera) camera = createCamera(c, sceneRadius * 2.0);
  else camera.target = c;
  seedval.textContent = '0x' + params.seed.toString(16).toUpperCase().padStart(8, '0');
  dirty = true;
}

function setupInput() {
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; autoSpin = false;
    canvas.classList.add('dragging');
    canvas.setPointerCapture(e.pointerId);
    canvas.dataset.lx = e.clientX; canvas.dataset.ly = e.clientY;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - +canvas.dataset.lx;
    const dy = e.clientY - +canvas.dataset.ly;
    canvas.dataset.lx = e.clientX; canvas.dataset.ly = e.clientY;
    orbit(camera, -dx * 0.01, dy * 0.01);
    dirty = true;
  });
  const endDrag = () => { dragging = false; canvas.classList.remove('dragging'); };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoom(camera, 1 + Math.sign(e.deltaY) * 0.08, sceneRadius * 1.3, sceneRadius * 6);
    dirty = true;
  }, { passive: false });

  rerollBtn.addEventListener('click', () => {
    params = paramsFromSeed(randomSeed());
    rebuildScene();
    rebuildControls();
    updateUrl();
  });
}

function updateUrl() {
  const url = new URL(location.href);
  url.searchParams.set('p', encodeParams(params));
  history.replaceState(null, '', url);
}

function ensureCanvas() {
  const cssW = stage.clientWidth || 800;
  const cssH = stage.clientHeight || 600;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const fontSize = view.cell;
  ctx.font = `${fontSize}px ui-monospace, Menlo, Consolas, monospace`;
  const cw = Math.max(5, Math.ceil(ctx.measureText('M').width) || 6);
  const ch = cw * 2;
  const cols = Math.max(20, Math.min(320, Math.floor(cssW / cw)));
  const rows = Math.max(12, Math.min(110, Math.floor(cssH / ch)));
  const w = Math.round(cols * cw * dpr), h = Math.round(rows * ch * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  canvas.style.width = cols * cw + 'px';
  canvas.style.height = rows * ch + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.font = `${fontSize}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.textBaseline = 'top';
  return { cols, rows, cw, ch, fontSize, ss: view.ss, w: cols * cw, h: rows * ch };
}

function renderFrame() {
  const g = ensureCanvas();
  const W = g.cols * g.ss, H = g.rows * 2 * g.ss; // supersampled; ~2:1 tall cells
  ctx.fillStyle = '#0a0a0f';
  ctx.fillRect(0, 0, g.w, g.h);

  const pal = paletteColors(params.palette);
  const rc = toRenderCamera(camera, 0.9);
  const buf = render(scene, pal, rc, W, H);
  const art = toAscii(buf, W, H, g.cols, g.rows, { mono: params.mono });

  for (let ry = 0; ry < g.rows; ry++) {
    const line = art.chars[ry];
    for (let cx = 0; cx < g.cols; cx++) {
      const ch = line[cx];
      if (!ch || ch === ' ') continue;
      const i = ry * g.cols + cx;
      ctx.fillStyle = `rgb(${art.cr[i] | 0},${art.cg[i] | 0},${art.cb[i] | 0})`;
      ctx.fillText(ch, cx * g.cw, ry * g.ch);
    }
  }
}

function loop(t) {
  requestAnimationFrame(loop);
  if (autoSpin && !dragging) { camera.azimuth += 0.0022; dirty = true; }
  if (dirty && t - lastRender > 32) { lastRender = t; dirty = false; renderFrame(); }
}

init();
