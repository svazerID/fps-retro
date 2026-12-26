import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { playSound } from './audio.js';
import { flashDamage } from './effects.js';

const SPEED = 10;
const SPRINT_MULT = 1.5;
const JUMP_VELOCITY = 8;
const GRAVITY = 20;
const PLAYER_HEIGHT = 1.6;
const PLAYER_RADIUS = 0.5;

export function createPlayer(camera, scene, collidables) {
  const controls = new PointerLockControls(camera, document.body);

  const keys = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false
  };

  let health = 100;
  let eyeY = PLAYER_HEIGHT;
  let vy = 0;
  let canJump = true;
  let bobTimer = 0;
  let stepTimer = 0;
  let isMoving = false;
  let isSprinting = false;
  let grounded = true;

  const direction = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const strafe = new THREE.Vector3();
  const desired = new THREE.Vector3();
  const rayOrigin = new THREE.Vector3();
  const rayDir = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const recoilEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  const up = new THREE.Vector3(0, 1, 0);

  document.addEventListener('keydown', (e) => {
    if (!controls.isLocked) return;
    switch (e.code) {
      case 'KeyW': keys.forward = true; break;
      case 'KeyS': keys.backward = true; break;
      case 'KeyA': keys.left = true; break;
      case 'KeyD': keys.right = true; break;
      case 'ShiftLeft':
      case 'ShiftRight': keys.sprint = true; break;
      case 'Space':
        if (canJump) {
          vy = JUMP_VELOCITY;
          canJump = false;
          grounded = false;
        }
        break;
      case 'KeyR':
        player.wantsToReload = true;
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

  document.addEventListener('mousedown', (e) => {
    if (e.button === 0 && controls.isLocked) player.wantsToShoot = true;
  });

  document.addEventListener('mouseup', (e) => {
    if (e.button === 0) player.wantsToShoot = false;
  });

  function canStep(px, pz, dx, dz, dist) {
    rayOrigin.set(px, 1.0, pz);
    rayDir.set(dx, 0, dz);
    raycaster.set(rayOrigin, rayDir);
    raycaster.far = dist + PLAYER_RADIUS;
    return raycaster.intersectObjects(collidables).length === 0;
  }

  function update(delta) {
    if (!controls.isLocked) return;

    // movement input relative to camera yaw
    controls.getDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() < 0.0001) forward.set(0, 0, -1);
    forward.normalize();
    strafe.crossVectors(forward, up).normalize();

    const z = Number(keys.forward) - Number(keys.backward);
    const x = Number(keys.right) - Number(keys.left);
    desired.set(0, 0, 0)
      .addScaledVector(forward, z)
      .addScaledVector(strafe, x);

    const moving = desired.lengthSq() > 0;
    if (moving) desired.normalize();

    isSprinting = moving && keys.sprint && keys.forward;
    const speed = SPEED * (isSprinting ? SPRINT_MULT : 1);

    // move per axis for sliding along walls
    const stepX = desired.x * speed * delta;
    const stepZ = desired.z * speed * delta;
    const pos = camera.position;

    if (Math.abs(stepX) > 0.0001 && canStep(pos.x, pos.z, Math.sign(stepX), 0, Math.abs(stepX))) {
      pos.x += stepX;
    }
    if (Math.abs(stepZ) > 0.0001 && canStep(pos.x, pos.z, 0, Math.sign(stepZ), Math.abs(stepZ))) {
      pos.z += stepZ;
    }
    pos.x = Math.max(-48, Math.min(48, pos.x));
    pos.z = Math.max(-48, Math.min(48, pos.z));

    // gravity / jump
    vy -= GRAVITY * delta;
    eyeY += vy * delta;
    if (eyeY <= PLAYER_HEIGHT) {
      eyeY = PLAYER_HEIGHT;
      vy = 0;
      canJump = true;
      grounded = true;
    }

    isMoving = moving && grounded;

    // camera bob & footsteps
    if (isMoving) {
      bobTimer += delta * (isSprinting ? 13 : 9);
      stepTimer -= delta;
      if (stepTimer <= 0) {
        stepTimer = isSprinting ? 0.32 : 0.45;
        playSound('foot');
      }
    }
    const bobOffset = isMoving ? Math.sin(bobTimer * 2) * 0.035 : 0;
    pos.y = eyeY + bobOffset;

    // sprint FOV kick
    const targetFov = isSprinting ? 82 : 75;
    if (Math.abs(camera.fov - targetFov) > 0.01) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, delta * 8);
      camera.updateProjectionMatrix();
    }
  }

  function applyRecoil(pitch, yaw) {
    recoilEuler.setFromQuaternion(camera.quaternion);
    recoilEuler.x = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, recoilEuler.x + pitch));
    recoilEuler.y += yaw;
    recoilEuler.z = 0;
    camera.quaternion.setFromEuler(recoilEuler);
  }

  function takeDamage(amount) {
    health -= amount;
    if (health < 0) health = 0;
    flashDamage();
    playSound('hurt');
    return health <= 0;
  }

  function reset() {
    camera.position.set(0, PLAYER_HEIGHT, 0);
    camera.quaternion.identity();
    camera.rotation.set(0, 0, 0);
    camera.fov = 75;
    camera.updateProjectionMatrix();
    eyeY = PLAYER_HEIGHT;
    vy = 0;
    canJump = true;
    grounded = true;
    health = 100;
    bobTimer = 0;
    stepTimer = 0;
    isMoving = false;
    isSprinting = false;
    for (const k in keys) keys[k] = false;
    player.wantsToShoot = false;
    player.wantsToReload = false;
  }

  const player = {
    controls,
    update,
    applyRecoil,
    takeDamage,
    reset,
    lock() { controls.lock(); },
    unlock() { controls.unlock(); },
    get health() { return health; },
    get position() { return camera.position; },
    get isMoving() { return isMoving; },
    get isSprinting() { return isSprinting; },
    justShot: false,
    wantsToShoot: false,
    wantsToReload: false
  };

  return player;
}
