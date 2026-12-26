export function createWeapon() {
  const stats = {
    magSize: 30,
    reserveMax: 90,
    fireRate: 0.1,
    reloadTime: 1.5,
    damage: 25,
    baseSpread: 0.006,
    maxSpread: 0.028
  };

  let ammo = stats.magSize;
  let reserve = stats.reserveMax;
  let lastShot = 0;
  let isReloading = false;
  let reloadStart = 0;
  let heat = 0;

  function now() {
    return performance.now() / 1000;
  }

  function canShoot() {
    return !isReloading && ammo > 0 && (now() - lastShot) >= stats.fireRate;
  }

  function shoot() {
    if (!canShoot()) return false;
    ammo--;
    lastShot = now();
    heat = Math.min(1, heat + 0.22);
    return true;
  }

  function reload() {
    if (isReloading || ammo === stats.magSize || reserve <= 0) return false;
    isReloading = true;
    reloadStart = now();
    return true;
  }

  function update(delta) {
    heat = Math.max(0, heat - delta * 1.6);
    if (isReloading && (now() - reloadStart) >= stats.reloadTime) {
      const needed = stats.magSize - ammo;
      const toLoad = Math.min(needed, reserve);
      ammo += toLoad;
      reserve -= toLoad;
      isReloading = false;
      return 'reloaded';
    }
    return null;
  }

  function getSpread() {
    return stats.baseSpread + heat * (stats.maxSpread - stats.baseSpread);
  }

  function refill() {
    ammo = stats.magSize;
    reserve = stats.reserveMax;
    isReloading = false;
    heat = 0;
  }

  function refillReserve() {
    reserve = stats.reserveMax;
  }

  return {
    canShoot,
    shoot,
    reload,
    update,
    refill,
    refillReserve,
    getSpread,
    get ammo() { return ammo; },
    get reserve() { return reserve; },
    get isReloading() { return isReloading; },
    get reloadTime() { return stats.reloadTime; },
    get damage() { return stats.damage; }
  };
}
