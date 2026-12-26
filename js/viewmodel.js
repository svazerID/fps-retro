import * as THREE from 'three';

export function createViewmodel(camera) {
  const group = new THREE.Group();
  camera.add(group);

  const metal = new THREE.MeshStandardMaterial({ color: 0x2a2e33, roughness: 0.45, metalness: 0.7, emissive: 0x0b0d0f });
  const dark = new THREE.MeshStandardMaterial({ color: 0x15181b, roughness: 0.6, metalness: 0.5, emissive: 0x050607 });
  const accent = new THREE.MeshStandardMaterial({ color: 0x4a5058, roughness: 0.5, metalness: 0.6, emissive: 0x0c0e10 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xc98f6b, roughness: 0.9, emissive: 0x1c120c });

  // small fill light so the gun is readable in dark corners
  const fill = new THREE.PointLight(0xffffff, 0.6, 2.5);
  fill.position.set(0.1, 0.2, 0.1);
  camera.add(fill);

  function box(w, h, d, x, y, z, mat, rx = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (rx) m.rotation.x = rx;
    group.add(m);
    return m;
  }

  box(0.11, 0.13, 0.55, 0, 0, 0, metal);          // receiver
  box(0.09, 0.1, 0.3, 0, 0.01, -0.38, accent);     // handguard
  box(0.09, 0.12, 0.24, 0, -0.01, 0.38, dark);     // stock
  box(0.07, 0.2, 0.1, 0, -0.15, -0.05, dark, 0.25); // magazine
  box(0.07, 0.14, 0.08, 0, -0.12, 0.15, dark, -0.3); // grip
  box(0.04, 0.05, 0.12, 0, 0.09, -0.15, accent);   // sight base
  box(0.02, 0.04, 0.02, 0, 0.14, -0.19, dark);     // front sight
  box(0.09, 0.09, 0.12, 0, -0.14, 0.16, skin);     // grip hand
  box(0.1, 0.08, 0.16, -0.02, -0.09, -0.36, skin); // front hand

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8), dark);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.02, -0.62);
  group.add(barrel);

  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 8), dark);
  tip.rotation.x = Math.PI / 2;
  tip.position.set(0, 0.02, -0.78);
  group.add(tip);

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(0, 0.02, -0.86);
  group.add(muzzleAnchor);

  const basePos = new THREE.Vector3(0.27, -0.24, -0.5);
  const baseRot = new THREE.Euler(0, 0.02, 0);
  group.position.copy(basePos);
  group.rotation.copy(baseRot);
  group.visible = false;

  let recoil = 0;
  let bobTime = 0;
  let reloadStart = 0;
  let reloadDuration = 0;
  let reloading = false;

  const tmpPos = new THREE.Vector3();
  const tmpRot = new THREE.Euler();

  function kick() {
    recoil = Math.min(1.4, recoil + 1);
  }

  function startReload(duration) {
    reloading = true;
    reloadStart = performance.now() / 1000;
    reloadDuration = duration;
  }

  function update(delta, moving, sprinting) {
    recoil = Math.max(0, recoil - delta * 7);

    if (moving) bobTime += delta * (sprinting ? 12 : 8.5);

    let reloadArc = 0;
    if (reloading) {
      const p = (performance.now() / 1000 - reloadStart) / reloadDuration;
      if (p >= 1) reloading = false;
      else reloadArc = Math.sin(Math.min(1, p) * Math.PI);
    }

    const bobX = moving ? Math.sin(bobTime) * 0.006 : 0;
    const bobY = moving ? Math.abs(Math.sin(bobTime * 2)) * 0.006 : 0;
    const sprintDrop = sprinting ? -0.04 : 0;

    tmpPos.set(
      basePos.x + bobX,
      basePos.y + bobY + sprintDrop - reloadArc * 0.18 - recoil * 0.02,
      basePos.z + recoil * 0.07
    );
    tmpRot.set(
      baseRot.x - recoil * 0.1 + reloadArc * 0.7,
      baseRot.y + reloadArc * 0.35,
      reloadArc * 0.2
    );

    const k = Math.min(1, delta * 18);
    group.position.lerp(tmpPos, k);
    group.rotation.x += (tmpRot.x - group.rotation.x) * k;
    group.rotation.y += (tmpRot.y - group.rotation.y) * k;
    group.rotation.z += (tmpRot.z - group.rotation.z) * k;
  }

  function getMuzzlePosition(target = new THREE.Vector3()) {
    return muzzleAnchor.getWorldPosition(target);
  }

  return {
    group,
    kick,
    startReload,
    update,
    getMuzzlePosition,
    setVisible(v) { group.visible = v; }
  };
}
