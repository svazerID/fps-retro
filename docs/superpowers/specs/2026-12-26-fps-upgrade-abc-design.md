# FPS Retro → Game Lengkap (A + B + C) — Design Spec

Tanggal: 2026-12-26
Status: draft, menunggu approval

## Intent & Why

Game saat ini (`/root/fps-retro`) adalah tech demo: kubus polos, tanpa suara,
tanpa viewmodel senjata, tanpa menu/misi. User menilai "bukan game".
User memilih **semua opsi A, B, C**:

- **A. Polish "game feel"** — supaya terasa seperti game retro sungguhan.
- **B. Upgrade aset 3D & suara CC0** — model dan audio nyata, bukan kotak.
- **C. Nuansa DAHAN** — mode taktis bergaya DAHAN: UI Bahasa Melayu, objektif
  misi, skuad AI, pemilihan misi & kesulitan.

Dikerjakan bertahap **A → B → C**. Tiap fase harus bisa dimainkan dan
di-commit terpisah, sehingga kalau berhenti di tengah tetap ada hasil.

## Goals

1. Game terasa "hidup": ada suara, recoil, viewmodel, efek hit, partikel,
   menu, misi, skor, game over.
2. Aset visual & audio memakai paket CC0 asli (Quaternius, Kenney) yang
   di-vendor ke `assets/` dengan lisensi tercatat.
3. Ada mode "Operasi" bergaya DAHAN: UI Melayu, 3 tipe misi (Deathmatch,
   Bomb Defuse, Point Secured), 2 sekutu AI, pilih misi & kesulitan.
4. Tetap tanpa build tools, jalan di browser modern lewat HTTP server statis.

## Non-goals

- Multiplayer online / server realtime.
- Grafik realistis AAA / PBR / 4K.
- Mobile touch controls.
- Physics engine eksternal.

## Anti-goals

- Game tidak bisa dimulai / crash saat aset gagal dimuat.
- Frame drop parah karena partikel atau shadow berlebihan.
- Asset berlisensi tidak jelas.

## Constraints

- Three.js 0.160 via importmap CDN (seperti sekarang).
- Tanpa npm / bundler. ES modules.
- Aset hanya CC0; catat sumber di `assets/LICENSES.md`.
- Semua UI pemain dalam Bahasa Melayu (mengikuti DAHAN), kode/komentar Inggris.
- Node/Chrome tersedia untuk verifikasi (Playwright/chrome-devtools MCP).

## Approaches

User memilih ketiganya sekaligus. Urutan yang dipakai: A → B → C.

- **A dulu** karena memperbaiki "game feel" dengan kode yang ada (tanpa
  ketergantungan aset eksternal) — hasil langsung terasa.
- **B** mengganti mesh primitif dengan model GLB CC0 + animasi + audio file.
- **C** menambah lapisan mode taktis di atas engine yang sudah matang.

Alternatif yang ditolak: lompat langsung ke C (terasa bukan game tetap
terbawa), atau pakai framework game baru (buang kode yang sudah jalan).

## Desain per Fase

### Fase A — Game Feel

File baru:
- `js/audio.js` — WebAudio synth SFX: gunshot, reload, empty click, hitmarker,
  enemy death, footstep, player hurt, UI click, wave start. Master volume
  dari setting.
- `js/effects.js` — partikel hit (sprite/points), muzzle flash sprite,
  blood/spark burst, damage vignette, hitmarker DOM.
- `js/viewmodel.js` — senjata di kanan bawah layar (mesh primitif dulu),
  recoil kick, bob saat jalan, sway mouse, animasi reload (turun-naik).
- `js/ui.js` — layar menu awal (Mulai, Wave, Tetapan), HUD wave & skor,
  pause (ESC), game over + restart.
- `js/missions.js` — definisi misi + state objektif (dipakai A untuk wave,
  diperluas di C).

Perubahan:
- `js/player.js`: bob kamera, FOV kick saat sprint, footstep audio,
  `wantsToShoot` diganti state tembak; hitmarker callback.
- `js/weapons.js`: recoil, spread, empty click, reload sound, ammo.
- `js/enemy.js`: model humanoid primitif (badan, kepala, lengan, kaki)
  + animasi jalan sederhana (lengan/kaki berayun); death fall; suara.
- `js/level.js`: tekstur procedural via canvas (pixel checker/brick) untuk
  lantai, dinding, obstacle; beberapa prop (crate) CC0 nanti di B.
- `js/main.js`: state machine `MENU | PLAYING | PAUSED | GAME_OVER`,
  gelombang musuh (5 wave), skor, high score localStorage.
- `style.css`: HUD retro (font monospace, bar kesehatan, ammo, crosshair
  dinamis, hitmarker, vignette, menu overlay).

Acceptance A:
- Buka halaman → menu → klik Mulai → wave 1..5, ada suara tembakan,
  recoil terlihat, musuh jatuh saat mati, skor & game over berfungsi.
- ESC pause & resume.

### Fase B — Aset CC0

Sumber (semua CC0):
- Musuh: `bstrauss23/quaternius-models` → `characters/animated-men/Male_*.glb`
  (~1.5 MB/model, punya animasi `Man_Idle`, `Man_Walk`, `Man_Run`,
  `Man_Death`, tinggi 1.8 unit).
- Senjata: `shorepine/kenney` → `3d/blaster/blaster-*.glb` + `Textures/`.
- Props/lingkungan: `shorepine/kenney` → `3d/blaster/crate-*.glb`, tekstur
  Kenney bila cocok.
- Audio: `mge372585-png/kenney-audio-packs` (Impact/Interface) untuk
  hit/menu; gunshot tetap synth WebAudio bila tidak ada file cocok.

Implementasi:
- Vendor file terpilih ke `assets/models/`, `assets/textures/`, `assets/sfx/`.
- `assets/LICENSES.md` mencatat paket, penulis, URL sumber, lisensi CC0.
- `js/assets.js`: loader GLTF + audio; cache; `loadAll()` mengembalikan
  promise; **fallback** ke mesh primitif jika load gagal.
- `js/enemy.js`: pakai GLB Quaternius + `AnimationMixer`
  (Idle/Walk/Run/Death), campur beberapa model/outfit biar variatif.
- `js/viewmodel.js`: pakai GLB blaster Kenney.
- `js/audio.js`: `playFile(name)` untuk file CC0, fallback synth.
- `js/level.js`: texture dari file Kenney bila ada; crate GLB sebagai cover.

Acceptance B:
- Tidak ada request aset yang 404.
- Musuh beranimasi jalan & jatuh; senjata di layar berupa model blaster.
- Jika satu aset dihapus, game tetap jalan dengan fallback.

### Fase C — Mode "Operasi" ala DAHAN

UI Bahasa Melayu (contoh): "Main", "Operasi", "Tetapan", "Kesukaran",
"Peranan", "Mula operasi", "Kembali", "Main semula", "Keluar".
(Disalin dari kosakata umum, bukan menyalin kode/aset DAHAN.)

Mode:
1. **Bertahan (Wave)** — mode dari Fase A dipertahankan di bawah menu "Main":
   5 gelombang, jumlah musuh naik per gelombang.
2. **Deathmatch** — bunuh N musuh dalam batas waktu (mis. 20 kill / 3 menit);
   musuh yang mati langsung diganti sampai batas waktu/ kill tercapai.
3. **Bomb Defuse** — pemain menahan F 3 detik di site untuk menanam bom
   (sekutu tidak menanam). Setelah tertanam: timer bom 30 detik, musuh
   menyerang site bergelombang tiap ~10 detik. Bom meledak = menang.
   Tidak ada defuse oleh musuh.
4. **Point Secured** — zona radius 8 di tengah arena. Hadirnya pemain/sekutu
   di zona menambah meter; kehadiran musuh menguranginya; meter berhenti
   bila kosong. Meter 100% = menang. Batas waktu 3 menit, habis = kalah.

Skuad:
- 2 sekutu AI mengikuti pemain (formasi), menembak musuh terdekat dalam
  jangkauan; health sendiri, bisa mati & respawn antar-wave.
- `js/squad.js`: state FOLLOW / ENGAGE / DOWN; hindari obstacle.

Menu & alur:
- Menu utama: Main (pilih mode), Operasi (pilih misi + kesulitan:
  Senang/Sederhana/Susah), Tetapan (sensitiviti, volume, kualiti grafik),
  Kredit aset.
- Pilih misi menampilkan 3 kartu misi + kesulitan.
- HUD: health, ammo, objektif, timer, skor tim, indikator sekutu.
- Pause: Sambung, Ulang, Keluar ke menu.
- Layar tamat: hasil, gred (A/B/C), statistik (bunuh, tepat, mati), ulang.

Perubahan arsitektur:
- `js/main.js` menjadi koordinator state machine + scene manager.
- `js/missions.js`: `{ id, name, type, desc, target, timeLimit, difficulty }`
  dan fungsi `update(delta)` untuk progres objektif.
- `js/hud.js` diperluas (Melayu, objektif, timer, sekutu).
- Level: arena tetap + site/zona sesuai misi (ring/plane berwarna).

Acceptance C:
- Semua 3 mode bisa dimainkan dari menu sampai layar tamat.
- Skuad terlihat mengikuti dan menembak.
- Semua teks UI berbahasa Melayu.

## Keputusan Desain (setelah builder check)

Semua poin di bawah adalah keputusan perencana; user bisa mengoreksi.

1. **Menu akhir.**
   - `Main` → pilih mode arcade: Bertahan (Wave), Deathmatch,
     Bomb Defuse, Point Secured. Tiap mode punya pilihan kesulitan.
   - `Operasi` → pilih 3 misi taktis (kartu misi) + kesulitan,
     memakai mode Deathmatch/Bomb Defuse/Point Secured di atas.
   - `Tetapan` (sensitiviti, volume, kualiti) dan `Kredit aset`.
   - Mode Wave Fase A tidak dihapus; menjadi mode "Bertahan".

2. **Kematian pemain.**
   - Pemain mati = misi gagal langsung → layar tamat + statistik + "Main semula".
   - Tidak ada auto-respawn seperti kode lama. Statistik `mati` dihitung dari
     kematian pemain dan sekutu.

3. **Spawn musuh per mode.**
   - Wave: 5 gelombang, musuh 3/4/5/6/8; sekutu respawn di awal gelombang.
   - Deathmatch: pertahankan 5 musuh hidup sampai target kill/waktu.
   - Bomb Defuse: sebelum tanam, musuh patroli jumlah tetap; setelah tanam,
     gelombang penyerang tiap 10 detik.
   - Point Secured: spawn kontinu, musuh bergerak ke zona.
   - "Wave" hanya konsep mode Bertahan. Di mode lain sekutu respawn 20 detik
     setelah mati selama misi berjalan.

4. **Amunisi.**
   - Reserve penuh lagi saat mulai gelombang (Wave) dan saat misi dimulai.
   - Ada peti amunisi di titik spawn dan site: dekat + tekan F untuk isi
     ulang reserve ke maksimal; cooldown 15 detik per peti. HUD kasih
     indikator "F: Isi peluru".

5. **Kesulitan.**
   - Senang / Sederhana / Susah mengubah: HP musuh (75/100/125), damage musuh
     (0.7x/1x/1.3x), jumlah musuh (0.8x/1x/1.2x), dan batas waktu bila ada.

6. **Syarat kalah tiap mode.**
   - Semua mode: pemain mati = kalah.
   - Deathmatch: waktu habis sebelum target kill = kalah.
   - Bomb Defuse: timer bom habis = menang; pemain mati sebelum itu = kalah.
   - Point Secured: meter 100% = menang; waktu habis = kalah.

7. **Skor & gred.**
   - Skor = kill*100 + headshot*50 + bonus objektif.
   - Gred A/B/C dari skor relatif target misi; disimpan `localStorage`.

## Arsitektur File Akhir

```
index.html
style.css
js/
  main.js        state machine, loop
  assets.js      loader GLTF/audio + fallback
  audio.js       WebAudio + file SFX
  effects.js     partikel, muzzle flash, vignette, hitmarker
  viewmodel.js   senjata layar
  player.js      gerak, kamera, damage
  weapons.js     senjata, ammo, recoil
  enemy.js       AI musuh + animasi
  squad.js       AI sekutu
  missions.js    mode & objektif
  level.js       arena, tekstur, props
  hud.js         HUD
  ui.js          menu, pause, game over
assets/
  models/ textures/ sfx/
  LICENSES.md
docs/superpowers/{specs,plans}/
```

## Data

- `localStorage`: `fps_retro_settings` (sensitiviti, volume, kualiti,
  nama), `fps_retro_hiscore`.
- Misi: array statis di `missions.js`.
- Statistik sesi: kills, headshots, deaths, time, score.

## Ukuran & Risiko

Ukuran: **L** (tiga fase, multi-sesi). Tiap fase di-commit & bisa main.

Risiko utama:
- Memuat GLB/audio lewat `file://` gagal (CORS) — wajib lewat HTTP server;
  tetap sediakan fallback primitif.
- Ukuran aset di repo membengkak — pilih maksimal ~5-8 file GLB kecil.
- Waktu: fase C paling besar; objektif dibuat sesederhana mungkin yang
  tetap terasa seperti misi.
