# Tasks

## 1. Scaffold static page

- [x] 1.1 Create `index.html` plus ES modules (`main.js`, `generator.js`, `geometry.js`, `raster.js`, `ascii.js`, `camera.js`, `ui.js`), and verify the page loads serving statically with no console errors
- [x] 1.2 Set up a Canvas 2D context sized to a fixed character grid with a monospace font stack, and verify a test glyph grid renders visibly

## 2. Deterministic parameter core

- [x] 2.1 Implement a seeded PRNG (mulberry32) and a parameter builder producing species counts, bloom count, arrangement, palette indices, and vase choice; verify a self-check asserts same seed -> identical params and different seed -> different params
- [x] 2.2 Encode/decode the parameter object and seed to/from the URL query string; verify a round-trip self-check (`decode(encode(p))` deep-equals `p`)

## 3. Procedural geometry

- [x] 3.1 Build a parametric curved petal surface into triangles and place petals by phyllotaxis; verify a single bloom yields >0 triangles within an expected radius
- [x] 3.2 Add species presets (rose, tulip, daisy, sunflower) varying petal count, shape, curl, and color; verify each preset builds distinguishably different triangle counts/bounds (self-check)
- [x] 3.3 Generate tapered stems from the vase mouth to each bloom and add leaves; verify each stem endpoint lands within tolerance of its bloom position
- [x] 3.4 Generate the vase as a revolved profile with at least 2-3 shapes; verify each profile produces a mesh of the expected vertex count
- [x] 3.5 Assemble the bouquet scene (blooms + stems + leaves + vase) with per-part material colors into one triangle soup; verify the soup is non-empty and total triangle count stays under the cap

## 4. Rasterizer

- [x] 4.1 Implement transform/project with a z-buffer triangle raster and Lambert shading into a small RGBA + depth buffer; verify a known triangle covers the expected cells and a nearer triangle wins the z-test (self-check)
- [x] 4.2 Apply per-part material color with a directional light plus ambient; verify lit vs unlit faces produce different luminance (self-check)

## 5. ASCII conversion

- [x] 5.1 Downsample the render buffer to the character grid with ~2:1 vertical sampling and map luminance to a character ramp; verify a rendered sphere is not vertically squished (rendered width >= height)
- [x] 5.2 Compute per-character truecolor from each cell sample; verify color mode yields varied colors while mono mode yields a single hue (self-check)

## 6. Camera and input

- [x] 6.1 Implement a spherical orbit camera (azimuth/elevation, radius from scene bounds) with pointer-drag rotation and wheel zoom; verify dragging ~180 degrees shows the reverse side and elevation clamps without flipping
- [x] 6.2 Render on drag and during idle; verify frames update within the interactive budget without long stalls while orbiting

## 7. Control panel and URL

- [x] 7.1 Build panel controls (per-species counts, bloom count, palette, vase shape, color/mono, re-roll) bound to the parameter object; verify each control changes the output per the spec scenarios
- [x] 7.2 Route palette changes through a recolor-only path that does not rebuild geometry; verify arrangement is identical before and after a palette change
- [x] 7.3 Sync seed and settings to the URL on change and load them on start; verify a copied URL reproduces the same bouquet and settings

## 8. Integration verification

- [x] 8.1 Run through every spec scenario (determinism, aspect, orbit, species, controls, mono, share, re-roll) and verify each passes
- [x] 8.2 Confirm the page requires no external asset requests or runtime dependencies; verify it renders a full bouquet with asset requests blocked

## Workflow follow-up

- Archive the change after implementation and review are complete.
- Verify the archived result and that main specs reflect the new capability.
