# FPS Retro - Design Spec

## Intent

Game FPS browser dengan estetika retro (Doom/Quake style), single-player melawan musuh AI. Gameplay solid, berjalan lancar di browser modern.

## Goals

- First-person camera dengan mouse look
- WASD movement + sprint + jump
- Shooting dengan raycasting
- Musuh AI: patrol → detect → chase → attack
- Health system + respawn
- HUD: health, ammo, crosshair

## Non-goals

- Multiplayer
- Grafik realistis/PBR
- Multiple levels/campaign
- Mobile/touch support

## Anti-goals

- Frame drop / lag
- Kontrol tidak responsif
- Load time lama

## Constraints

- Browser modern (Chrome, Firefox, Edge)
- Three.js r150+
- Vanilla JS (no build tools)
- 60 FPS target
- Single HTML file entry point

## Tech Stack

- Three.js untuk 3D rendering
- PointerLockControls untuk mouse look
- Raycaster untuk shooting detection
- Vanilla JS modules

## Architecture

```
fps-retro/
├── index.html          # Entry, loads Three.js CDN
├── style.css           # HUD styling
├── js/
│   ├── main.js         # Game loop, init, state
│   ├── player.js       # Camera, movement, shooting
│   ├── enemy.js        # AI behavior, spawning
│   ├── weapons.js      # Weapon stats, bullet logic
│   ├── level.js        # Arena geometry, walls, floor
│   └── hud.js          # DOM-based HUD updates
└── assets/             # Procedural/simple textures
```

## Gameplay Loop

1. Player spawns di tengah arena
2. 5 musuh spawn di posisi random
3. Player bergerak dan menembak
4. Musuh patrol, detect player dalam radius, chase, attack
5. Player mati → respawn, musuh respawn
6. Skor: kills counter

## Player Specs

- Health: 100
- Move speed: 10 units/sec
- Sprint: 1.5x speed
- Jump height: 5 units
- Mouse sensitivity: adjustable
- Weapon: assault rifle (30 mag, 90 reserve)
- Fire rate: 10 rounds/sec
- Damage per hit: 25

## Enemy Specs

- Health: 100
- Move speed: 5 units/sec (patrol), 8 units/sec (chase)
- Detection radius: 20 units
- Attack range: 15 units
- Attack damage: 10 per hit
- Attack rate: 1 per sec
- Patrol: random waypoints dalam arena

## Arena Specs

- Size: 100x100 units
- Walls: 10 units high
- Floor: flat, textured grid
- Obstacles: 5-8 box/pillar untuk cover
- Lighting: ambient + directional
