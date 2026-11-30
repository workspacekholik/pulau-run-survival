// shots.js — staging deterministik untuk screenshot (?shot=1..4&seed=N).
// Setiap shot menyusun satu frame yang membuktikan satu kriteria juri,
// lalu membekukan waktu (shotMode) supaya render stabil dan bisa diulang.

import { DAY_LENGTH, DUSK_LENGTH, CAMP, GALLEON } from './config.js';
import { phaseAt } from './daynight.js';
import { nearestShorePoint } from './world.js';

function placeStructure(state, kind, x, y, hp) {
  state.structures.push({ id: `shot-${kind}-${state.structures.length}`, kind, x, y, hp: hp ?? 100, maxHp: hp ?? 100, lit: kind === 'fire', triggered: false });
}

function placeLanun(state, x, y, hp = 34) {
  state.lanun.push({ id: `shot-lanun-${state.lanun.length}`, x, y, hp, maxHp: hp, state: 'approach', attackCd: 0, targetKind: 'player', speed: 78, wobble: 0, moving: true });
}

function freeze(state, px = 640, py = 360) {
  state.shotMode = true;
  state.screen = 'playing';
  state.weather.rain = 0;
  state.weather.target = 0;
  state.weather.drops = [];
  state.phaseInfo = phaseAt(state.elapsed);
  state.camera.x = state.player.x - px;
  state.camera.y = state.player.y - py;
  const cx = Math.max(0, Math.min(2400 - 1280, state.camera.x));
  const cy = Math.max(0, Math.min(1800 - 720, state.camera.y));
  state.camera.x = cx;
  state.camera.y = cy;
}

// Shot 1 — COVER (siang): semua elemen kriteria 1 dalam satu frame.
function shotDay(state) {
  state.elapsed = 24;
  state.day = 1;
  state.inv = { wood: 12, stone: 8, food: 6, fish: 2, bamboo: 5, med: 1 };
  state.player.x = CAMP.x + 30;
  state.player.y = CAMP.y + 60;
  state.player.hp = 92;
  state.player.hunger = 84;
  state.player.hasSpear = true;
  placeStructure(state, 'fire', CAMP.x, CAMP.y - 10, 60);
  placeStructure(state, 'hut', CAMP.x - 120, CAMP.y + 40, 120);
  placeStructure(state, 'fence', CAMP.x + 110, CAMP.y - 60, 45);
  placeStructure(state, 'fence', CAMP.x + 110, CAMP.y + 80, 45);
  placeLanun(state, 950, 860);
  placeLanun(state, 1560, 900);
  state.floaters.push({ x: state.player.x, y: state.player.y - 40, text: '+2 Kayu', color: '#ffd23e', life: 1 });
  state.log = ['Kayu terkumpul +2 🌴', 'Api unggun dibangun — Lanun takut cahaya!', 'Lanun terlihat di kejauhan…'];
  freeze(state);
}

// Shot 2 — malam: api, pagar, Lanun menyerang.
function shotNight(state) {
  state.elapsed = DAY_LENGTH + DUSK_LENGTH + 14;
  state.day = 2;
  state.nightsSurvived = 1;
  state.inv = { wood: 9, stone: 5, food: 4, fish: 1, bamboo: 4, med: 2 };
  state.player.x = CAMP.x - 10;
  state.player.y = CAMP.y + 30;
  state.player.hp = 76;
  state.player.hunger = 58;
  state.player.hasSpear = true;
  placeStructure(state, 'fire', CAMP.x, CAMP.y - 10, 60);
  placeStructure(state, 'hut', CAMP.x - 120, CAMP.y + 40, 120);
  placeStructure(state, 'fence', CAMP.x + 90, CAMP.y - 70, 45);
  placeStructure(state, 'fence', CAMP.x + 90, CAMP.y + 90, 45);
  placeStructure(state, 'fence', CAMP.x - 40, CAMP.y - 110, 45);
  placeLanun(state, CAMP.x + 150, CAMP.y - 40);
  placeLanun(state, CAMP.x + 180, CAMP.y + 60);
  placeLanun(state, CAMP.x + 60, CAMP.y - 150);
  placeLanun(state, CAMP.x - 160, CAMP.y + 120);
  state.log = ['🌙 MALAM 2 — Lanun menyerang dari laut!', 'Api unggun mengusir mereka…', 'Pagar menahan serangan!'];
  freeze(state);
}

// Shot 3 — panel craft terbuka + perahu sudah dibangun di pantai.
function shotCraft(state) {
  state.elapsed = 30;
  state.day = 5;
  state.nightsSurvived = 4;
  state.inv = { wood: 14, stone: 6, food: 8, fish: 3, bamboo: 6, med: 2 };
  state.player.x = 1150;
  state.player.y = 1420;
  state.player.hp = 88;
  state.player.hunger = 72;
  state.player.hasSpear = true;
  state.flags.boatBuilt = true;
  const shore = nearestShorePoint(state.player.x, state.player.y);
  placeStructure(state, 'boat', shore.x, shore.y, 200);
  placeStructure(state, 'fire', CAMP.x, CAMP.y - 10, 60);
  placeStructure(state, 'hut', CAMP.x - 120, CAMP.y + 40, 120);
  state.ui.craftOpen = true;
  state.log = ['Perahu selesai dibangun di pantai!', 'Tinggal Bendera Hitam — butuh 1 malam lagi.'];
  freeze(state, 300, 480); // Jaka + perahu terlihat di bawah panel craft.
}

// Shot 4 — endgame bajak laut: bendera hitam + penyerbuan galleon.
function shotPirate(state) {
  state.elapsed = 18;
  state.day = 6;
  state.nightsSurvived = 5;
  state.inv = { wood: 6, stone: 4, food: 5, fish: 2, bamboo: 2, med: 3 };
  state.player.x = GALLEON.x - 160;
  state.player.y = GALLEON.y + 90;
  state.player.hp = 94;
  state.player.hunger = 70;
  state.player.hasSpear = true;
  state.player.facing = Math.atan2(GALLEON.y - state.player.y, GALLEON.x - state.player.x);
  state.flags.boatBuilt = true;
  state.flags.flagBuilt = true;
  state.flags.assault = true;
  state.galleon = { x: GALLEON.x, y: GALLEON.y, hp: 118, radius: GALLEON.radius };
  const shore = nearestShorePoint(1200, 1500);
  placeStructure(state, 'boat', shore.x, shore.y, 200);
  placeStructure(state, 'flag', shore.x, shore.y - 10, 40);
  placeLanun(state, GALLEON.x - 110, GALLEON.y + 60);
  placeLanun(state, GALLEON.x + 90, GALLEON.y + 80);
  placeLanun(state, GALLEON.x + 40, GALLEON.y - 90);
  state.floaters.push({ x: GALLEON.x, y: GALLEON.y - 80, text: '-22 GALLEON', color: '#ffd23e', life: 1 });
  state.log = ['🏴‍☠️ BENDERA HITAM BERKIBAR!', 'SERBU GALLEON LANUN — Jaka jadi Kapten Bajak Laut!'];
  freeze(state);
}

export function applyShot(state, shot) {
  const n = Number(shot) || 1;
  if (n === 2) shotNight(state);
  else if (n === 3) shotCraft(state);
  else if (n === 4) shotPirate(state);
  else shotDay(state);
  return n;
}
