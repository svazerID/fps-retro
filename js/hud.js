let healthEl, healthFill, ammoEl, reserveEl, killsEl, scoreEl, waveEl;
let crosshairEl, reloadHintEl, bannerEl, bannerTimer = null, lowHealthEl;

export function initHUD() {
  healthEl = document.getElementById('health-value');
  healthFill = document.getElementById('health-fill');
  ammoEl = document.getElementById('ammo-value');
  reserveEl = document.getElementById('ammo-reserve');
  killsEl = document.getElementById('kills-value');
  scoreEl = document.getElementById('score-value');
  waveEl = document.getElementById('wave-value');
  crosshairEl = document.getElementById('crosshair');
  reloadHintEl = document.getElementById('reload-hint');
  bannerEl = document.getElementById('banner');
  lowHealthEl = document.getElementById('low-health');
}

export function updateHUD(state) {
  const { health, ammo, reserve, reloading, kills, score, wave, totalWaves, spread = 0 } = state;

  if (healthEl) healthEl.textContent = String(Math.ceil(health));
  if (healthFill) {
    healthFill.style.width = `${Math.max(0, Math.min(100, health))}%`;
    healthFill.classList.toggle('low', health <= 30);
    healthFill.classList.toggle('mid', health > 30 && health <= 60);
  }
  if (lowHealthEl) lowHealthEl.classList.toggle('active', health > 0 && health <= 30);

  if (ammoEl) {
    ammoEl.textContent = reloading ? '--' : String(ammo);
    ammoEl.classList.toggle('low', !reloading && ammo <= 8);
    ammoEl.classList.toggle('reloading', reloading);
  }
  if (reserveEl) reserveEl.textContent = String(reserve);

  if (killsEl) killsEl.textContent = String(kills);
  if (scoreEl) scoreEl.textContent = String(score).padStart(5, '0');
  if (waveEl) waveEl.textContent = `${wave} / ${totalWaves}`;

  if (reloadHintEl) {
    const show = reloading || ammo === 0;
    reloadHintEl.classList.toggle('visible', show);
    reloadHintEl.textContent = reloading
      ? 'MENGISI PELURU...'
      : (reserve > 0 ? 'TEKAN [R] UNTUK ISI PELURU' : 'PELURU HABIS');
  }

  if (crosshairEl) {
    const gap = 5 + Math.min(18, spread * 520);
    crosshairEl.style.setProperty('--gap', `${gap.toFixed(1)}px`);
  }
}

export function showBanner(text, sub = '') {
  if (!bannerEl) return;
  bannerEl.innerHTML = `<div class="banner-main">${text}</div>${sub ? `<div class="banner-sub">${sub}</div>` : ''}`;
  bannerEl.classList.remove('show');
  // restart CSS animation
  void bannerEl.offsetWidth;
  bannerEl.classList.add('show');
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => bannerEl.classList.remove('show'), 2600);
}
