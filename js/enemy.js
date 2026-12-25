import * as THREE from 'three';

const ENEMY_SPEED_PATROL = 3;
const ENEMY_SPEED_CHASE = 6;
const DETECT_RADIUS = 25;
const ATTACK_RADIUS = 12;
const LOSE_RADIUS = 35;
const ATTACK_DAMAGE = 10;
const ATTACK_COOLDOWN = 1;

const STATE = {
  PATROL: 'patrol',
  CHASE: 'chase',
  ATTACK: 'attack'
};

export function createEnemy(scene, position, collidables) {
  // Enemy body
  const bodyGeom = new THREE.BoxGeometry(1, 2, 1);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xcc2222 });
  const mesh = new THREE.Mesh(bodyGeom, bodyMat);
  mesh.position.copy(position);
  mesh.position.y = 1;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);

  // Enemy head
  const headGeom = new THREE.BoxGeometry(0.6, 0.6, 0.6);
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffccaa });
  const head = new THREE.Mesh(headGeom, headMat);
  head.position.y = 1.3;
  mesh.add(head);

  let health = 100;
  let state = STATE.PATROL;
  let waypoint = getRandomWaypoint();
  let lastAttack = 0;
  let isDead = false;

  // Flash timer for hit feedback
  let flashTimer = 0;
  const originalColor = 0xcc2222;

  function getRandomWaypoint() {
    return new THREE.Vector3(
      (Math.random() - 0.5) * 80,
      0,
      (Math.random() - 0.5) * 80
    );
  }

  function update(delta, player, collidables) {
    if (isDead) return;

    const playerPos = player.position.clone();
    playerPos.y = 0;
    const myPos = mesh.position.clone();
    myPos.y = 0;
    const distToPlayer = myPos.distanceTo(playerPos);

    // State transitions
    if (state === STATE.PATROL) {
      if (distToPlayer < DETECT_RADIUS && hasLineOfSight(mesh.position, player.position, collidables)) {
        state = STATE.CHASE;
      }
    } else if (state === STATE.CHASE) {
      if (distToPlayer < ATTACK_RADIUS) {
        state = STATE.ATTACK;
      } else if (distToPlayer > LOSE_RADIUS) {
        state = STATE.PATROL;
        waypoint = getRandomWaypoint();
      }
    } else if (state === STATE.ATTACK) {
      if (distToPlayer > ATTACK_RADIUS) {
        state = STATE.CHASE;
      }
    }

    // State behavior
    if (state === STATE.PATROL) {
      moveToward(waypoint, ENEMY_SPEED_PATROL, delta, collidables);
      const waypointDist = myPos.distanceTo(new THREE.Vector3(waypoint.x, 0, waypoint.z));
      if (waypointDist < 2) {
        waypoint = getRandomWaypoint();
      }
    } else if (state === STATE.CHASE) {
      moveToward(playerPos, ENEMY_SPEED_CHASE, delta, collidables);
    } else if (state === STATE.ATTACK) {
      // Face player
      mesh.lookAt(playerPos.x, mesh.position.y, playerPos.z);

      // Attack
      const now = performance.now() / 1000;
      if (now - lastAttack > ATTACK_COOLDOWN) {
        player.takeDamage(ATTACK_DAMAGE);
        lastAttack = now;
      }
    }

    // Flash timer
    if (flashTimer > 0) {
      flashTimer -= delta;
      if (flashTimer <= 0) {
        bodyMat.color.setHex(originalColor);
      }
    }
  }

  function moveToward(target, speed, delta, collidables) {
    const direction = new THREE.Vector3();
    direction.subVectors(target, mesh.position);
    direction.y = 0;
    direction.normalize();

    mesh.lookAt(target.x, mesh.position.y, target.z);

    // Simple collision avoidance
    const raycaster = new THREE.Raycaster(mesh.position.clone(), direction, 0, 1.5);
    const hits = raycaster.intersectObjects(collidables);

    if (hits.length === 0) {
      mesh.position.addScaledVector(direction, speed * delta);
    } else {
      // Try to go around
      const leftDir = direction.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 4);
      const rightDir = direction.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 4);

      raycaster.ray.direction.copy(leftDir);
      const leftHits = raycaster.intersectObjects(collidables);

      raycaster.ray.direction.copy(rightDir);
      const rightHits = raycaster.intersectObjects(collidables);

      if (leftHits.length === 0) {
        mesh.position.addScaledVector(leftDir, speed * delta * 0.7);
      } else if (rightHits.length === 0) {
        mesh.position.addScaledVector(rightDir, speed * delta * 0.7);
      }
    }

    // Keep in bounds
    mesh.position.x = Math.max(-48, Math.min(48, mesh.position.x));
    mesh.position.z = Math.max(-48, Math.min(48, mesh.position.z));
  }

  function hasLineOfSight(from, to, collidables) {
    const direction = new THREE.Vector3().subVectors(to, from).normalize();
    const distance = from.distanceTo(to);
    const raycaster = new THREE.Raycaster(from.clone(), direction, 0, distance);
    const hits = raycaster.intersectObjects(collidables);
    return hits.length === 0;
  }

  function takeDamage(amount) {
    if (isDead) return false;

    health -= amount;

    // Flash white
    bodyMat.color.setHex(0xffffff);
    flashTimer = 0.1;

    if (health <= 0) {
      isDead = true;
      scene.remove(mesh);
      return true;
    }
    return false;
  }

  function respawn(newPosition) {
    health = 100;
    isDead = false;
    state = STATE.PATROL;
    waypoint = getRandomWaypoint();
    mesh.position.copy(newPosition);
    mesh.position.y = 1;
    bodyMat.color.setHex(originalColor);
    if (!mesh.parent) {
      scene.add(mesh);
    }
  }

  return {
    mesh,
    update,
    takeDamage,
    respawn,
    get isDead() { return isDead; },
    get position() { return mesh.position; }
  };
}

export function spawnEnemies(scene, count, collidables) {
  const enemies = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const radius = 20 + Math.random() * 15;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const enemy = createEnemy(scene, new THREE.Vector3(x, 0, z), collidables);
    enemies.push(enemy);
  }
  return enemies;
}

export function updateEnemies(enemies, delta, player, collidables) {
  enemies.forEach(enemy => {
    enemy.update(delta, player, collidables);
  });
}

export function checkEnemyHit(enemies, camera, damage) {
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);

  const meshes = enemies.filter(e => !e.isDead).map(e => e.mesh);
  const intersects = raycaster.intersectObjects(meshes, true);

  if (intersects.length > 0) {
    const hitMesh = intersects[0].object;
    // Find which enemy was hit
    for (const enemy of enemies) {
      if (enemy.mesh === hitMesh || enemy.mesh === hitMesh.parent) {
        const killed = enemy.takeDamage(damage);
        return { enemy, killed };
      }
    }
  }
  return null;
}

export function getEnemies() {
  return window.game?.enemies || [];
}

export function respawnAllEnemies(enemies, scene, collidables) {
  enemies.forEach((enemy, i) => {
    const angle = (i / enemies.length) * Math.PI * 2;
    const radius = 20 + Math.random() * 15;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    enemy.respawn(new THREE.Vector3(x, 0, z));
  });
}
