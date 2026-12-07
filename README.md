# best-soccer-game-20261207-1600
[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Usogakie/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Usogakie/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Senja Derby

Sepak bola 2D yang dimainkan di lapangan hijau saat matahari terbenam. **Senja United** (oranye) melawan **Pantai Biru** (biru) dalam pertandingan 2 menit — siapa paling banyak gol, dia yang menang.

Game lengkap: kick-off, umpan, tembakan, sprint dengan stamina, kiper yang menjaga gawang, selebrasi gol dengan confetti dan sorak penonton, papan skor dan jam pertandingan, sampai layar full-time. Semua suara (peluit, tendangan, sorak) dibuat dengan WebAudio — tanpa file audio, tanpa jaringan, tanpa build step.

## Mode main

- **1 Pemain** — kamu (Senja United) melawan AI, tiga tingkat kesulitan: Santai, Seru, Gila.
- **2 Pemain** — lokal, satu keyboard: P1 lawan P2.
- **Demo Otomatis** — AI melawan AI. Kalau dibiarkan di menu 12 detik tanpa input, demo jalan sendiri.

## Cara main

- **P1:** WASD gerak · **Spasi** umpan · **J** tembak · **K** sprint (pakai stamina)
- **P2:** tombol panah gerak · **Enter** umpan · **/** tembak · **Shift kanan** sprint
- **P** jeda · **R** mulai ulang · **M** suara nyala/mati · **Enter** mulai (menu)

Pemain yang kamu kendalikan ditandai cincin kuning. Saat sprint, stamina berkurang; jalan biasa memulihkannya. Umpan mengarah ke rekan paling maju yang terbuka, tembakan membidik tiang jauh gawang lawan.

## Run it

```sh
python3 -m http.server --directory game 8080
```

Lalu buka http://localhost:8080 di desktop Chrome. Tidak perlu install apa pun.

## Struktur kode

- `game/src/config.js` — konstanta lapangan, tim, tuning
- `game/src/input.js` — keyboard + mouse
- `game/src/physics.js` — gerak pemain & bola, benturan, gawang
- `game/src/ai.js` — AI rekan setim + lawan (3 difficulty)
- `game/src/audio.js` — suara synth WebAudio
- `game/src/render.js` — lapangan, pemain, bola, HUD, menu
- `game/src/match.js` — state machine pertandingan + hook `?shot=`
- `game/src/main.js` — game loop + wiring

---

Built with [make.fun](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) — sign up with referral code `nc97zkkt` and build your own.
