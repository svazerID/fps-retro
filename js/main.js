import * as THREE from 'three';
import { createLevel } from './level.js';
import { createPlayer } from './player.js';
import { createWeapon } from './weapons.js';
import { initHUD, updateHUD } from './hud.js';
import { spawnEnemies, updateEnemies, checkEnemyHit, getEnemies, respawnAllEnemies } from './enemy.js';

// Game state
const game = {
  scene: null,
  camera: null,
  renderer: null,
  clock: null,
  player: null,
  weapon: null,
  level: null,
  enemies: [],
  kills: 0,
  isPlaying: false
};

window.game = game;

function init() {
  // Scene
  game.scene = new THREE.Scene();
  game.scene.background = new THREE.Color(0x1a1a2e);
  game.scene.fog = new THREE.Fog(0x1a1a2e, 10, 80);

  // Camera
  game.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  game.camera.position.set(0, 1.6, 0);

  // Renderer
  game.renderer = new THREE.WebGLRenderer({ antialias: true });
  game.renderer.setSize(window.innerWidth, window.innerHeight);
  game.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  game.renderer.shadowMap.enabled = true;
  game.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(game.renderer.domElement);

  // Clock
  game.clock = new THREE.Clock();

  // Lighting
  const ambient = new THREE.AmbientLight(0x404040, 0.5);
  game.scene.add(ambient);

  const directional = new THREE.DirectionalLight(0xffffff, 1);
  directional.position.set(20, 40, 20);
  directional.castShadow = true;
  directional.shadow.mapSize.width = 2048;
  directional.shadow.mapSize.height = 2048;
  directional.shadow.camera.near = 0.5;
  directional.shadow.camera.far = 100;
  directional.shadow.camera.left = -50;
  directional.shadow.camera.right = 50;
  directional.shadow.camera.top = 50;
  directional.shadow.camera.bottom = -50;
  game.scene.add(directional);

  // Level
  game.level = createLevel(game.scene);

  // Player
  game.player = createPlayer(game.camera, game.scene, game.level.collidables);

  // Weapon
  game.weapon = createWeapon();

  // Enemies
  game.enemies = spawnEnemies(game.scene, 5, game.level.collidables);

  // HUD
  initHUD();

  // Resize handler
  window.addEventListener('resize', onResize);

  // Start game loop
  animate();
}

function onResize() {
  game.camera.aspect = window.innerWidth / window.innerHeight;
  game.camera.updateProjectionMatrix();
  game.renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(game.clock.getDelta(), 0.1);

  if (game.player.controls.isLocked) {
    game.isPlaying = true;

    // Update player
    game.player.update(delta, game.weapon);

    // Update weapon
    game.weapon.update(delta);

    // Update enemies
    updateEnemies(game.enemies, delta, game.player, game.level.collidables);

    // Check for player shooting enemies
    if (game.player.justShot) {
      const hit = checkEnemyHit(game.enemies, game.camera, game.weapon.damage);
      if (hit) {
        if (hit.killed) {
          game.kills++;
        }
      }
      game.player.justShot = false;
    }

    // Check player death
    if (game.player.health <= 0) {
      respawnPlayer();
    }

    // Update HUD
    updateHUD(game.player, game.weapon, game.kills);
  }

  game.renderer.render(game.scene, game.camera);
}

function respawnPlayer() {
  game.player.respawn();
  game.weapon.refill();
  respawnAllEnemies(game.enemies, game.scene, game.level.collidables);
}

// Export for player to call
window.respawnPlayer = respawnPlayer;

init();
