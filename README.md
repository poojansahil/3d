# Physics Playground Lab

Beginner friendly WebGL virtual world built with Three.js + Rapier physics + Vite (vanilla JavaScript modules).

## Run locally

```bash
npm install
npm run dev
npm run build
npm run preview
```

## Optional Music Assets

To enable per-station classical tracks, place files in:

- `public/assets/audio/music/ramp-beethoven.mp3`
- `public/assets/audio/music/collision-mozart.mp3`
- `public/assets/audio/music/pendulum-bach.mp3`

Reference attribution template:

- `public/assets/audio/ATTRIBUTION.md`

## Controls

- `W A S D`: Move
- `Mouse`: Look around (click canvas to lock cursor; right-mouse drag also works)
- `1`: Teleport to Station 1 (Ramp Lab)
- `2`: Teleport to Station 2 (Collision Arena)
- `3`: Teleport to Station 3 (Pendulum Corner)
- `E`: Interact with highlighted in-world controls
- `Left click` on a highlighted object in the 3D canvas: interact
- `G`: Grab / drop highlighted physics objects (with snap-to-marker support)
- `Render: realistic/basic` (top-right): switch rendering mode
- Station music switches automatically when you activate Station 1/2/3

## Station behavior

- Station 1 (`Ramp Lab`)
  - Click `Open Ramp Controls` console in-world (or press `1`) to show panel near the station
  - Adjustable angle, friction, mass
  - Release and Reset through both panel and in-world controls (button + lever)
  - Angle knob in-world for quick angle stepping
  - Live timer, current speed, and max speed
  - Finish line sensor stops and freezes the block

- Station 2 (`Collision Arena`)
  - Click `Open Collision Controls` console in-world (or press `2`) to show panel near the station
  - Two carts in a head-on lane
  - Adjustable mass and initial velocity for each cart
  - Elastic / inelastic collision mode (panel + in-world mode knob)
  - Launch and Reset from panel or in-world controls (button + lever)
  - Momentum and kinetic energy shown before and after collision

- Station 3 (`Pendulum Corner`)
  - Click `Open Pendulum Controls` console in-world (or press `3`) to show panel near the station
  - Revolute-joint pendulum (physics-driven)
  - Adjustable length, damping, and start angle
  - Start and Reset from panel or in-world controls (button + lever)
  - In-world angle knob for quick start-angle stepping
  - Live angle and measured period

## Structure

- `src/core`: renderer, input, fixed timestep loop, interaction system
- `src/physics`: Rapier init + mesh sync
- `src/world`: lab room geometry, lighting, environment map
- `src/player`: camera/player movement and collision
- `src/stations`: station mechanics (`rampLab`, `collisionArena`, `pendulumCorner`)
- `src/ui`: HUD + station control panels

## Changelog

### Added
- Full Station 2 collision experiment with collision type, momentum/energy readouts, and world buttons.
- Full Station 3 pendulum experiment using a Rapier revolute joint with live angle/period metrics.
- In-world interaction flow for all stations via crosshair + `E` prompt/highlight.
- Brighter lab theme with updated room styling, signage, and panel design.
- Grab-and-snap interaction (`G`) for dynamic experiment objects.
- Audio system with station-specific music tracks and procedural SFX.
- Decal-style station markers and shadow/material polish.

### Updated
- Collision event handling is now centralized in `main.js` so multiple stations can consume collision events safely.
- Ramp Lab now exposes in-world Release/Reset buttons without changing existing Station 1 measurement logic.
