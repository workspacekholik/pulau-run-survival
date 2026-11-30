// main.js — titik masuk RUN ISLAND: state permainan, loop, dan semua aturan
// yang menghubungkan modul: gerak, lapar, pergantian siang-malam, serangan Lanun,
// menang (rebut galleon) dan kalah (health habis).

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, CAMP, GALLEON, PLAYER, LANUN, NIGHTS_TO_WIN } from './config.js';
import { makeWorld, isWater, nearestShorePoint } from './world.js';
import { phaseAt, darknessAt, updateWeather } from './daynight.js';
import { makeRng, clamp, dist } from './random.js';
import { nearestNode, gatherHit, updateNodes } from './gather.js';
import { craft } from './craft.js';
import { build, removeDestroyed } from './build.js';
import { spawnLanun, updateLanun, lanunCountTonight } from './threats.js';
import { tryAttack, spawnGalleonGuards } from './combat.js';
import { emptyInventory, eatFood, useMedicine } from './inventory.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { drawHud, clickButtons } from './hud.js';
import { drawGame } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || 20261130;
const shotParam = params.get('shot');

let audio = createAudio();
let input = createInput(canvas);

function createState(seedValue) {
  const rng = makeRng(seedValue);
  const state = {
    seed: seedValue,
    rng,
    elapsed: 0,
    day: 1,
    nightsSurvived: 0,
    phaseInfo: phaseAt(0),
    prevPhase: 'day',
    spawnedTonight: false,
    player: {
      x: CAMP.x + 40, y: CAMP.y + 90, hp: PLAYER.maxHp, hunger: PLAYER.maxHunger,
      facing: -Math.PI / 2, hasSpear: false, attackCd: 0, swing: 0,
    },
    inv: emptyInventory(),
    world: makeWorld(seedValue),
    structures: [],
    lanun: [],
    floaters: [],
    log: ['Jaka terdampar di Pulau Run! Kumpulkan kayu & buah — tekan E di dekat pohon.'],
    toast: '',
    toastTimer: 0,
    flags: { boatBuilt: false, flagBuilt: false, assault: false, won: false, lost: false },
    galleon: { x: GALLEON.x, y: GALLEON.y, hp: GALLEON.hp, radius: GALLEON.radius },
    weather: { rain: 0, target: 0, timer: 20, drops: [] },
    camera: { x: 0, y: 0 },
    moving: false,
    screen: 'title',
    ui: { craftOpen: false, buildOpen: false },
    stats: { gathered: 0, built: 0, crafted: 0, killed: 0 },
    lanunSpawned: 0,
    loseReason: '',
    requestRestart: false,
    shotMode: false,
    audio,
    audioHit: null,
  };
  // Aksi-aksi yang dipanggil tombol HUD (hud.js memanggilnya lewat state).
  state.eat = () => eatFood(state);
  state.heal = () => useMedicine(state);
  state.doCraft = (id) => {
    const msg = craft(state, id);
    if (id === 'boat' && state.flags.boatBuilt) placeBoat(state);
    if (id === 'flag' && state.flags.flagBuilt) placeFlag(state);
    if (msg.includes('selesai') || msg.includes('BERKIBAR')) audio.craft();
    return msg;
  };
  state.doBuild = (id) => {
    const msg = build(state, id);
    if (msg.includes('dibangun')) audio.build();
    return msg;
  };
  state.startAssault = () => {
    if (!state.flags.flagBuilt || state.flags.assault) return 'Butuh Bendera Hitam dulu.';
    state.flags.assault = true;
    state.galleon = { x: GALLEON.x, y: GALLEON.y, hp: GALLEON.hp, radius: GALLEON.radius };
    spawnGalleonGuards(state);
    state.log.push('🏴‍☠️ SERBU GALLEON! Rebut kapalnya, Jaka!');
    return 'SERBU! Rebut galleon Lanun!';
  };
  return state;
}

function placeBoat(state) {
  const shore = nearestShorePoint(state.player.x, state.player.y);
  state.structures.push({ id: 'boat-1', kind: 'boat', x: shore.x, y: shore.y, hp: 200, maxHp: 200, lit: false, triggered: false });
}

function placeFlag(state) {
  const boat = state.structures.find((s) => s.kind === 'boat');
  const x = boat ? boat.x : CAMP.x;
  const y = boat ? boat.y - 6 : CAMP.y;
  state.structures.push({ id: 'flag-1', kind: 'flag', x, y, hp: 40, maxHp: 40, lit: false, triggered: false });
}

let state = createState(seed);
if (shotParam) {
  applyShot(state, shotParam);
  state.screen = 'playing';
}
window.__run = state;

function restart() {
  state = createState(seed);
  if (shotParam) {
    applyShot(state, shotParam);
    state.screen = 'playing';
  }
  window.__run = state;
}

function update(dt) {
  if (state.requestRestart) {
    state.requestRestart = false;
    restart();
    return;
  }
  // Klik menu (judul / jeda / menang / kalah) harus jalan walau simulasi berhenti.
  const menuClick = input.consumeClick();
  if (state.screen !== 'playing') {
    if (menuClick) clickButtons(state, menuClick.x, menuClick.y);
    if (state.screen === 'title' && (input.consumePressed(' ') || input.consumePressed('enter'))) {
      state.screen = 'playing';
      audio.ensure();
    }
    if (state.screen === 'paused' && (input.consumePressed('p') || input.consumePressed('escape'))) {
      state.screen = 'playing';
    }
    if (state.screen === 'paused' && input.consumePressed('m')) audio.toggleMute();
    return;
  }
  if (state.shotMode) return;
  state.elapsed += dt;
  state.phaseInfo = phaseAt(state.elapsed);
  const phase = state.phaseInfo.phase;

  // Pergantian fase.
  if (phase !== state.prevPhase) {
    if (phase === 'night') {
      const count = lanunCountTonight(state.day);
      spawnLanun(state, count);
      state.spawnedTonight = true;
      state.log.push(`🌙 MALAM ${state.day} — ${count} Lanun menyerang dari laut!`);
      audio.night();
    }
    if (phase === 'dawn' && state.prevPhase === 'night') {
      state.nightsSurvived += 1;
      state.day += 1;
      state.log.push(`☀️ Fajar Hari ${state.day} — ${state.nightsSurvived} malam dilewati!`);
      if (state.nightsSurvived >= NIGHTS_TO_WIN && !state.flags.boatBuilt) {
        state.log.push('5 malam dilewati! Bangun PERAHU di panel Craft.');
      }
    }
    state.prevPhase = phase;
  }

  // Gerak pemain.
  const axis = input.axis();
  state.moving = axis.x !== 0 || axis.y !== 0;
  if (state.moving) {
    const inWater = isWater(state.player.x, state.player.y);
    const speed = PLAYER.speed * (inWater ? 0.62 : 1);
    state.player.x = clamp(state.player.x + axis.x * speed * dt, 24, WORLD_W - 24);
    state.player.y = clamp(state.player.y + axis.y * speed * dt, 24, WORLD_H - 24);
    state.player.facing = Math.atan2(axis.y, axis.x);
  }

  // Lapar & regen.
  state.player.hunger = Math.max(0, state.player.hunger - PLAYER.hungerPerSecond * dt);
  if (state.player.hunger <= 0) {
    state.player.hp -= PLAYER.starveDamagePerSecond * dt;
    if (Math.floor(state.elapsed * 2) !== Math.floor((state.elapsed - dt) * 2)) {
      state.log.push('Jaka kelaparan! Makan buah/ikan segera!');
    }
  }
  const nearHut = state.structures.some((s) => s.kind === 'hut' && s.hp > 0 && dist(state.player.x, state.player.y, s.x, s.y) < 110);
  if (nearHut && state.player.hp > 0) state.player.hp = Math.min(100, state.player.hp + PLAYER.hutRegenPerSecond * dt);

  // Cooldown & ayunan.
  state.player.attackCd = Math.max(0, state.player.attackCd - dt);
  state.player.swing = Math.max(0, state.player.swing - dt);

  // Input aksi.
  if (input.consumePressed('e')) {
    const node = nearestNode(state);
    const result = gatherHit(state, node);
    if (result) {
      state.toast = result.text;
      state.toastTimer = 1.6;
      if (result.done) {
        audio.pickup();
        state.floaters.push({ x: state.player.x, y: state.player.y - 40, text: result.text.split('! ')[1] ?? '+bahan', color: '#ffd23e', life: 1.1 });
      } else audio.chop();
    }
  }
  if (input.consumePressed(' ')) doAttack();
  if (input.consumePressed('c')) {
    state.ui.craftOpen = !state.ui.craftOpen;
    state.ui.buildOpen = false;
  }
  if (input.consumePressed('b')) {
    state.ui.buildOpen = !state.ui.buildOpen;
    state.ui.craftOpen = false;
  }
  if (input.consumePressed('p') || input.consumePressed('escape')) state.screen = 'paused';
  if (input.consumePressed('m')) audio.toggleMute();

  const click = menuClick;
  if (click) {
    const handled = clickButtons(state, click.x, click.y);
    if (!handled && state.screen === 'playing') {
      const wx = click.x + state.camera.x;
      const wy = click.y + state.camera.y;
      state.player.facing = Math.atan2(wy - state.player.y, wx - state.player.x);
      doAttack();
    }
  }

  updateNodes(state, dt);
  updateLanun(state, dt);
  removeDestroyed(state);
  updateWeather(state, dt);

  // Floater.
  for (const f of state.floaters) {
    f.life -= dt;
    f.y -= 22 * dt;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);

  if (state.toastTimer > 0) {
    state.toastTimer -= dt;
    if (state.toastTimer <= 0) state.toast = '';
  }

  // Suara sekali per frame.
  if (state.audioHit === 'hit') audio.hit();
  else if (state.audioHit === 'swing') audio.chop();
  else if (state.audioHit === 'player') audio.hurt();
  state.audioHit = null;

  // Kamera mengikuti pemain.
  state.camera.x = clamp(state.player.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
  state.camera.y = clamp(state.player.y - VIEW_H / 2, 0, WORLD_H - VIEW_H);

  // Menang / kalah.
  if (state.flags.won) {
    state.screen = 'won';
    audio.win();
  } else if (state.player.hp <= 0) {
    state.player.hp = 0;
    state.flags.lost = true;
    state.loseReason = state.player.hunger <= 0
      ? 'Jaka kelaparan di Pulau Run… Makanlah sebelum lapar habis.'
      : 'Jaka gugur diserang Lanun… Bangun api & pagar untuk melindungimu.';
    state.screen = 'lost';
    audio.lose();
  }
}

function doAttack() {
  const result = tryAttack(state);
  if (result && result.hits === 0) state.audioHit = 'swing';
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawGame(ctx, state);
  drawHud(ctx, state);
  window.__run = state;
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
