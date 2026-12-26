import * as THREE from 'three';

const MAX_PARTICLES = 320;

let scene = null;
let positions = null;
let colors = null;
let geometry = null;
let points = null;
let flashSprite = null;
let flashLight = null;
let flashTime = 0;
let hitmarkerEl = null;
let hitmarkerTimer = null;
let damageEl = null;
let damageTimer = null;

const active = [];

function makeFlashTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,230,120,0.95)');
  g.addColorStop(0.55, 'rgba(255,150,40,0.55)');
  g.addColorStop(1, 'rgba(255,100,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = 'rgba(255,240,180,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(32, 2); ctx.lineTo(32, 62);
  ctx.moveTo(2, 32); ctx.lineTo(62, 32);
  ctx.moveTo(12, 12); ctx.lineTo(52, 52);
  ctx.moveTo(52, 12); ctx.lineTo(12, 52);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function initEffects(sceneRef, cameraRef) {
  scene = sceneRef;

  positions = new Float32Array(MAX_PARTICLES * 3);
  colors = new Float32Array(MAX_PARTICLES * 3);
  geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setDrawRange(0, 0);

  const mat = new THREE.PointsMaterial({
    size: 0.16,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    sizeAttenuation: true
  });
  points = new THREE.Points(geometry, mat);
  points.frustumCulled = false;
  scene.add(points);

  flashSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeFlashTexture(),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 1
  }));
  flashSprite.visible = false;
  scene.add(flashSprite);

  flashLight = new THREE.PointLight(0xffaa33, 0, 14);
  scene.add(flashLight);

  hitmarkerEl = document.getElementById('hitmarker');
  damageEl = document.getElementById('damage-flash');
}

export function spawnBurst(position, colorHex, count = 12, speed = 4) {
  const color = new THREE.Color(colorHex);
  for (let i = 0; i < count; i++) {
    if (active.length >= MAX_PARTICLES) active.shift();
    const dir = new THREE.Vector3(
      Math.random() - 0.5,
      Math.random() * 0.8 + 0.1,
      Math.random() - 0.5
    ).normalize();
    active.push({
      pos: position.clone(),
      vel: dir.multiplyScalar(speed * (0.4 + Math.random() * 0.8)),
      life: 0.3 + Math.random() * 0.35,
      maxLife: 0.65,
      r: color.r,
      g: color.g,
      b: color.b
    });
  }
}

export function spawnSparks(point) {
  spawnBurst(point, 0xffcc66, 8, 3.5);
}

export function muzzleFlash(worldPos) {
  if (!flashSprite) return;
  flashSprite.position.copy(worldPos);
  const s = 0.45 + Math.random() * 0.3;
  flashSprite.scale.set(s, s, s);
  flashSprite.material.rotation = Math.random() * Math.PI;
  flashSprite.visible = true;
  flashSprite.material.opacity = 1;
  flashLight.position.copy(worldPos);
  flashLight.intensity = 5;
  flashTime = 0.055;
}

export function hitmarker(killed) {
  if (!hitmarkerEl) return;
  hitmarkerEl.classList.add('active');
  hitmarkerEl.classList.toggle('kill', !!killed);
  if (hitmarkerTimer) clearTimeout(hitmarkerTimer);
  hitmarkerTimer = setTimeout(() => {
    hitmarkerEl.classList.remove('active');
    hitmarkerEl.classList.remove('kill');
  }, 140);
}

export function flashDamage() {
  if (!damageEl) return;
  damageEl.classList.add('active');
  if (damageTimer) clearTimeout(damageTimer);
  damageTimer = setTimeout(() => damageEl.classList.remove('active'), 130);
}

export function updateEffects(delta) {
  // particles
  for (let i = active.length - 1; i >= 0; i--) {
    const p = active[i];
    p.life -= delta;
    if (p.life <= 0) {
      active.splice(i, 1);
      continue;
    }
    p.vel.y -= 9.8 * delta;
    p.pos.addScaledVector(p.vel, delta);
  }

  const n = Math.min(active.length, MAX_PARTICLES);
  for (let i = 0; i < n; i++) {
    const p = active[i];
    const i3 = i * 3;
    positions[i3] = p.pos.x;
    positions[i3 + 1] = p.pos.y;
    positions[i3 + 2] = p.pos.z;
    const fade = Math.max(0, Math.min(1, p.life / p.maxLife));
    colors[i3] = p.r * fade;
    colors[i3 + 1] = p.g * fade;
    colors[i3 + 2] = p.b * fade;
  }
  geometry.setDrawRange(0, n);
  geometry.attributes.position.needsUpdate = true;
  geometry.attributes.color.needsUpdate = true;

  // muzzle flash
  if (flashTime > 0) {
    flashTime -= delta;
    if (flashTime <= 0) {
      flashSprite.visible = false;
      flashLight.intensity = 0;
    } else {
      flashSprite.material.opacity = Math.max(0, flashTime / 0.055);
      flashLight.intensity = 5 * (flashTime / 0.055);
    }
  }
}
