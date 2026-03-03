# Physics Playground Lab - Project Overview

## Concept

Physics Playground Lab is a beginner-friendly 3D virtual lab where users walk around a room and run interactive physics experiments.  
The world is procedural (no external 3D art models) and uses real-time physics for experiment behavior.

## Current Tech Stack

- **Bundler / Dev server:** Vite
- **Language:** Vanilla JavaScript (ES modules)
- **Rendering:** Three.js
- **Physics:** `@dimforge/rapier3d-compat`
- **UI:** HTML/CSS overlays + world-anchored control panels

## What Has Been Built

### Core Systems

- Fixed timestep physics loop (60 Hz) with accumulator
- Mesh sync from Rapier rigid bodies each frame
- Player movement and camera look with collisions
- Teleport controls (`1`, `2`, `3`) to each station
- Interaction system (crosshair + `E` or left-click interact)
- Runtime compatibility fallback for weaker shader/GPU paths

### World

- Single lab room with floor, walls, lighting, signage, and station zones
- Realistic-leaning material/lighting setup with fallback mode
- In-world station selector consoles to open station controls

### Station 1: Ramp Lab (functional)

- Adjustable ramp angle, friction, and block mass
- Release/Reset actions from panel and in-world buttons
- Live metrics: timer, current speed, max speed
- Finish line sensor logic with stop/freeze behavior

### Station 2: Collision Arena (functional)

- Two carts with configurable mass and initial velocities
- Elastic/inelastic collision mode
- Launch/Reset from panel and in-world buttons
- Momentum and kinetic energy before/after collision

### Station 3: Pendulum Corner (functional)

- Physics pendulum using Rapier revolute joint
- Adjustable length, damping, and start angle
- Start/Reset from panel and in-world buttons
- Live angle and measured period

## Main Source Locations

- App bootstrap and loop: `src/main.js`
- Renderer and compatibility settings: `src/core/renderer.js`
- Physics world setup: `src/physics/physicsWorld.js`
- Room/world: `src/world/labRoom.js`
- Stations:
  - `src/stations/rampLab.js`
  - `src/stations/collisionArena.js`
  - `src/stations/pendulumCorner.js`
- UI:
  - `src/ui/hud.js`
  - `src/ui/rampPanel.js`
  - `src/ui/collisionPanel.js`
  - `src/ui/pendulumPanel.js`
