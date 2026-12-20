# flores — ASCII Bouquet

Procedurally generated 3D flower bouquets rendered as living truecolor ASCII in the browser.

- Parametric 3D flowers (rose, tulip, daisy, sunflower, lavender) built from math — no 3D assets.
- A small custom software rasterizer (z-buffer + Lambert shading) renders into a character grid.
- Free-orbit camera (drag to rotate, wheel to zoom).
- Seed-driven generator with a control panel (species counts, bloom count, palette, vase, resolution).
- Self-contained: no build step, no runtime dependencies.

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Self-checks

```bash
node test/selftest.mjs
```
