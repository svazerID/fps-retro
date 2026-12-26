import { DIFFICULTIES, DIFFICULTY_ORDER, formatTime } from './missions.js';
import { playSound } from './audio.js';

let handlers = {};
let difficulty = 'sederhana';

const SCREENS = ['menu', 'settings', 'credits', 'pause', 'gameover'];

function el(id) {
  return document.getElementById(id);
}

function hideScreens() {
  for (const id of SCREENS) el(id)?.classList.add('hidden');
  el('hud')?.classList.add('hidden');
}

function showScreen(id) {
  hideScreens();
  el(id)?.classList.remove('hidden');
}

export function initUI(h) {
  handlers = h || {};

  el('btn-start').addEventListener('click', () => {
    playSound('ui');
    handlers.onStart?.();
  });
  el('btn-difficulty').addEventListener('click', () => {
    playSound('ui');
    const i = DIFFICULTY_ORDER.indexOf(difficulty);
    setDifficulty(DIFFICULTY_ORDER[(i + 1) % DIFFICULTY_ORDER.length]);
    handlers.onDifficulty?.(difficulty);
  });
  el('btn-settings').addEventListener('click', () => {
    playSound('ui');
    showScreen('settings');
  });
  el('btn-credits').addEventListener('click', () => {
    playSound('ui');
    showScreen('credits');
  });
  el('btn-settings-back').addEventListener('click', () => {
    playSound('ui');
    handlers.onSettingsBack?.();
    showScreen('menu');
  });
  el('btn-credits-back').addEventListener('click', () => {
    playSound('ui');
    showScreen('menu');
  });

  const sens = el('setting-sens');
  const vol = el('setting-vol');
  const pushSettings = () => {
    const sensitivity = parseFloat(sens.value);
    const volume = parseFloat(vol.value);
    el('sens-display').textContent = sensitivity.toFixed(2);
    el('vol-display').textContent = `${Math.round(volume * 100)}%`;
    handlers.onSettingsChange?.({ sensitivity, volume });
  };
  sens.addEventListener('input', pushSettings);
  vol.addEventListener('input', pushSettings);

  el('btn-resume').addEventListener('click', () => {
    playSound('ui');
    handlers.onResume?.();
  });
  el('btn-restart').addEventListener('click', () => {
    playSound('ui');
    handlers.onRestart?.();
  });
  el('btn-quit').addEventListener('click', () => {
    playSound('ui');
    handlers.onQuit?.();
  });

  el('btn-again').addEventListener('click', () => {
    playSound('ui');
    handlers.onRestart?.();
  });
  el('btn-gameover-menu').addEventListener('click', () => {
    playSound('ui');
    handlers.onQuit?.();
  });
}

export function setDifficulty(key) {
  difficulty = DIFFICULTIES[key] ? key : 'sederhana';
  el('btn-difficulty').textContent = `KESUKARAN: ${DIFFICULTIES[difficulty].label}`;
}

export function getDifficulty() {
  return difficulty;
}

export function setSettings({ sensitivity = 1, volume = 0.5 }) {
  el('setting-sens').value = sensitivity;
  el('setting-vol').value = volume;
  el('sens-display').textContent = Number(sensitivity).toFixed(2);
  el('vol-display').textContent = `${Math.round(volume * 100)}%`;
}

export function setBest(score) {
  const str = String(score).padStart(5, '0');
  el('best-score').textContent = str;
  el('best-score-over').textContent = str;
}

export function showMenu() {
  showScreen('menu');
}

export function showHud() {
  hideScreens();
  el('hud')?.classList.remove('hidden');
}

export function showPause() {
  showScreen('pause');
}

export function showGameOver(stats) {
  showScreen('gameover');
  const panel = el('gameover');
  panel.classList.toggle('win', stats.win);
  panel.classList.toggle('lose', !stats.win);
  el('gameover-eyebrow').textContent = stats.win ? 'MISI SELESAI' : 'MISI GAGAL';
  el('gameover-title').textContent = stats.win ? 'MISI BERJAYA' : 'MISI GAGAL';
  el('stat-score').textContent = String(stats.score);
  el('stat-kills').textContent = String(stats.kills);
  el('stat-headshots').textContent = String(stats.headshots);
  el('stat-time').textContent = formatTime(stats.time);
  el('stat-wave').textContent = stats.win ? `${stats.totalWaves} / ${stats.totalWaves}` : `${stats.wave} / ${stats.totalWaves}`;
  el('stat-grade').textContent = stats.grade;
}
