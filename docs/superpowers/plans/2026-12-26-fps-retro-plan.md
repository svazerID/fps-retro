# FPS Retro Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a browser-based retro FPS with AI enemies using Three.js

**Architecture:** Single HTML entry loads Three.js from CDN. JS modules handle player, enemies, weapons, level, HUD. Game loop in main.js coordinates all systems.

**Tech Stack:** Three.js r150+, vanilla JS modules, CSS for HUD

**Spec:** `docs/superpowers/specs/2026-12-26-fps-retro-design.md`

## Global Constraints

- Three.js loaded from CDN (unpkg or jsdelivr)
- No build tools, no npm
- ES modules with type="module"
- 60 FPS target
- All coordinates in Three.js units (1 unit ≈ 1 meter)

## Review Focus

1. Player clipping through walls — collision detection must prevent
2. Enemy stuck in geometry — pathfinding should avoid obstacles
3. Shooting through walls — raycaster should hit walls first
4. Mouse not locked on click — pointer lock must handle browser security
5. HUD not updating — DOM refs must be cached and updated each frame

---

### Task 1: Project Scaffold + Three.js Scene

**Files:**
- Create: `index.html`
- Create: `style.css`
- Create: `js/main.js`

**Interfaces:**
- Produces: `window.game` object with `scene`, `camera`, `renderer`, `clock`
- Produces: `startGame()` function

- [ ] **Step 1: Create index.html with Three.js CDN**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FPS Retro</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div id="blocker">
    <div id="instructions">
      <h1>FPS RETRO</h1>
      <p>Click to play</p>
      <p>WASD = Move, SHIFT = Sprint, SPACE = Jump</p>
      <p>Mouse = Look, Click = Shoot, R = Reload</p>
    </div>
  </div>
  <div id="hud">
    <div id="crosshair">+</div>
    <div id="health">HP: 100</div>
    <div id="ammo">30 / 90</div>
    <div id="kills">Kills: 0</div>
  </div>
  <script type="importmap">
  {
    "imports": {
      "three": "https://unpkg.com/three@0.160.0/build/three.module.js",
      "three/addons/": "https://unpkg.com/three@0.160.0/examples/jsm/"
    }
  }
  </script>
  <script type="module" src="js/main.js"></script>
</body>
</html>
```

- [ ] **Step 2: Create style.css for HUD**

```css
* { margin: 0; padding: 0; box-sizing: border-box; }
body { overflow: hidden; background: #000; }
canvas { display: block; }

#blocker {
  position: fixed; inset: 0;
  background: rgba(0,0,0,0.9);
  display: flex; align-items: center; justify-content: center;
}
#instructions { text-align: center; color: #fff; font-family: monospace; }
#instructions h1 { font-size: 48px; color: #f00; margin-bottom: 20px; }
#instructions p { font-size: 18px; margin: 10px 0; }

#hud {
  position: fixed; inset: 0;
  pointer-events: none; font-family: monospace; color: #0f0;
}
#crosshair {
  position: absolute; top: 50%; left: 50%;
  transform: translate(-50%, -50%);
  font-size: 24px; color: #fff;
}
#health { position: absolute; bottom: 20px; left: 20px; font-size: 24px; }
#ammo { position: absolute; bottom: 20px; right: 20px; font-size: 24px; }
#kills { position: absolute; top: 20px; left: 20px; font-size: 20px; }

.hidden { display: none !important; }
```

- [ ] **Step 3: Create js/main.js with scene setup**

Initialize Three.js scene, camera, renderer, clock. Export game object.
Add resize handler. Create animate loop that calls requestAnimationFrame.

- [ ] **Step 4: Verify scene renders**

Open index.html in browser. Should see black screen with instructions overlay.
Console should show no errors.

- [ ] **Step 5: Commit**

```bash
cd fps-retro && git init && git add -A
git commit -m "feat: project scaffold with Three.js scene"
```

---

### Task 2: Level Geometry

**Files:**
- Create: `js/level.js`
- Modify: `js/main.js`

**Interfaces:**
- Consumes: `game.scene` from Task 1
- Produces: `createLevel(scene)` returns `{ floor, walls, obstacles }`
- Produces: `level.collidables` array for collision detection

- [ ] **Step 1: Create js/level.js with arena**

```javascript
// createLevel(scene) signature
// Returns { floor, walls, obstacles, collidables }
// Arena: 100x100, walls 10 high, 6 box obstacles
```

Floor: PlaneGeometry 100x100, rotated -90deg X, green-ish grid material.
Walls: 4 BoxGeometry for each side, gray material.
Obstacles: 6 BoxGeometry scattered, different sizes (5-10 units).

- [ ] **Step 2: Add collidables array**

Export array of wall/obstacle meshes for collision checking.

- [ ] **Step 3: Import level.js in main.js, call createLevel**

- [ ] **Step 4: Verify level renders**

Open browser. Should see green floor, gray walls, obstacles visible.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: arena level with floor, walls, obstacles"
```

---

### Task 3: Player Movement + Camera

**Files:**
- Create: `js/player.js`
- Modify: `js/main.js`

**Interfaces:**
- Consumes: `game.camera`, `game.scene` from Task 1
- Consumes: `level.collidables` from Task 2
- Produces: `createPlayer(camera, scene)` returns player object
- Produces: `player.update(delta)` for game loop
- Produces: `player.position`, `player.health`, `player.velocity`

- [ ] **Step 1: Create js/player.js with PointerLockControls**

Import PointerLockControls from three/addons.
Setup click to lock, ESC to unlock.
Toggle blocker visibility on lock/unlock.

- [ ] **Step 2: Add WASD movement**

Track key states via keydown/keyup.
In update(): calculate move direction from keys.
Apply velocity with speed 10, sprint 1.5x with Shift.

- [ ] **Step 3: Add jump**

Space key sets vertical velocity.
Apply gravity each frame.
Ground check at y=1.6 (eye height).

- [ ] **Step 4: Add wall collision**

Before moving, raycast in move direction.
If hit collidable within step distance, stop that axis.

- [ ] **Step 5: Wire player into main.js game loop**

Call player.update(delta) in animate().

- [ ] **Step 6: Verify movement works**

Click to lock, WASD moves, Shift sprints, Space jumps, can't walk through walls.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "feat: player movement with collision"
```

---

### Task 4: Weapons + Shooting

**Files:**
- Create: `js/weapons.js`
- Modify: `js/player.js`
- Modify: `js/main.js`

**Interfaces:**
- Consumes: `game.camera`, `game.scene`
- Produces: `createWeapon()` returns weapon object
- Produces: `weapon.shoot(camera, scene)` performs raycast, returns hit info
- Produces: `weapon.reload()`, `weapon.update(delta)`
- Produces: `weapon.ammo`, `weapon.reserve`, `weapon.canShoot`

- [ ] **Step 1: Create js/weapons.js with weapon stats**

```javascript
// Assault rifle: mag 30, reserve 90, fireRate 0.1s, damage 25
// canShoot checks ammo > 0 and cooldown elapsed
```

- [ ] **Step 2: Add shoot() with raycasting**

Raycast from camera center forward.
Return { hit: bool, point: Vector3, object: Mesh, distance: number }

- [ ] **Step 3: Add muzzle flash effect**

PointLight at camera position, brief flash on shoot.

- [ ] **Step 4: Add reload logic**

R key triggers reload. 2 second reload time.
Transfer from reserve to mag.

- [ ] **Step 5: Wire shooting to mouse click**

In player.js, mousedown while locked calls weapon.shoot().

- [ ] **Step 6: Verify shooting**

Click shoots, see muzzle flash, R reloads, ammo decrements.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "feat: weapon system with shooting and reload"
```

---

### Task 5: HUD Updates

**Files:**
- Create: `js/hud.js`
- Modify: `js/main.js`

**Interfaces:**
- Consumes: `player.health`, `weapon.ammo`, `weapon.reserve`
- Produces: `initHUD()` caches DOM refs
- Produces: `updateHUD(player, weapon, kills)` updates DOM

- [ ] **Step 1: Create js/hud.js**

Cache #health, #ammo, #kills elements.
updateHUD() sets textContent.

- [ ] **Step 2: Add damage flash effect**

When player takes damage, flash screen red briefly via CSS class.

- [ ] **Step 3: Wire HUD to game loop**

Call updateHUD() each frame in main.js.

- [ ] **Step 4: Verify HUD updates**

Health, ammo, kills display correctly and update.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: HUD with health, ammo, kills display"
```

---

### Task 6: Enemy AI

**Files:**
- Create: `js/enemy.js`
- Modify: `js/main.js`

**Interfaces:**
- Consumes: `game.scene`, `player.position`, `level.collidables`
- Produces: `createEnemy(scene, position)` returns enemy object
- Produces: `enemy.update(delta, playerPos)` AI behavior
- Produces: `enemy.takeDamage(amount)` returns isDead
- Produces: `enemy.mesh` for raycaster detection
- Produces: `spawnEnemies(scene, count)` returns enemy array

- [ ] **Step 1: Create js/enemy.js with enemy mesh**

Enemy: BoxGeometry 1x2x1, red material.
Position at spawn point, y=1 (center at waist height).

- [ ] **Step 2: Add AI states: PATROL, CHASE, ATTACK**

PATROL: move to random waypoint, pick new when reached.
CHASE: move toward player position.
ATTACK: stop, face player, deal damage.

- [ ] **Step 3: Add detection logic**

If distance to player < 20 units AND has line of sight → switch to CHASE.
If distance < 15 units → switch to ATTACK.
If distance > 25 units → back to PATROL.

- [ ] **Step 4: Add takeDamage and death**

Reduce health, if <= 0 remove from scene, return true.

- [ ] **Step 5: Add spawnEnemies function**

Create 5 enemies at random positions within arena, away from center.

- [ ] **Step 6: Wire enemies to game loop**

Update all enemies each frame. Check weapon hits against enemy meshes.

- [ ] **Step 7: Verify AI works**

Enemies patrol, chase when player near, attack when close.
Shooting enemies kills them, kills counter increments.

- [ ] **Step 8: Commit**

```bash
git add -A && git commit -m "feat: enemy AI with patrol, chase, attack"
```

---

### Task 7: Player Damage + Respawn

**Files:**
- Modify: `js/player.js`
- Modify: `js/enemy.js`
- Modify: `js/main.js`

**Interfaces:**
- Produces: `player.takeDamage(amount)`
- Produces: `player.respawn()`
- Produces: `respawnEnemies()` in main.js

- [ ] **Step 1: Add player.takeDamage()**

Reduce health, trigger HUD damage flash.
If health <= 0, call respawn().

- [ ] **Step 2: Add player.respawn()**

Reset health to 100, position to center, refill ammo.

- [ ] **Step 3: Wire enemy attack to player damage**

In enemy ATTACK state, deal 10 damage per second to player.

- [ ] **Step 4: Add enemy respawn on player death**

When player dies, respawn all enemies too.

- [ ] **Step 5: Verify damage and respawn**

Getting hit by enemies reduces health.
Dying respawns player and enemies.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: player damage and respawn system"
```

---

### Task 8: Polish + Final Integration

**Files:**
- Modify: all JS files
- Modify: `style.css`

**Interfaces:**
- Final integration, no new interfaces

- [ ] **Step 1: Add ambient lighting**

AmbientLight + DirectionalLight for better visibility.

- [ ] **Step 2: Add enemy hit feedback**

Flash enemy red when hit.

- [ ] **Step 3: Add simple textures**

Grid texture for floor, solid colors for walls.

- [ ] **Step 4: Performance check**

Verify 60 FPS, no memory leaks in animation loop.

- [ ] **Step 5: Final test**

Full playthrough: move, shoot, kill enemies, die, respawn.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: polish lighting, effects, final integration"
```

---

## Summary

8 tasks, ~40 steps. Each task produces testable, working code.
Order matters: scaffold → level → player → weapons → HUD → enemies → damage → polish.
