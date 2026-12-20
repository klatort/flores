// Downsample a render buffer into a character grid: luminance -> glyph ramp,
// per-cell truecolor (or mono). Handles ~2:1 tall cell aspect by sampling a
// rectangle taller than it is wide per character. Pure, no DOM.

export const DEFAULT_RAMP = '.:-=+*#%@';

export function toAscii(buf, W, H, cols, rows, opts = {}) {
  const mono = !!opts.mono;
  const ramp = opts.ramp || DEFAULT_RAMP;
  const chars = [];
  const cr = new Float32Array(cols * rows);
  const cg = new Float32Array(cols * rows);
  const cb = new Float32Array(cols * rows);

  for (let ry = 0; ry < rows; ry++) {
    const y0 = Math.floor((ry * H) / rows);
    const y1 = Math.floor(((ry + 1) * H) / rows);
    let line = '';
    for (let cx = 0; cx < cols; cx++) {
      const x0 = Math.floor((cx * W) / cols);
      const x1 = Math.floor(((cx + 1) * W) / cols);
      let sr = 0, sg = 0, sb = 0, count = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = y * W + x;
          if (buf.depth[i] > -Infinity) { sr += buf.r[i]; sg += buf.g[i]; sb += buf.b[i]; count++; }
        }
      }
      const idx = ry * cols + cx;
      if (count === 0) { line += ' '; cr[idx] = 8; cg[idx] = 8; cb[idx] = 8; continue; }
      const R = sr / count, G = sg / count, B = sb / count;
      const lum = Math.max(0, Math.min(1, (0.299 * R + 0.587 * G + 0.114 * B) / 255));
      let li = Math.round(lum * (ramp.length - 1));
      if (li < 0) li = 0; if (li >= ramp.length) li = ramp.length - 1;
      line += ramp[li];
      if (mono) { const m = 190 + Math.round(lum * 65); cr[idx] = m; cg[idx] = m; cb[idx] = m; }
      else { cr[idx] = R; cg[idx] = G; cb[idx] = B; }
    }
    chars.push(line);
  }
  return { chars, cr, cg, cb, cols, rows };
}
