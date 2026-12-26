import * as THREE from 'three';
import { playSound } from './audio.js';
import { spawnSparks } from './effects.js';

const STATE = { PATROL: 'patrol', CHASE: 'chase', ATTACK: 'attack' };
const DETECT_RADIUS = 30;
const ATTACK_RADIUS = 14;
const LOSE_RADIUS = 42;
const WALK_SPEED = 3.2;
const CHASE_SPEED = 5.4;

const PALETTES = [
  { cloth: 0x8c2f2f, vest: 0x3b3f45 },
  { cloth: 0x8a5a2b, vest: 0x2f3338 },
  { cloth: 0x5a3a7a, vest: 0x34383d },
  { cloth: 0x2f6a5a, vest: 0x3a3d42 }
];

const SPAWN_POINTS = [
  [32, 32], [-32, 32], [32, -32], [-32, -32],
  [40, 0], [-40, 0], [0, 40], [0, -40],
  [22, 36], [-24, -36], [36, -18], [-36, 16],
  [12, -40], [-12, 40]
];

const tmpVec = new THREE.Vector3();
const tmpVec2 = new THREE.Vector3();
const up = new THREE.Vector3(0, 1, 0);

function isFreeSpot(x, z, collidables, margin = 1.2) {
  if (Math.abs(x) > 46 || Math.abs(z) > 46) return false;
  for (const c of collidables) {
    const p = c.geometry?.parameters;
    if (!p) continue;
    const hw = (p.width || 0) / 2;
    const hd = (p.depth || 0) / 2;
    if (Math.abs(x - c.position.x) < hw + margin && Math.abs(z - c.position.z) < hd + margin) return false;
  }
  return true;
}

function pickSpawnPoint(avoidPos, collidables, taken) {
  const candidates = SPAWN_POINTS
    .map(([x, z]) => ({ x, z }))
    .filter(p => isFreeSpot(p.x, p.z, collidables, 1.8))
    .filter(p => !avoidPos || Math.hypot(p.x - avoidPos.x, p.z - avoidPos.z) > 16)
    .filter(p => !taken || !taken.some(t => Math.hypot(p.x - t.x, p.z - t.z) < 4));
  const pick = candidates.length
    ? candidates[Math.floor(Math.random() * candidates.length)]
    : { x: (Math.random() - 0.5) * 70, z: (Math.random() - 0.5) * 70 };
  return new THREE.Vector3(pick.x, 0, pick.z);
}

export function createEnemy(scene, position, collidables, options = {}) {
  const palette = PALETTES[options.variant ?? Math.floor(Math.random() * PALETTES.length)];
  const maxHealth = options.health ?? 100;
  const damageMul = options.damageMul ?? 1;
  const speedMul = options.speedMul ?? 1;

  const group = new THREE.Group();
  group.position.copy(position);
  group.position.y = 0;
  scene.add(group);

  const clothMat = new THREE.MeshStandardMaterial({ color: palette.cloth, roughness: 0.85, metalness: 0.05 });
  const vestMat = new THREE.MeshStandardMaterial({ color: palette.vest, roughness: 0.6, metalness: 0.25 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc9966f, roughness: 0.9 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x1c1d1f, roughness: 0.8 });
  const gunMat = new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.5, metalness: 0.6 });
  const flashMats = [clothMat, vestMat];

  function part(geom, mat, x, y, z, parent = group) {
    const m = new THREE.Mesh(geom, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // torso + vest
  part(new THREE.BoxGeometry(0.64, 0.72, 0.36), clothMat, 0, 1.08, 0);
  part(new THREE.BoxGeometry(0.68, 0.42, 0.4), vestMat, 0, 1.16, 0);
  part(new THREE.BoxGeometry(0.5, 0.12, 0.42), vestMat, 0, 0.76, 0); // belt

  // head + helmet
  const head = part(new THREE.BoxGeometry(0.32, 0.34, 0.32), skinMat, 0, 1.64, 0);
  part(new THREE.BoxGeometry(0.38, 0.14, 0.38), vestMat, 0, 1.82, 0);
  part(new THREE.BoxGeometry(0.3, 0.07, 0.04), new THREE.MeshStandardMaterial({ color: 0x101112, roughness: 0.3 }), 0, 1.67, 0.17); // visor

  // arms (pivot at shoulder)
  const armGeom = new THREE.BoxGeometry(0.17, 0.62, 0.19);
  const armL = new THREE.Group();
  armL.position.set(-0.42, 1.38, 0);
  group.add(armL);
  part(armGeom, clothMat, 0, -0.28, 0, armL);
  part(new THREE.BoxGeometry(0.16, 0.16, 0.18), skinMat, 0, -0.62, 0, armL);

  const armR = new THREE.Group();
  armR.position.set(0.42, 1.38, 0);
  group.add(armR);
  part(armGeom, clothMat, 0, -0.28, 0, armR);
  part(new THREE.BoxGeometry(0.16, 0.16, 0.18), skinMat, 0, -0.62, 0, armR);
  // rifle in right hand
  const gun = part(new THREE.BoxGeometry(0.1, 0.14, 0.72), gunMat, 0, -0.6, 0.32, armR);
  gun.rotation.x = 0.05;
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -0.58, 0.72);
  armR.add(muzzle);

  // legs (pivot at hip)
  const legGeom = new THREE.BoxGeometry(0.22, 0.72, 0.24);
  const legL = new THREE.Group();
  legL.position.set(-0.17, 0.74, 0);
  group.add(legL);
  part(legGeom, clothMat, 0, -0.34, 0, legL);
  part(new THREE.BoxGeometry(0.24, 0.16, 0.32), bootMat, 0, -0.68, 0.04, legL);

  const legR = new THREE.Group();
  legR.position.set(0.17, 0.74, 0);
  group.add(legR);
  part(legGeom, clothMat, 0, -0.34, 0, legR);
  part(new THREE.BoxGeometry(0.24, 0.16, 0.32), bootMat, 0, -0.68, 0.04, legR);

  let health = maxHealth;
  let state = STATE.PATROL;
  let waypoint = pickSpawnPoint(group.position, collidables, []);
  let lastAttack = 0;
  let isDead = false;
  let flashTimer = 0;
  let walkPhase = 0;
  let moveAmount = 0;
  let deathTime = -1;
  let alerted = false;
  let lookTarget = null;

  const raycaster = new THREE.Raycaster();

  function hasLineOfSight(from, to) {
    tmpVec.subVectors(to, from);
    const dist = tmpVec.length();
    if (dist < 0.001) return true;
    tmpVec.multiplyScalar(1 / dist);
    raycaster.set(from, tmpVec);
    raycaster.far = dist;
    return raycaster.intersectObjects(collidables).length === 0;
  }

  function moveToward(target, speed, delta) {
    tmpVec.subVectors(target, group.position);
    tmpVec.y = 0;
    const dist = tmpVec.length();
    if (dist < 0.05) return false;
    tmpVec.multiplyScalar(1 / dist);
    const step = speed * delta;

    // try straight, then angles around obstacle
    const tries = [0, 0.6, -0.6, 1.1, -1.1, Math.PI / 2, -Math.PI / 2];
    for (const ang of tries) {
      tmpVec2.copy(tmpVec).applyAxisAngle(up, ang);
      const nx = group.position.x + tmpVec2.x * (step + 0.9);
      const nz = group.position.z + tmpVec2.z * (step + 0.9);
      if (isFreeSpot(nx, nz, collidables, 0.5)) {
        group.position.x += tmpVec2.x * step;
        group.position.z += tmpVec2.z * step;
        group.position.x = Math.max(-47, Math.min(47, group.position.x));
        group.position.z = Math.max(-47, Math.min(47, group.position.z));
        group.rotation.y = Math.atan2(tmpVec2.x, tmpVec2.z);
        moveAmount = 1;
        return true;
      }
    }
    return false;
  }

  function face(target) {
    tmpVec.subVectors(target, group.position);
    group.rotation.y = Math.atan2(tmpVec.x, tmpVec.z);
  }

  function update(delta, player, playerPos) {
    if (isDead) {
      if (deathTime >= 0) {
        deathTime += delta;
        const t = Math.min(1, deathTime / 0.4);
        group.rotation.x = -Math.PI / 2 * t;
        group.position.y = -0.15 * t;
        if (deathTime > 2.5) {
          deathTime = -1;
          scene.remove(group);
        }
      }
      return;
    }

    // hit flash
    if (flashTimer > 0) {
      flashTimer -= delta;
      if (flashTimer <= 0) {
        clothMat.color.setHex(palette.cloth);
        vestMat.color.setHex(palette.vest);
        clothMat.emissive.setHex(0x000000);
      }
    }

    const myPos = tmpVec.set(group.position.x, 0, group.position.z);
    const px = playerPos.x, pz = playerPos.z;
    const distToPlayer = Math.hypot(px - myPos.x, pz - myPos.z);
    const eyeFrom = tmpVec2.set(group.position.x, 1.55, group.position.z);
    const playerEye = new THREE.Vector3(px, 1.4, pz);
    const canSee = distToPlayer < DETECT_RADIUS && hasLineOfSight(eyeFrom, playerEye);

    if (state === STATE.PATROL) {
      if (canSee || alerted) state = STATE.CHASE;
    } else if (state === STATE.CHASE) {
      if (distToPlayer < ATTACK_RADIUS && canSee) state = STATE.ATTACK;
      else if (distToPlayer > LOSE_RADIUS && !alerted) {
        state = STATE.PATROL;
        waypoint = pickSpawnPoint(group.position, collidables, []);
      }
    } else if (state === STATE.ATTACK) {
      if (distToPlayer > ATTACK_RADIUS || !canSee) state = STATE.CHASE;
    }
    if (alerted) lookTarget = playerPos;

    moveAmount = 0;
    let moving = false;

    if (state === STATE.PATROL) {
      if (moveToward(waypoint, WALK_SPEED * speedMul, delta)) moving = true;
      if (Math.hypot(waypoint.x - group.position.x, waypoint.z - group.position.z) < 1.5) {
        waypoint = pickSpawnPoint(group.position, collidables, []);
      }
    } else if (state === STATE.CHASE) {
      moving = moveToward(lookTarget || playerPos, CHASE_SPEED * speedMul, delta);
      if (!moving) face(lookTarget || playerPos);
    } else if (state === STATE.ATTACK) {
      face(playerPos);
      const now = performance.now() / 1000;
      if (now - lastAttack > 1.15) {
        lastAttack = now;
        // burst shot feedback
        muzzle.getWorldPosition(tmpVec);
        spawnSparks(tmpVec);
        playSound('enemyShoot');
        if (Math.random() < 0.72) {
          player.takeDamage(8 * damageMul);
        }
      }
    }

    // walk animation
    if (moving) {
      walkPhase += delta * (state === STATE.CHASE ? 11 : 7);
      const swing = Math.sin(walkPhase);
      legL.rotation.x = swing * 0.65;
      legR.rotation.x = -swing * 0.65;
      armL.rotation.x = -swing * 0.5;
      armR.rotation.x = swing * 0.25 - 0.15;
    } else {
      const ease = Math.min(1, delta * 10);
      legL.rotation.x += -legL.rotation.x * ease;
      legR.rotation.x += -legR.rotation.x * ease;
      armL.rotation.x += -armL.rotation.x * ease;
      armR.rotation.x += (-0.35 - armR.rotation.x) * ease;
    }
    // slight body bob
    group.children[0].position.y = 1.08 + (moving ? Math.abs(Math.sin(walkPhase)) * 0.035 : 0);
  }

  function takeDamage(amount, hitPoint, headshot = false) {
    if (isDead) return false;
    health -= headshot ? amount * 2 : amount;
    alerted = true;
    flashTimer = 0.1;
    clothMat.color.setHex(0xffffff);
    vestMat.color.setHex(0xffffff);
    clothMat.emissive.setHex(0x553333);
    if (hitPoint) spawnSparks(hitPoint);

    if (health <= 0) {
      isDead = true;
      deathTime = 0;
      playSound('kill');
      // lean back from the shot direction
      group.rotation.x = 0;
      return true;
    }
    playSound('enemyHurt');
    return false;
  }

  function dispose() {
    scene.remove(group);
    group.traverse(o => {
      if (o.isMesh) {
        o.geometry.dispose();
        if (Array.isArray(o.material)) o.material.forEach(m => m.dispose());
        else o.material.dispose();
      }
    });
  }

  const api = {
    group,
    update,
    takeDamage,
    dispose,
    alert() { alerted = true; },
    get isDead() { return isDead; },
    get position() { return group.position; },
    get health() { return health; },
    get maxHealth() { return maxHealth; }
  };

  group.traverse(o => {
    o.userData.enemy = api;
  });
  head.userData.part = 'head';

  return api;
}

export function spawnEnemies(scene, count, collidables, options = {}) {
  const enemies = [];
  const taken = [];
  const avoid = options.avoid || null;
  for (let i = 0; i < count; i++) {
    const pos = pickSpawnPoint(avoid, collidables, taken);
    taken.push(pos);
    const enemy = createEnemy(scene, pos, collidables, {
      ...options,
      variant: (options.variantBase ?? Math.floor(Math.random() * 4) + i) % 4
    });
    enemies.push(enemy);
  }
  return enemies;
}

export function spawnOne(scene, collidables, options = {}) {
  const avoid = options.avoid || null;
  const pos = options.position || pickSpawnPoint(avoid, collidables, []);
  return createEnemy(scene, pos, collidables, options);
}

export function updateEnemies(enemies, delta, player, collidables, playerPos) {
  for (const enemy of enemies) {
    if (enemy) enemy.update(delta, player, playerPos);
  }
}

export function checkEnemyHit(enemies, camera, damage, spread = 0, collidables = null) {
  const origin = new THREE.Vector3();
  camera.getWorldPosition(origin);
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  if (spread > 0) {
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const upv = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    const rx = (Math.random() - 0.5) * 2 * spread;
    const ry = (Math.random() - 0.5) * 2 * spread;
    dir.addScaledVector(right, rx).addScaledVector(upv, ry).normalize();
  }

  const raycaster = new THREE.Raycaster(origin, dir, 0, 120);
  let maxDist = 120;
  if (collidables) {
    const wallHits = raycaster.intersectObjects(collidables, false);
    if (wallHits.length > 0) maxDist = wallHits[0].distance;
    raycaster.far = maxDist;
  }

  const groups = enemies.filter(e => e && !e.isDead).map(e => e.group);
  const hits = raycaster.intersectObjects(groups, true);
  if (hits.length === 0) return { hit: false, point: origin.clone().addScaledVector(dir, Math.min(maxDist, 60)) };

  const hit = hits[0];
  const enemy = hit.object.userData.enemy;
  if (!enemy) return { hit: false, point: hit.point };
  const headshot = hit.object.userData.part === 'head';
  const killed = enemy.takeDamage(damage, hit.point, headshot);
  return { hit: true, enemy, killed, headshot, point: hit.point };
}

export function removeEnemy(scene, enemy) {
  if (enemy) enemy.dispose();
}
