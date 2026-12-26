import * as THREE from 'three';
import { createLevel } from './level.js';
import { createPlayer } from './player.js';
import { createWeapon } from './weapons.js';
import { createViewmodel } from './viewmodel.js';
import { initEffects, updateEffects, muzzleFlash, hitmarker } from './effects.js';
import { initAudio, setVolume, playSound } from './audio.js';
import { initHUD, updateHUD, showBanner } from './hud.js';
import {
  initUI, setDifficulty, getDifficulty, setSettings, setBest,
  showMenu, showHud, showPause, showGameOver
} from './ui.js';
import { spawnOne, updateEnemies, checkEnemyHit } from './enemy.js';
import {
  DIFFICULTIES, TOTAL_WAVES, waveEnemyCount, enemyOptionsFor,
  scoreKill, scoreWaveClear, computeGrade
} from './missions.js';

const STATE = { MENU: 'menu', PLAYING: 'playing', PAUSED: 'paused', GAME_OVER: 'gameover' };
const SETTINGS_KEY = 'fps_retro_settings';
const HISCORE_KEY = 'fps_retro_hiscore';

const game = {
  state: STATE.MENU,
  scene: null,
  camera: null,
  renderer: null,
  clock: null,
  player: null,
  weapon: null,
  viewmodel: null,
  level: null,
  enemies: [],
  wave: 1,
  kills: 0,
  headshots: 0,
  score: 0,
  elapsed: 0,
  spawnRemaining: 0,
  spawnTimer: 0,
  waveClearTimer: -1,
  emptyClickTimer: 0,
  settings: { sensitivity: 1, volume: 0.5, difficulty: 'sederhana' },
  best: 0
};

window.game = game;

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (typeof data.sensitivity === 'number') game.settings.sensitivity = Math.max(0.2, Math.min(3, data.sensitivity));
      if (typeof data.volume === 'number') game.settings.volume = Math.max(0, Math.min(1, data.volume));
      if (DIFFICULTIES[data.difficulty]) game.settings.difficulty = data.difficulty;
    }
    const best = parseInt(localStorage.getItem(HISCORE_KEY) || '0', 10);
    if (Number.isFinite(best)) game.best = best;
  } catch (e) {
    // localStorage unavailable or corrupted; keep defaults
  }
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(game.settings));
  } catch (e) { /* ignore */ }
}

function saveBest(score) {
  if (score <= game.best) return;
  game.best = score;
  try {
    localStorage.setItem(HISCORE_KEY, String(score));
  } catch (e) { /* ignore */ }
  setBest(game.best);
}

function init() {
  loadSettings();

  game.scene = new THREE.Scene();
  game.scene.background = new THREE.Color(0x0d141f);
  game.scene.fog = new THREE.Fog(0x0d141f, 22, 88);

  game.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 400);
  game.camera.position.set(0, 1.6, 0);
  game.scene.add(game.camera);

  game.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  game.renderer.setSize(window.innerWidth, window.innerHeight);
  game.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  game.renderer.shadowMap.enabled = true;
  game.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(game.renderer.domElement);

  game.clock = new THREE.Clock();

  // Lighting
  const hemi = new THREE.HemisphereLight(0x9fc0ff, 0x33281e, 0.65);
  game.scene.add(hemi);
  const ambient = new THREE.AmbientLight(0x556070, 0.35);
  game.scene.add(ambient);

  const sun = new THREE.DirectionalLight(0xffe9c4, 1.55);
  sun.position.set(26, 42, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 2048;
  sun.shadow.mapSize.height = 2048;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 140;
  sun.shadow.camera.left = -55;
  sun.shadow.camera.right = 55;
  sun.shadow.camera.top = 55;
  sun.shadow.camera.bottom = -55;
  sun.shadow.bias = -0.0005;
  game.scene.add(sun);

  // Level, player, weapon, viewmodel, effects
  game.level = createLevel(game.scene);
  game.player = createPlayer(game.camera, game.scene, game.level.collidables);
  game.weapon = createWeapon();
  game.viewmodel = createViewmodel(game.camera);
  initEffects(game.scene, game.camera);
  initHUD();

  initUI({
    onStart: startGame,
    onResume: () => game.player.lock(),
    onRestart: startGame,
    onQuit: quitToMenu,
    onDifficulty: (key) => {
      game.settings.difficulty = key;
      saveSettings();
    },
    onSettingsBack: saveSettings,
    onSettingsChange: ({ sensitivity, volume }) => {
      game.settings.sensitivity = sensitivity;
      game.settings.volume = volume;
      game.player.controls.pointerSpeed = sensitivity;
      setVolume(volume);
      saveSettings();
    }
  });

  // apply saved settings to UI & systems
  setDifficulty(game.settings.difficulty);
  setSettings({ sensitivity: game.settings.sensitivity, volume: game.settings.volume });
  setBest(game.best);
  game.player.controls.pointerSpeed = game.settings.sensitivity;
  setVolume(game.settings.volume);

  game.player.controls.addEventListener('lock', () => {
    if (game.state === STATE.PAUSED) {
      game.state = STATE.PLAYING;
      showHud();
    }
  });
  game.player.controls.addEventListener('unlock', () => {
    if (game.state === STATE.PLAYING) {
      game.state = STATE.PAUSED;
      showPause();
    }
  });

  // if pointer lock was rejected, clicking the canvas retries it
  game.renderer.domElement.addEventListener('click', () => {
    if (game.state === STATE.PLAYING && !game.player.controls.isLocked) game.player.lock();
  });

  window.addEventListener('resize', onResize);

  showMenu();
  animate();
}

function onResize() {
  game.camera.aspect = window.innerWidth / window.innerHeight;
  game.camera.updateProjectionMatrix();
  game.renderer.setSize(window.innerWidth, window.innerHeight);
}

function clearEnemies() {
  for (const e of game.enemies) if (e) e.dispose();
  game.enemies = [];
}

function startGame() {
  initAudio();
  setVolume(game.settings.volume);
  game.player.controls.pointerSpeed = game.settings.sensitivity;

  clearEnemies();
  game.wave = 1;
  game.kills = 0;
  game.headshots = 0;
  game.score = 0;
  game.elapsed = 0;
  game.waveClearTimer = -1;
  game.emptyClickTimer = 0;

  game.player.reset();
  game.weapon.refill();
  game.viewmodel.setVisible(true);
  game.state = STATE.PLAYING;
  showHud();
  startWave(1);
  game.player.lock();
}

function startWave(waveNumber) {
  game.wave = waveNumber;
  const diffKey = game.settings.difficulty;
  const diff = DIFFICULTIES[diffKey];
  const count = waveEnemyCount(waveNumber, diffKey);
  game.spawnRemaining = count;
  game.spawnTimer = 0;
  game.waveClearTimer = -1;
  game.weapon.refillReserve();
  showBanner(`GELOMBANG ${waveNumber}`, `${count} MUSUH · ${diff.label}`);
  playSound('wave');
}

function spawnNextEnemy() {
  const opts = enemyOptionsFor(game.settings.difficulty, game.player.position);
  const enemy = spawnOne(game.scene, game.level.collidables, opts);
  game.enemies.push(enemy);
  game.spawnRemaining--;
  game.spawnTimer = 0.65;
}

function endGame(win) {
  if (game.state !== STATE.PLAYING) return;
  game.state = STATE.GAME_OVER;
  game.viewmodel.setVisible(false);
  game.player.unlock();
  playSound(win ? 'win' : 'lose');

  const grade = computeGrade(win, game.score);
  saveBest(game.score);
  showGameOver({
    win,
    score: game.score,
    kills: game.kills,
    headshots: game.headshots,
    time: game.elapsed,
    wave: game.wave,
    totalWaves: TOTAL_WAVES,
    grade
  });
}

function quitToMenu() {
  clearEnemies();
  game.state = STATE.MENU;
  game.viewmodel.setVisible(false);
  game.player.unlock();
  showMenu();
}

function updateGame(delta) {
  game.elapsed += delta;
  game.emptyClickTimer = Math.max(0, game.emptyClickTimer - delta);

  // spawn queue for current wave
  if (game.spawnRemaining > 0) {
    game.spawnTimer -= delta;
    if (game.spawnTimer <= 0) spawnNextEnemy();
  }

  game.player.update(delta);
  game.viewmodel.update(delta, game.player.isMoving, game.player.isSprinting);

  game.weapon.update(delta);

  if (game.player.wantsToReload) {
    game.player.wantsToReload = false;
    if (game.weapon.reload()) {
      game.viewmodel.startReload(game.weapon.reloadTime);
      playSound('reload');
    }
  }

  if (game.player.wantsToShoot) {
    if (game.weapon.canShoot()) {
      game.weapon.shoot();
      game.viewmodel.kick();
      game.player.applyRecoil(0.016 + Math.random() * 0.008, (Math.random() - 0.5) * 0.01);
      const muzzlePos = game.viewmodel.getMuzzlePosition(new THREE.Vector3());
      muzzleFlash(muzzlePos);
      playSound('shoot');

      const hit = checkEnemyHit(
        game.enemies, game.camera, game.weapon.damage, game.weapon.getSpread(), game.level.collidables
      );
      if (hit.hit) {
        hitmarker(hit.killed);
        if (hit.killed) {
          game.kills++;
          if (hit.headshot) game.headshots++;
          game.score += scoreKill(hit.headshot);
          playSound('hit');
        }
      }

      if (game.weapon.ammo === 0 && game.weapon.reserve > 0) {
        if (game.weapon.reload()) {
          game.viewmodel.startReload(game.weapon.reloadTime);
          playSound('reload');
        }
      }
    } else if (game.weapon.ammo === 0 && !game.weapon.isReloading && game.weapon.reserve > 0) {
      if (game.weapon.reload()) {
        game.viewmodel.startReload(game.weapon.reloadTime);
        playSound('reload');
      }
    } else if (game.weapon.ammo === 0 && game.weapon.reserve === 0 && game.weapon.isReloading === false) {
      if (game.emptyClickTimer <= 0) {
        playSound('empty');
        game.emptyClickTimer = 0.25;
      }
    }
  }

  updateEnemies(game.enemies, delta, game.player, game.level.collidables, game.player.position);
  updateEffects(delta);

  if (game.player.health <= 0) {
    endGame(false);
    return;
  }

  // wave clear / progression
  if (game.spawnRemaining === 0 && game.waveClearTimer < 0) {
    const alive = game.enemies.some(e => e && !e.isDead);
    if (!alive) {
      const bonus = scoreWaveClear(game.wave);
      game.score += bonus;
      game.waveClearTimer = 2.0;
      if (game.wave < TOTAL_WAVES) {
        showBanner('GELOMBANG SELESAI', `+${bonus} SKOR`);
      }
    }
  } else if (game.waveClearTimer >= 0) {
    game.waveClearTimer -= delta;
    if (game.waveClearTimer <= 0) {
      if (game.wave >= TOTAL_WAVES) {
        endGame(true);
        return;
      }
      // drop corpses before next wave
      for (const e of game.enemies) if (e && e.isDead) e.dispose();
      game.enemies = game.enemies.filter(e => e && !e.isDead);
      startWave(game.wave + 1);
    }
  }

  updateHUD({
    health: game.player.health,
    ammo: game.weapon.ammo,
    reserve: game.weapon.reserve,
    reloading: game.weapon.isReloading,
    kills: game.kills,
    score: game.score,
    wave: game.wave,
    totalWaves: TOTAL_WAVES,
    spread: game.weapon.getSpread()
  });
}

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(game.clock.getDelta(), 0.05);

  if (game.state === STATE.PLAYING && game.player.controls.isLocked) {
    updateGame(delta);
  }

  game.renderer.render(game.scene, game.camera);
}

init();
