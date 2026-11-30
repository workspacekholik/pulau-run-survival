# RUN ISLAND — Survive. Build. Turn Pirate.

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/workspacekholik/pulau-run-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/workspacekholik/pulau-run-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

> Catatan: nama repo proposal `pulau-run-survival` — parent boleh menggantinya saat membuat repo GitHub.

Game survival 2D top-down di Pulau Run, Kepulauan Banda. Jaka, penyintas kapal
karam, mengumpulkan kayu, batu, buah, bambu, dan ikan di siang hari; membangun
api unggun, gubuk, pagar, dan perangkap; lalu bertahan dari serangan Lanun
(perompak laut) setiap malam. Setelah 5 malam, ia membangun perahu, mengibarkan
bendera hitam, dan merebut galleon Lanun — menjadi Kapten Bajak Laut.

## Cara main

- **WASD / panah** — bergerak
- **E** — gather (tebang, pecah batu, petik, potong bambu, pancing)
- **Spasi / klik** — serang dengan tombak (craft dulu di panel Craft)
- **C** — panel Craft · **B** — panel Bangun · **P** — jeda · **M** — suara

## Trade-off

- Kayu yang sama bisa jadi **api** (mengusir Lanun) atau **pagar** (menahan Lanun).
- Buah bisa **dimakan** (+lapar) atau **diolah jadi obat** (+health).
- Malam mengubah apa yang aman: api adalah garis hidupmu.

## Menang & kalah

- **Menang:** bertahan 5 malam → bangun perahu → kibarkan bendera hitam → rebut galleon Lanun.
- **Kalah:** health habis (diserang Lanun atau kelaparan).

## Teknologi

- Canvas 2D + ES modules, tanpa library. Semua seni digambar via canvas,
  semua suara disintesis WebAudio. Tanpa network, tanpa build step.
- Jalankan lokal: `node serve.ts` lalu buka http://localhost:8080
  (atau sajikan `game/` dengan server statis apa pun).
- Screenshot staging deterministik: `game/index.html?shot=1&seed=20261130`
  (shot 1–4: siang / malam / craft / bajak laut).

## Struktur source

Satu tugas per file di `game/src/`: `config`, `random`, `world`, `daynight`,
`gather`, `craft`, `build`, `threats`, `combat`, `inventory`, `hud`, `audio`,
`input`, `render`, `shots`, `main`.

## Lisensi

MIT — lihat `LICENSE`.
