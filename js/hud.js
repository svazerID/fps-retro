let healthEl, ammoEl, killsEl;

export function initHUD() {
  healthEl = document.getElementById('health');
  ammoEl = document.getElementById('ammo');
  killsEl = document.getElementById('kills');
}

export function updateHUD(player, weapon, kills) {
  if (healthEl) {
    healthEl.textContent = `HP: ${Math.ceil(player.health)}`;
    
    // Color based on health
    if (player.health > 60) {
      healthEl.style.color = '#0f0';
    } else if (player.health > 30) {
      healthEl.style.color = '#ff0';
    } else {
      healthEl.style.color = '#f00';
    }
  }

  if (ammoEl) {
    if (weapon.isReloading) {
      ammoEl.textContent = 'RELOADING...';
      ammoEl.style.color = '#ff0';
    } else {
      ammoEl.textContent = `${weapon.ammo} / ${weapon.reserve}`;
      ammoEl.style.color = weapon.ammo > 10 ? '#0f0' : '#f00';
    }
  }

  if (killsEl) {
    killsEl.textContent = `Kills: ${kills}`;
  }
}
