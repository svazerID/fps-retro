import * as THREE from 'three';

export function createLevel(scene) {
  const collidables = [];

  // Floor
  const floorGeom = new THREE.PlaneGeometry(100, 100);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x2d4a3e,
    roughness: 0.9,
    metalness: 0.1
  });
  const floor = new THREE.Mesh(floorGeom, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Grid overlay on floor
  const gridHelper = new THREE.GridHelper(100, 50, 0x1a3028, 0x1a3028);
  gridHelper.position.y = 0.01;
  scene.add(gridHelper);

  // Walls
  const wallHeight = 10;
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x3d3d5c,
    roughness: 0.8,
    metalness: 0.2
  });

  // North wall
  const northWall = createWall(100, wallHeight, 1, 0, wallHeight / 2, -50, wallMat);
  scene.add(northWall);
  collidables.push(northWall);

  // South wall
  const southWall = createWall(100, wallHeight, 1, 0, wallHeight / 2, 50, wallMat);
  scene.add(southWall);
  collidables.push(southWall);

  // East wall
  const eastWall = createWall(1, wallHeight, 100, 50, wallHeight / 2, 0, wallMat);
  scene.add(eastWall);
  collidables.push(eastWall);

  // West wall
  const westWall = createWall(1, wallHeight, 100, -50, wallHeight / 2, 0, wallMat);
  scene.add(westWall);
  collidables.push(westWall);

  // Obstacles
  const obstacleMat = new THREE.MeshStandardMaterial({
    color: 0x5c4033,
    roughness: 0.7,
    metalness: 0.3
  });

  const obstaclePositions = [
    { x: -20, z: -20, w: 5, h: 4, d: 5 },
    { x: 20, z: -15, w: 8, h: 3, d: 3 },
    { x: -15, z: 25, w: 4, h: 5, d: 4 },
    { x: 25, z: 20, w: 6, h: 4, d: 6 },
    { x: 0, z: -30, w: 3, h: 6, d: 3 },
    { x: -30, z: 0, w: 4, h: 4, d: 8 },
    { x: 35, z: -5, w: 5, h: 3, d: 5 },
    { x: -10, z: 10, w: 3, h: 2, d: 3 }
  ];

  obstaclePositions.forEach(obs => {
    const obstacle = createWall(obs.w, obs.h, obs.d, obs.x, obs.h / 2, obs.z, obstacleMat);
    scene.add(obstacle);
    collidables.push(obstacle);
  });

  return {
    floor,
    collidables
  };
}

function createWall(width, height, depth, x, y, z, material) {
  const geom = new THREE.BoxGeometry(width, height, depth);
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
