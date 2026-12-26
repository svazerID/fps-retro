export const DIFFICULTIES = {
  senang: { label: 'SENANG', health: 75, damageMul: 0.7, countMul: 0.8 },
  sederhana: { label: 'SEDERHANA', health: 100, damageMul: 1.0, countMul: 1.0 },
  susah: { label: 'SUSAH', health: 125, damageMul: 1.3, countMul: 1.2 }
};

export const DIFFICULTY_ORDER = ['senang', 'sederhana', 'susah'];

export const WAVE_SIZES = [3, 4, 5, 6, 8];
export const TOTAL_WAVES = WAVE_SIZES.length;

export function waveEnemyCount(waveNumber, difficultyKey) {
  const diff = DIFFICULTIES[difficultyKey] || DIFFICULTIES.sederhana;
  const base = WAVE_SIZES[Math.min(waveNumber - 1, WAVE_SIZES.length - 1)];
  return Math.max(1, Math.round(base * diff.countMul));
}

export function enemyOptionsFor(difficultyKey, avoid) {
  const diff = DIFFICULTIES[difficultyKey] || DIFFICULTIES.sederhana;
  return {
    health: diff.health,
    damageMul: diff.damageMul,
    speedMul: difficultyKey === 'susah' ? 1.12 : 1,
    avoid
  };
}

export function scoreKill(headshot) {
  return 100 + (headshot ? 50 : 0);
}

export function scoreWaveClear(waveNumber) {
  return 200 + waveNumber * 50;
}

export function computeGrade(win, score) {
  if (!win) return 'C';
  if (score >= 3200) return 'A';
  if (score >= 2200) return 'B';
  return 'C';
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
