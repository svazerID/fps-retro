import * as THREE from 'three';

export function createWeapon() {
  const stats = {
    magSize: 30,
    reserveMax: 90,
    fireRate: 0.1, // seconds between shots
    reloadTime: 2,
    damage: 25
  };

  let ammo = stats.magSize;
  let reserve = stats.reserveMax;
  let lastShot = 0;
  let isReloading = false;
  let reloadStart = 0;

  // Muzzle flash light
  let muzzleFlash = null;
  let muzzleTimeout = null;

  function canShoot() {
    const now = performance.now() / 1000;
    return !isReloading && ammo > 0 && (now - lastShot) >= stats.fireRate;
  }

  function shoot() {
    if (!canShoot()) return false;

    ammo--;
    lastShot = performance.now() / 1000;

    // Muzzle flash
    showMuzzleFlash();

    return true;
  }

  function showMuzzleFlash() {
    if (muzzleFlash && window.game && window.game.scene) {
      window.game.scene.remove(muzzleFlash);
    }

    if (window.game && window.game.camera) {
      muzzleFlash = new THREE.PointLight(0xffaa00, 3, 10);
      const camDir = new THREE.Vector3();
      window.game.camera.getWorldDirection(camDir);
      muzzleFlash.position.copy(window.game.camera.position).addScaledVector(camDir, 1);
      window.game.scene.add(muzzleFlash);

      if (muzzleTimeout) clearTimeout(muzzleTimeout);
      muzzleTimeout = setTimeout(() => {
        if (muzzleFlash && window.game.scene) {
          window.game.scene.remove(muzzleFlash);
          muzzleFlash = null;
        }
      }, 50);
    }
  }

  function reload() {
    if (isReloading || ammo === stats.magSize || reserve <= 0) return;

    isReloading = true;
    reloadStart = performance.now() / 1000;
  }

  function update(delta) {
    if (isReloading) {
      const now = performance.now() / 1000;
      if (now - reloadStart >= stats.reloadTime) {
        const needed = stats.magSize - ammo;
        const toLoad = Math.min(needed, reserve);
        ammo += toLoad;
        reserve -= toLoad;
        isReloading = false;
      }
    }
  }

  function refill() {
    ammo = stats.magSize;
    reserve = stats.reserveMax;
    isReloading = false;
  }

  return {
    canShoot,
    shoot,
    reload,
    update,
    refill,
    get ammo() { return ammo; },
    get reserve() { return reserve; },
    get isReloading() { return isReloading; },
    get damage() { return stats.damage; }
  };
}
