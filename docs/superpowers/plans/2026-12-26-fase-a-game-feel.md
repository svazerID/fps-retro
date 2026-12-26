# Fase A — Game Feel Implementation Plan

> **For agentic workers:** Gunakan superpowers:executing-plans (inline).

**Goal:** Ubah tech demo jadi game retro yang terasa hidup: suara, viewmodel, efek, tekstur, musuh humanoid, menu + 5 wave + game over.

**Spec:** `docs/superpowers/specs/2026-12-26-fps-upgrade-abc-design.md`

## Global Constraints
- Three.js 0.160 via importmap, tanpa build tools, ES modules.
- UI Bahasa Melayu.
- Tanpa aset eksternal di Fase A (semua prosedural/WebAudio).

## Tasks

### Task 1: Audio + Effects + Viewmodel modules
- Create `js/audio.js` (WebAudio synth SFX + volume)
- Create `js/effects.js` (partikel, muzzle flash, damage flash, hitmarker)
- Create `js/viewmodel.js` (senjata primitif di kamera, recoil, bob, reload)
- Verify: import graph valid (node --check).

### Task 2: Weapons + Player
- Rewrite `js/weapons.js` (spread/heat, reloadTime getter, refillReserve)
- Rewrite `js/player.js` (bob kamera, FOV sprint, footstep, recoil, reset, lock helpers, tanpa auto-respawn)
- Verify: `node --check`.

### Task 3: Enemy humanoid + Level tekstur
- Rewrite `js/enemy.js` (model humanoid, animasi jalan, death fall, flash, headshot ref, spawn aman)
- Rewrite `js/level.js` (tekstur canvas procedural lantai/dinding/krat)
- Verify: `node --check`.

### Task 4: HUD + UI + Missions
- Rewrite `index.html`, `style.css` (menu, pause, gameover, HUD Melayu, crosshair dinamis, hitmarker, banner)
- Create `js/ui.js`, `js/missions.js`
- Rewrite `js/hud.js`
- Verify: `node --check`, elemen DOM cocok.

### Task 5: Main state machine + waves + wiring
- Rewrite `js/main.js` (MENU/PLAYING/PAUSED/GAME_OVER, waves 1..5, skor, hiscore, settings, shooting raycast)
- Verify: browser test via Playwright/chrome-devtools — no console error, bisa mulai, tembak, wave jalan, game over.

### Task 6: Verifikasi browser + commit + push
- Screenshot menu, gameplay, pause, gameover
- Perbaiki error
- Commit & push ke origin main
