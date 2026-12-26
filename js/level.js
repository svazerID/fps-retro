import * as THREE from 'three';

function makeTexture(draw, size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// small deterministic noise so textures are stable between reloads
function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawFloor(ctx, size) {
  const rnd = mulberry32(1337);
  ctx.fillStyle = '#24332c';
  ctx.fillRect(0, 0, size, size);
  const tiles = 4;
  const ts = size / tiles;
  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      const shade = 30 + Math.floor(rnd() * 16);
      ctx.fillStyle = `rgb(${shade}, ${shade + 22}, ${shade + 12})`;
      ctx.fillRect(x * ts + 2, y * ts + 2, ts - 4, ts - 4);
      // pixel speckles
      for (let i = 0; i < 18; i++) {
        const px = x * ts + Math.floor(rnd() * ts);
        const py = y * ts + Math.floor(rnd() * ts);
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,0.22)' : 'rgba(160,200,170,0.08)';
        ctx.fillRect(px, py, 4, 4);
      }
    }
  }
  ctx.strokeStyle = 'rgba(10,16,12,0.85)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= tiles; i++) {
    ctx.beginPath(); ctx.moveTo(i * ts, 0); ctx.lineTo(i * ts, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * ts); ctx.lineTo(size, i * ts); ctx.stroke();
  }
}

function drawWall(ctx, size) {
  const rnd = mulberry32(4242);
  ctx.fillStyle = '#333a4d';
  ctx.fillRect(0, 0, size, size);
  const rows = 4;
  const cols = 2;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const off = (r % 2) * (cw / 2);
      const x = (c * cw + off) % size;
      const shade = 52 + Math.floor(rnd() * 14);
      ctx.fillStyle = `rgb(${shade - 6}, ${shade}, ${shade + 15})`;
      ctx.fillRect(x + 3, r * rh + 3, cw - 6, rh - 6);
      ctx.strokeStyle = 'rgba(12,14,22,0.75)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 2, r * rh + 2, cw - 4, rh - 4);
      // rivets
      ctx.fillStyle = 'rgba(170,180,200,0.25)';
      ctx.fillRect(x + 10, r * rh + 10, 4, 4);
      ctx.fillRect(x + cw - 14, r * rh + 10, 4, 4);
      ctx.fillRect(x + 10, (r + 1) * rh - 14, 4, 4);
      ctx.fillRect(x + cw - 14, (r + 1) * rh - 14, 4, 4);
    }
  }
  // grime streaks
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(Math.floor(rnd() * size), Math.floor(rnd() * size * 0.6), 3, 20 + rnd() * 50);
  }
}

function drawCrate(ctx, size) {
  const rnd = mulberry32(9001);
  ctx.fillStyle = '#6d4a2c';
  ctx.fillRect(0, 0, size, size);
  const planks = 4;
  const ph = size / planks;
  for (let i = 0; i < planks; i++) {
    const shade = 96 + Math.floor(rnd() * 22);
    ctx.fillStyle = `rgb(${shade + 18}, ${shade - 12}, ${shade - 48})`;
    ctx.fillRect(0, i * ph + 2, size, ph - 4);
    for (let k = 0; k < 10; k++) {
      ctx.fillStyle = 'rgba(40,24,10,0.25)';
      ctx.fillRect(Math.floor(rnd() * size), i * ph + 4 + Math.floor(rnd() * (ph - 8)), 14 + rnd() * 30, 2);
    }
  }
  ctx.strokeStyle = '#3a2818';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, size - 12, size - 12);
  ctx.beginPath(); ctx.moveTo(6, 6); ctx.lineTo(size - 6, size - 6); ctx.stroke();
  ctx.fillStyle = '#b0b4ba';
  [[16, 16], [size - 16, 16], [16, size - 16], [size - 16, size - 16]].forEach(([x, y]) => {
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  });
}

export function createLevel(scene) {
  const collidables = [];

  const floorTex = makeTexture(drawFloor, 256);
  floorTex.repeat.set(25, 25);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.95,
    metalness: 0.05
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const wallTex = makeTexture(drawWall, 256);
  wallTex.repeat.set(12, 2);
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.85,
    metalness: 0.15
  });

  const wallHeight = 10;
  const walls = [
    [100, wallHeight, 1, 0, -50],
    [100, wallHeight, 1, 0, 50],
    [1, wallHeight, 100, 50, 0],
    [1, wallHeight, 100, -50, 0]
  ];
  for (const [w, h, d, x, z] of walls) {
    const wall = createBox(w, h, d, x, h / 2, z, wallMat);
    scene.add(wall);
    collidables.push(wall);
  }

  const crateTex = makeTexture(drawCrate, 128);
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

  for (const obs of obstaclePositions) {
    const tex = crateTex.clone();
    tex.needsUpdate = true;
    tex.repeat.set(Math.max(1, Math.round(obs.w / 2.5)), Math.max(1, Math.round(obs.h / 2.5)));
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, metalness: 0.1 });
    const obstacle = createBox(obs.w, obs.h, obs.d, obs.x, obs.h / 2, obs.z, mat);
    scene.add(obstacle);
    collidables.push(obstacle);
  }

  return { floor, collidables };
}

function createBox(width, height, depth, x, y, z, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
