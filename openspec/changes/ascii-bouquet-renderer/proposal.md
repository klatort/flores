# Proposal

## Why

There is no way to see a flower bouquet as living 3D ASCII art. Rendering procedural 3D
flowers down to a character grid makes the flowers feel both algorithmic and hand-made:
each bouquet is reproducible from a seed, yet endlessly re-rollable. It is a small,
self-contained toy that turns a technical rendering pipeline into something pretty to
watch and play with.

## What Changes

- A single self-contained web page (no build step, no external dependencies) that renders
  a 3D flower bouquet as truecolor ASCII.
- Procedural geometry: parametric meshes for blooms, stems, leaves, and a revolved vase.
  No imported 3D assets.
- A small custom software rasterizer (z-buffer + Lambert shading) that renders into a
  low-resolution buffer sized so one character cell covers roughly a 2:1 sample area
  (correcting for tall character cells).
- ASCII conversion: luminance mapped to a character ramp, with per-character truecolor.
- A free-orbit camera (drag to rotate, wheel to zoom).
- A seed-driven generator: a seed deterministically produces species mix, bloom counts,
  arrangement, palette, and vase choice.
- A compact control panel: per-species counts, bloom count, palette, vase shape,
  color/mono toggle, and a re-roll button. Palette changes recolor only (no geometry rebuild).
- Seed is reflected in the URL so a bouquet is shareable and reproducible.

Out of scope: imported 3D model files, animation (growth/wind), mobile/touch polish,
performance tuning beyond interactive-frame budget, and exporting images (a "save .txt"
of the ASCII is a stretch goal, not required).

## Capabilities

### New Capabilities

- `ascii-bouquet-renderer`: The end-to-end behavior of generating a procedural 3D bouquet,
  rendering it to a truecolor ASCII grid, orbiting the camera, and driving the scene through
  the control panel and seed.

### Modified Capabilities

<!-- None: this is a new capability; no existing specs are changed. -->

## Impact

- New code: a static `index.html` plus ES modules for scene generation, rasterization,
  ASCII conversion, camera/input, and UI controls (exact file layout decided in design).
- No new runtime dependencies; targets the browser's built-in Canvas 2D and standard JS.
- Project scaffolding only currently includes OpenSpec + Node tooling; no application code
  exists yet, so nothing existing is modified or broken.
