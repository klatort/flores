# Spec Delta

## Purpose

Render a procedurally generated 3D flower bouquet as living truecolor ASCII art in the
browser, with a freely orbitable camera and a control panel for shaping the bouquet.

## ADDED Requirements

### Requirement: Seed-Deterministic Bouquet Generation

For a given seed, the system SHALL produce the same bouquet on every load: identical
species composition, bloom counts, arrangement, palette, and vase.

#### Scenario: Same seed reproduces the bouquet
- **WHEN** the page is loaded with seed S, then reloaded with the same seed S
- **THEN** the rendered bouquet is identical in species, counts, arrangement, palette, and vase

#### Scenario: Different seed yields a different bouquet
- **WHEN** the seed changes to a different value
- **THEN** the bouquet's composition or arrangement differs from the original

### Requirement: Procedural Flower Geometry

The system SHALL generate all blooms, stems, leaves, and vases procedurally from
parameters, and SHALL NOT require imported 3D model files to render a bouquet.

#### Scenario: Renders with no external assets
- **WHEN** the page runs with all external asset requests blocked
- **THEN** a complete bouquet still renders

### Requirement: Supported Species

The system SHALL support at least four visually distinguishable flower species: rose,
tulip, daisy, and sunflower.

#### Scenario: Species are distinguishable
- **WHEN** a bouquet contains at least one bloom of each supported species
- **THEN** each species' bloom is visually distinguishable from the others

### Requirement: ASCII Rendering with Aspect Correction

The system SHALL render the 3D scene into a character grid where luminance maps to a
character ramp and each character carries truecolor, and SHALL correct for tall
(~2:1) character cells so geometry is not vertically squished.

#### Scenario: Round bloom is not squashed
- **WHEN** a circular bloom is viewed head-on
- **THEN** its rendered width is at least its rendered height, i.e. it is not vertically compressed

#### Scenario: Dark and lit areas are distinguishable
- **WHEN** a surface faces the light versus away from it
- **THEN** the two are rendered with visibly different character density

### Requirement: Free-Orbit Camera

The system SHALL let the user rotate the view freely around the bouquet by dragging and
zoom with the scroll wheel, keeping the bouquet framed.

#### Scenario: Dragging orbits to the back
- **WHEN** the user drags horizontally across the canvas
- **THEN** the bouquet rotates about the vertical axis and can show its reverse side

#### Scenario: Wheel zooms
- **WHEN** the user scrolls the wheel
- **THEN** the view zooms in or out while keeping the bouquet roughly centered

### Requirement: Control Panel

The system SHALL provide controls for per-species bloom counts, palette, vase shape, a
color/mono toggle, and a re-roll action, and SHALL update the rendered bouquet when
a control changes.

#### Scenario: Increasing a species count adds blooms
- **WHEN** the user increases the rose count
- **THEN** the bouquet re-renders with more rose blooms

#### Scenario: Changing the vase
- **WHEN** the user selects a different vase shape
- **THEN** the vase changes while the bloom configuration stays as set

#### Scenario: Mono toggle removes color
- **WHEN** the user enables mono mode
- **THEN** the bouquet renders without color (character density only)

### Requirement: Palette Recolor Without Geometry Rebuild

The system SHALL apply palette changes by recoloring existing geometry without
regenerating the bouquet, so arrangement and bloom positions are unchanged.

#### Scenario: Palette change preserves arrangement
- **WHEN** the user changes the palette
- **THEN** bloom positions and sizes stay identical and only colors change

### Requirement: Shareable Seed via URL

The system SHALL reflect the current seed and control settings in the URL so that
opening that URL reproduces the same bouquet and settings.

#### Scenario: Shared URL reproduces the bouquet
- **WHEN** a user copies the current URL and opens it in a new session
- **THEN** the same bouquet renders with the same settings

### Requirement: Re-roll

The system SHALL choose a new seed and render a new bouquet when the user activates re-roll.

#### Scenario: Re-roll changes the bouquet
- **WHEN** the user activates re-roll
- **THEN** a new seed is selected and a different bouquet is rendered
