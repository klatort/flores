// Software rasterizer: project, z-buffer, flat Lambert shading into a small
// color + inverse-depth buffer. Pure, no DOM.

export function render(scene, palette, camera, W, H) {
  const { positions, tris } = scene;
  const eye = camera.eye, target = camera.target, fov = camera.fov || 0.9;
  const f = 1 / Math.tan(fov / 2);
  const aspect = W / H;

  // camera basis (looks toward -z)
  const zax = norm([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
  const xax = norm(cross([0, 1, 0], zax));
  const yax = cross(zax, xax);

  const n = positions.length;
  const px = new Float32Array(n), py = new Float32Array(n), pinv = new Float32Array(n);
  const vis = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const p = positions[i];
    const dx = p[0] - eye[0], dy = p[1] - eye[1], dz = p[2] - eye[2];
    const vx = dx * xax[0] + dy * xax[1] + dz * xax[2];
    const vy = dx * yax[0] + dy * yax[1] + dz * yax[2];
    const vz = dx * zax[0] + dy * zax[1] + dz * zax[2];
    const w = -vz;
    if (w <= 1e-4) { vis[i] = 0; continue; }
    vis[i] = 1;
    const sxn = (vx * f / aspect) / w;
    const syn = (vy * f) / w;
    px[i] = (sxn * 0.5 + 0.5) * W;
    py[i] = (1 - (syn * 0.5 + 0.5)) * H;
    pinv[i] = 1 / w;
  }

  const r = new Float32Array(W * H);
  const g = new Float32Array(W * H);
  const b = new Float32Array(W * H);
  const depth = new Float32Array(W * H).fill(-Infinity);

  for (let t = 0; t < tris.length; t++) {
    const tri = tris[t];
    const ia = tri.a, ib = tri.b, ic = tri.c;
    if (!vis[ia] || !vis[ib] || !vis[ic]) continue;
    const ax = px[ia], ay = py[ia], bx = px[ib], by = py[ib], cx = px[ic], cy = py[ic];
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (Math.abs(area) < 1e-7) continue;
    const inv = 1 / area;

    let minx = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
    let maxx = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx)));
    let miny = Math.max(0, Math.floor(Math.min(ay, by, cy)));
    let maxy = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy)));
    if (minx > maxx || miny > maxy) continue;

    const col = palette[tri.mat] || [200, 200, 200];
    const lum = tri.lum;
    const R = Math.min(255, col[0] * lum), G = Math.min(255, col[1] * lum), B = Math.min(255, col[2] * lum);
    const iaA = pinv[ia], ibA = pinv[ib], icA = pinv[ic];

    for (let y = miny; y <= maxy; y++) {
      const sy = y + 0.5;
      for (let x = minx; x <= maxx; x++) {
        const sx = x + 0.5;
        const w0 = ((bx - ax) * (sy - ay) - (by - ay) * (sx - ax)) * inv; // weight of c
        const w1 = ((cx - bx) * (sy - by) - (cy - by) * (sx - bx)) * inv; // weight of a
        const w2 = 1 - w0 - w1; // weight of b
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const iw = w1 * iaA + w2 * ibA + w0 * icA;
        const idx = y * W + x;
        if (iw > depth[idx]) {
          depth[idx] = iw; r[idx] = R; g[idx] = G; b[idx] = B;
        }
      }
    }
  }
  return { r, g, b, depth, W, H };
}

function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
