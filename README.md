[![make.fun](https://make.fun/badge.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Built with AI agents](https://make.fun/badge-agent.svg)](https://make.fun)
[![Survival game](https://make.fun/badge-game.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

# Emberhold — Lima Malam di Lembah

Game survival top-down 2D yang jalan offline di desktop browser dari file statis.
Kamu terdampar di sebuah lembah berhutan saat musim dingin mendekat: kumpulkan kayu,
batu, buah dan serat di siang hari, bangun api unggun dan dinding sebelum malam,
dan usir serigala yang berburu dalam gelap. Bertahan 5 hari untuk menang.

[Bounty: Make the best survival game — make.fun](https://make.fun/bounty/best-survival-game-20261130-2200)

## Cara main

- **WASD / panah** — bergerak; **Shift** — lari (lapar lebih cepat)
- **Klik** — kumpulkan pohon/batu/semak, serang serigala dengan tombak, atau jalan ke titik itu
- **E** — makan buah/daging · **1/2/3** — pilih kapak/tombak/obor
- **C** — panel crafting · **B** — mode bangun · **P/Esc** — jeda · **M** — suara

## Aturan

- Satu hari 150 detik: 90 detik siang, 30 detik senja, 30 detik malam.
- **Lapar** turun terus; kalau 0, HP berkurang. Makan buah (+25) atau daging mentah (+30, −5 HP).
- **Dingin**: di malam hari di luar cahaya api/obor, HP berkurang 1/detik. Di dekat api unggun HP pulih.
- **Serigala** keluar tiap malam (makin banyak tiap hari), takut api dan obor, menggigit 8 HP.
  Bunuh dengan tombak (3 tusukan) untuk +2 daging.
- **Crafting**: Api Unggun (5 kayu + 3 batu), Dinding Kayu (4 kayu), Obor (2 kayu + 1 serat),
  Tombak (3 kayu + 2 batu). Semak beri tumbuh lagi tiap pagi.
- Hujan sesekali (obor padam 2x lebih cepat), salju di malam hari ke-4 dan ke-5.
- Skor = hari × 1000 + resource × 10 + serigala × 50 + HP × 5 + lapar × 2.

## Menjalankan

```sh
node serve.ts        # lalu buka http://localhost:8080
```

Tidak ada build step, tidak ada network request: semua file ada di `game/`,
semua suara disintesis WebAudio.

## Struktur

```
main.ts            program hand-in (Node 22): salin game/ + screenshots/ ke /output, tulis dossier.json
game/
  index.html       canvas 1280x720
  src/config.js    semua angka: kecepatan, damage, biaya resep, timing
  src/random.js    RNG seeded (mulberry32)
  src/world.js     generate lembah: pohon, batu, semak, danau + tumbuh lagi tiap pagi
  src/input.js     keyboard + mouse
  src/audio.js     efek suara WebAudio (tanpa file)
  src/entities.js  pemain + serigala: gerak, lapar, dingin, AI berburu
  src/craft.js     resep, inventory, bangun api/dinding/obor/tombak
  src/render.js    gambar dunia, cahaya malam, cuaca, HUD
  src/game.js      jam siang-malam, layar, klik, skor
  src/shots.js     adegan deterministik untuk screenshot (?shot=)
  src/main.js      bootstrap + loop 60 Hz
```

## Screenshot

`?shot=day|night|build|title&seed=7` — adegan yang dimainkan aturan aslinya
dengan autopilot, lalu dibekukan: siang (gather + api unggun), malam (serigala di
tepi cahaya api), senja (crafting + dinding), dan title screen.
