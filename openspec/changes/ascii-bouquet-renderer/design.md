# Design

## Context

See `proposal.md` for motivation. The project currently contains only OpenSpec and Node
tooling; there is no application code, so this design starts from a blank slate. The
target is a modern desktop browser. The full pipeline runs client-side with no server.

Two constraints shape the approach:

- ASCII output is inherently low resolution (roughly 100x50 characters, ~7,000 cells), so
  the expensive-looking part (3D rendering) is cheap here.
- No external 3D assets are allowed (see proposal), so geometry must be procedural.

## Goals / Non-Goals

**Goals:**
- A pipeline where `scene = build(params)` is a deterministic pure function of parameters.
- Interactive orbit (dragging) within a normal animation-frame budget.
- Free per-part color and readable shading at character resolution.
- Zero runtime dependencies and no build step.

**Non-Goals:**
- Photorealism, shadows, transparency, or global illumination.
- Imported mesh files, animation, or export to image.
- Mobile/touch interaction and cross-device layout polish.
- Scaling to high-resolution or high-polygon scenes.

## Decisions

### Procedural parametric meshes (not SDF, not imported assets)

Blooms, stems, leaves, and vases are generated as triangle meshes from parameters. A bloom
is built by placing petals with phyllotaxis (angle step ~137.5 degrees), each petal a
curved parametric surface; stems and leaves are swept/tapered shapes; the vase is a
revolved profile.

- Alternatives considered: implicit SDF raymarching (softer look, but thin petals cause
  banding and "invisible petal" artifacts, and per-part coloring needs to be recovered from
  the hit); imported GLTF/OBJ models (rejected: ASCII discards the detail an asset buys, so
  it costs an asset pipeline for near-zero visual gain).

### Custom software rasterizer (not Three.js, not WebGL raymarch)

A small rasterizer with a z-buffer and Lambert shading renders triangles into a small
offscreen buffer. At character resolution the cell count is tiny, so rasterizing even tens
of thousands of triangles per frame is inexpensive. This keeps zero dependencies and makes
per-part material color trivial.

- Alternatives considered: Three.js readback (fast to results but a large dependency);
  WebGL fragment raymarch (no dependency but GLSL complexity and thin-geometry issues).

### Two-phase build and render

`build(params)` produces the triangle soup and per-part material colors once per seed or
structural change; `render(camera)` rasterizes per frame (e.g. while orbiting). Keeping
these separate avoids regenerating geometry on every pointer move.

### Small render buffer, then ASCII-ify

Render into a buffer whose height is about twice the character-row count (to match ~2:1 tall
cells), then reduce each character cell to one glyph chosen from a luminance ramp
(e.g. `" .:-=+*#%@"`) and one truecolor value sampled from that cell. This single step both
handles aspect correction and produces the character grid.

### Draw with Canvas 2D `fillText` grid

Convert the character/color grid to glyphs by drawing one monospace character per cell onto
a Canvas 2D context. This is far lighter than emitting thousands of `<span>` elements and
gives full control over per-character color.

### Seed-driven parameters with a palette that recolors only

A seed feeds a small deterministic PRNG (e.g. mulberry32) that fills a parameter object:
species counts, bloom count, arrangement, palette indices, and vase choice. The parameter
object is the single source of truth for both the panel and re-roll, so the two cannot
diverge. Palette is stored as material color indices applied at render time, so changing it
recolors without rebuilding geometry (satisfying the recolor-without-rebuild requirement).

### Single static page, no build step

Ship `index.html` plus a few ES modules (generation, rasterizer, ascii, camera/input, ui).
Served as static files. No bundler, no framework, no runtime dependencies.

## Risks / Trade-offs

- [Thin petals may rasterize poorly or alias] -> give petals slight thickness/curvature and
  allow 2x2 supersampling per cell if needed.
- [Per-frame rasterization at high cell counts could stutter] -> cap the character grid size
  and keep triangle counts per bouquet bounded.
- [Character aspect varies by font/terminal] -> the 2:1 sampling is a fixed assumption;
  expose cell sampling ratio as a tunable constant.
- [Color reduces legibility of the ramp] -> keep the luminance ramp as the primary shape
  signal; color is additive, and a mono toggle exists for pure-ASCII viewing.
- [Procedural parameter space can produce ugly bouquets] -> constrain arrangement and
  palette ranges to curated bounds; tasteful ranges beat unbounded randomness.
- [Font availability differs across systems] -> request a common monospace family stack;
  do not depend on a specific downloaded font.

## Open Questions

- Exact default character ramp and per-species palette sets (cosmetic, tunable during build).
- Exact bloom-count range and canvas cell dimensions (tune for the frame budget).
