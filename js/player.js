import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

export function createPlayer(camera, scene, collidables) {
  const controls = new PointerLockControls(camera, document.body);

  const blocker = document.getElementById('blocker');
  const instructions = document.getElementById('instructions');

  // Click to lock
  instructions.addEventListener('click', () => {
    controls.lock();
  });

  controls.addEventListener('lock', () => {
    blocker.classList.add('hidden');
  });

  controls.addEventListener('unlock', () => {
    blocker.classList.remove('hidden');
  });

  // Movement state
  const keys = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    jump: false
  };

  const velocity = new THREE.Vector3();
  const direction = new THREE.Vector3();

  const SPEED = 10;
  const SPRINT_MULT = 1.5;
  const JUMP_VELOCITY = 8;
  const GRAVITY = 20;
  const PLAYER_HEIGHT = 1.6;
  const PLAYER_RADIUS = 0.5;

  let canJump = true;
  let health = 100;
  let justShot = false;

  // Key handlers
  document.addEventListener('keydown', (e) => {
    switch (e.code) {
      case 'KeyW': keys.forward = true; break;
      case 'KeyS': keys.backward = true; break;
      case 'KeyA': keys.left = true; break;
      case 'KeyD': keys.right = true; break;
      case 'ShiftLeft':
      case 'ShiftRight': keys.sprint = true; break;
      case 'Space':
        if (canJump) {
          velocity.y = JUMP_VELOCITY;
          canJump = false;
        }
        break;
    }
  });

  document.addEventListener('keyup', (e) => {
    switch (e.code) {
      case 'KeyW': keys.forward = false; break;
      case 'KeyS': keys.backward = false; break;
      case 'KeyA': keys.left = false; break;
      case 'KeyD': keys.right = false; break;
      case 'ShiftLeft':
      case 'ShiftRight': keys.sprint = false; break;
    }
  });

  // Shooting
  document.addEventListener('mousedown', (e) => {
    if (e.button === 0 && controls.isLocked) {
      // Handled in update with weapon
      player.wantsToShoot = true;
    }
  });

  document.addEventListener('mouseup', (e) => {
    if (e.button === 0) {
      player.wantsToShoot = false;
    }
  });

  // Reload
  document.addEventListener('keydown', (e) => {
    if (e.code === 'KeyR' && controls.isLocked) {
      player.wantsToReload = true;
    }
  });

  // Raycaster for collision
  const raycaster = new THREE.Raycaster();

  function checkCollision(position, moveDirection, collidables) {
    raycaster.ray.origin.copy(position);
    raycaster.ray.origin.y = PLAYER_HEIGHT / 2;
    raycaster.ray.direction.copy(moveDirection).normalize();
    raycaster.far = PLAYER_RADIUS + 0.1;

    const intersects = raycaster.intersectObjects(collidables);
    return intersects.length > 0;
  }

  function update(delta, weapon) {
    if (!controls.isLocked) return;

    // Shooting
    if (player.wantsToShoot && weapon.canShoot()) {
      weapon.shoot();
      justShot = true;
      player.justShot = true;
    }

    // Reload
    if (player.wantsToReload) {
      weapon.reload();
      player.wantsToReload = false;
    }

    // Movement direction
    direction.z = Number(keys.forward) - Number(keys.backward);
    direction.x = Number(keys.right) - Number(keys.left);
    direction.normalize();

    const speed = SPEED * (keys.sprint ? SPRINT_MULT : 1);

    // Apply horizontal movement
    if (keys.forward || keys.backward) {
      const moveDir = new THREE.Vector3();
      controls.getDirection(moveDir);
      moveDir.y = 0;
      moveDir.normalize();

      const moveAmount = direction.z * speed * delta;
      const newPos = camera.position.clone().addScaledVector(moveDir, moveAmount);

      if (!checkCollision(camera.position, moveDir.multiplyScalar(direction.z), collidables)) {
        camera.position.addScaledVector(moveDir.normalize().multiplyScalar(direction.z), Math.abs(moveAmount));
      }
    }

    if (keys.left || keys.right) {
      const strafeDir = new THREE.Vector3();
      controls.getDirection(strafeDir);
      strafeDir.y = 0;
      strafeDir.normalize();
      strafeDir.cross(new THREE.Vector3(0, 1, 0));

      const moveAmount = direction.x * speed * delta;

      if (!checkCollision(camera.position, strafeDir.clone().multiplyScalar(direction.x), collidables)) {
        camera.position.addScaledVector(strafeDir.multiplyScalar(direction.x), Math.abs(moveAmount));
      }
    }

    // Gravity
    velocity.y -= GRAVITY * delta;
    camera.position.y += velocity.y * delta;

    // Ground check
    if (camera.position.y < PLAYER_HEIGHT) {
      velocity.y = 0;
      camera.position.y = PLAYER_HEIGHT;
      canJump = true;
    }

    // Keep in bounds
    camera.position.x = Math.max(-48, Math.min(48, camera.position.x));
    camera.position.z = Math.max(-48, Math.min(48, camera.position.z));
  }

  function takeDamage(amount) {
    health -= amount;
    if (health < 0) health = 0;

    // Flash effect
    const flash = document.getElementById('damage-flash');
    flash.classList.add('active');
    setTimeout(() => flash.classList.remove('active'), 100);

    return health <= 0;
  }

  function respawn() {
    camera.position.set(0, PLAYER_HEIGHT, 0);
    velocity.set(0, 0, 0);
    health = 100;
    canJump = true;
  }

  const player = {
    controls,
    velocity,
    update,
    takeDamage,
    respawn,
    get health() { return health; },
    get position() { return camera.position; },
    justShot: false,
    wantsToShoot: false,
    wantsToReload: false
  };

  return player;
}
