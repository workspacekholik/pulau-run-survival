// hud.js — semua antarmuka di atas canvas: bar health/lapar, inventory,
// banner misi bajak laut, panel Craft & Bangun, tombol aksi, layar judul/menang/kalah.
// Tombol digambar di canvas dan didaftarkan ke daftar klik tiap frame.

import { VIEW_W, VIEW_H, PALETTE, RESOURCE_LABELS, RESOURCE_COLORS, missionText } from './config.js';
import { phaseLabel, secondsLeftInPhase } from './daynight.js';
import { craftableRecipes } from './craft.js';
import { buildableList } from './build.js';
import { gatherPrompt } from './gather.js';
import { costText } from './inventory.js';

let buttons = [];

export function clearButtons() {
  buttons = [];
}

export function registerButton(id, x, y, w, h, onClick, enabled = true) {
  buttons.push({ id, x, y, w, h, onClick, enabled });
}

// Mengembalikan true bila klik mengenai tombol (dan menjalankannya).
export function clickButtons(state, x, y) {
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (!b.enabled) continue;
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      b.onClick(state);
      return true;
    }
  }
  return false;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawButton(ctx, id, label, x, y, w, h, opts = {}) {
  const { enabled = true, accent = false, small = false } = opts;
  ctx.fillStyle = enabled ? (accent ? '#c98a1b' : 'rgba(30, 64, 56, 0.92)') : 'rgba(60, 60, 60, 0.75)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = accent ? PALETTE.gold : PALETTE.hudEdge;
  ctx.lineWidth = accent ? 2.5 : 1.5;
  ctx.stroke();
  ctx.fillStyle = enabled ? PALETTE.text : '#9a9a9a';
  ctx.font = `bold ${small ? 13 : 15}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  registerButton(id, x, y, w, h, opts.onClick ?? (() => {}), enabled);
}

function drawBar(ctx, x, y, w, h, frac, fill, label, valueText) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) {
    roundRect(ctx, x + 2, y + 2, Math.max(4, (w - 4) * frac), h - 4, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 1);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w - 8, y + h / 2 + 1);
}

export function drawHud(ctx, state) {
  clearButtons();
  const p = state.player;
  // ---- Bar atas: hari, fase, health, lapar, resource ----
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, 10, 8, VIEW_W - 20, 64, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(`🏝️ PULAU RUN`, 24, 28);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 15px system-ui, sans-serif';
  const phase = state.phaseInfo.phase;
  ctx.fillText(`Hari ${state.day} · ${phaseLabel(phase)} · ${Math.ceil(secondsLeftInPhase(state.elapsed))} dtk`, 24, 52);
  drawBar(ctx, 300, 16, 220, 20, p.hp / 100, '#e5484d', '❤ Health', `${Math.max(0, Math.ceil(p.hp))}`);
  drawBar(ctx, 300, 42, 220, 20, p.hunger / 100, '#ff9d2e', '🍖 Lapar', `${Math.max(0, Math.ceil(p.hunger))}`);
  // Inventory kecil.
  const inv = state.inv;
  const keys = ['wood', 'stone', 'food', 'fish', 'bamboo', 'med'];
  let ix = 540;
  ctx.font = 'bold 13px system-ui, sans-serif';
  for (const k of keys) {
    ctx.fillStyle = RESOURCE_COLORS[k];
    ctx.beginPath();
    ctx.arc(ix + 8, 30, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.fillText(`${inv[k] ?? 0}`, ix + 19, 30);
    ctx.fillStyle = '#cfe8d8';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(RESOURCE_LABELS[k], ix + 2, 52);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ix += k === 'bamboo' ? 78 : 68;
  }
  // Tombol kanan atas.
  drawButton(ctx, 'pause', state.screen === 'paused' ? '▶ Lanjut' : '⏸ Jeda', 1010, 16, 84, 22, { small: true, onClick: (s) => { s.screen = s.screen === 'paused' ? 'playing' : 'paused'; } });
  drawButton(ctx, 'mute', state.audio.muted ? '🔇 Suara' : '🔊 Suara', 1100, 16, 84, 22, { small: true, onClick: (s) => { s.audio.toggleMute(); } });
  drawButton(ctx, 'restart', '↻ Ulang', 1190, 16, 74, 22, { small: true, onClick: (s) => { s.requestRestart = true; } });
  ctx.fillStyle = '#cfe8d8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(state.player.hasSpear ? '⚔ Tombak siap' : '✋ Belum ada tombak — craft di panel Craft', 1264, 60);

  // ---- Banner misi (selalu terbaca, pembeda bajak laut) ----
  ctx.fillStyle = 'rgba(10, 30, 44, 0.82)';
  roundRect(ctx, 300, 80, 680, 34, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(missionText(state.day, state.nightsSurvived, state.flags.boatBuilt, state.flags.flagBuilt), 640, 98);
  if (state.flags.assault && state.galleon.hp > 0) {
    ctx.fillStyle = 'rgba(120, 10, 10, 0.9)';
    roundRect(ctx, 380, 120, 520, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`🏴‍☠️ SERBU GALLEON! HP kapal: ${Math.max(0, state.galleon.hp)}/150`, 640, 136);
  }

  // ---- Log pesan ----
  ctx.textAlign = 'left';
  ctx.font = '13px system-ui, sans-serif';
  let ly = VIEW_H - 100;
  for (const msg of state.log.slice(-2)) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    const w = ctx.measureText(msg).width + 16;
    roundRect(ctx, 12, ly - 11, w, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#fff8e6';
    ctx.fillText(msg, 20, ly);
    ly += 24;
  }

  // ---- Prompt gather / arah ----
  const prompt = state.screen === 'playing' ? gatherPrompt(state) : null;
  if (prompt) {
    ctx.fillStyle = 'rgba(20, 42, 38, 0.9)';
    const w = ctx.measureText(prompt).width + 24;
    roundRect(ctx, VIEW_W / 2 - w / 2, VIEW_H - 150, w, 30, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(prompt, VIEW_W / 2, VIEW_H - 134);
  }

  // ---- Bar bawah: tombol aksi ----
  const by = VIEW_H - 52;
  drawButton(ctx, 'eat', `🍖 Makan (${inv.food + inv.fish})`, 12, by, 130, 38, { onClick: (s) => { s.toast = s.eat(); } });
  drawButton(ctx, 'heal', `💊 Obat (${inv.med})`, 150, by, 120, 38, { onClick: (s) => { s.toast = s.heal(); } });
  drawButton(ctx, 'craft', '🛠 Craft', 278, by, 100, 38, { accent: state.ui.craftOpen, onClick: (s) => { s.ui.craftOpen = !s.ui.craftOpen; s.ui.buildOpen = false; } });
  drawButton(ctx, 'build', '🏕 Bangun', 386, by, 110, 38, { accent: state.ui.buildOpen, onClick: (s) => { s.ui.buildOpen = !s.ui.buildOpen; s.ui.craftOpen = false; } });
  if (state.flags.flagBuilt && !state.flags.assault) {
    drawButton(ctx, 'assault', '🏴‍☠️ SERBU GALLEON!', 504, by, 190, 38, { accent: true, onClick: (s) => { s.startAssault(); } });
  }
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, 1010, by, 258, 38, 8);
  ctx.fill();
  ctx.fillStyle = '#e8f5e9';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD gerak · E kumpul · Spasi/klik serang', 1020, by + 14);
  ctx.fillText('C craft · B bangun · P jeda', 1020, by + 30);

  if (state.toast) {
    ctx.fillStyle = 'rgba(20,42,38,0.92)';
    const w = ctx.measureText(state.toast).width + 24;
    roundRect(ctx, VIEW_W / 2 - w / 2, 160, w, 30, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.toast, VIEW_W / 2, 176);
  }

  if (state.ui.craftOpen) drawCraftPanel(ctx, state);
  if (state.ui.buildOpen) drawBuildPanel(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'paused') drawPaused(ctx, state);
  if (state.screen === 'won') drawEndScreen(ctx, state, true);
  if (state.screen === 'lost') drawEndScreen(ctx, state, false);
}

function drawCraftPanel(ctx, state) {
  const x = 330;
  const y = 150;
  const w = 620;
  const rows = craftableRecipes(state);
  const h = 64 + rows.length * 62;
  ctx.fillStyle = 'rgba(12, 34, 30, 0.96)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🛠 CRAFT — Olah bahan jadi alat & kapal', x + 20, y + 32);
  drawButton(ctx, 'craft-close', '✕ Tutup', x + w - 96, y + 12, 80, 28, { small: true, onClick: (s) => { s.ui.craftOpen = false; } });
  let ry = y + 52;
  for (const r of rows) {
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    roundRect(ctx, x + 14, ry, w - 28, 52, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(r.name, x + 28, ry + 18);
    ctx.fillStyle = '#cfe8d8';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(r.desc, x + 28, ry + 38);
    ctx.fillStyle = r.locked ? '#ff9d9d' : '#ffd23e';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(r.locked ? r.lockedReason : r.costLabel, x + w - 140, ry + 18);
    ctx.textAlign = 'left';
    drawButton(ctx, `craft-${r.id}`, r.locked ? 'Terkunci' : 'Buat', x + w - 122, ry + 10, 96, 32, {
      enabled: !r.locked && r.can,
      accent: !r.locked && r.can,
      onClick: (s) => { s.toast = s.doCraft(r.id); },
    });
    ry += 62;
  }
}

function drawBuildPanel(ctx, state) {
  const x = 330;
  const y = 150;
  const w = 620;
  const rows = buildableList(state);
  const h = 64 + rows.length * 62;
  ctx.fillStyle = 'rgba(12, 34, 30, 0.96)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🏕 BANGUN — Bangun di sekitar kamp', x + 20, y + 32);
  drawButton(ctx, 'build-close', '✕ Tutup', x + w - 96, y + 12, 80, 28, { small: true, onClick: (s) => { s.ui.buildOpen = false; } });
  let ry = y + 52;
  for (const r of rows) {
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    roundRect(ctx, x + 14, ry, w - 28, 52, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(r.name, x + 28, ry + 18);
    ctx.fillStyle = '#cfe8d8';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(r.desc, x + 28, ry + 38);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(r.costLabel, x + w - 140, ry + 18);
    ctx.textAlign = 'left';
    drawButton(ctx, `build-${r.id}`, 'Bangun', x + w - 122, ry + 10, 96, 32, {
      enabled: r.can,
      accent: r.can,
      onClick: (s) => { s.toast = s.doBuild(r.id); },
    });
    ry += 62;
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(4, 26, 32, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🏝️ RUN ISLAND', VIEW_W / 2, 190);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Survive. Build. Turn Pirate.', VIEW_W / 2, 232);
  ctx.fillStyle = '#d7f5e3';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Jaka terdampar di Pulau Run, Kepulauan Banda. Kumpulkan kayu, batu, buah & bambu.', VIEW_W / 2, 280);
  ctx.fillText('Bangun api, gubuk & pagar. Bertahan 5 malam dari serangan Lanun.', VIEW_W / 2, 306);
  ctx.fillText('Lalu bangun perahu, kibarkan bendera hitam, dan REBUT GALLEON LANUN!', VIEW_W / 2, 332);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('WASD / panah gerak · E kumpul · Spasi / klik serang · C craft · B bangun · P jeda', VIEW_W / 2, 380);
  drawButton(ctx, 'start', '▶ MULAI BERTAHAN', VIEW_W / 2 - 130, 420, 260, 56, { accent: true, onClick: (s) => { s.screen = 'playing'; s.audio.ensure(); } });
  ctx.fillStyle = '#9fc3ae';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Misi: bertahan 5 malam → perahu → bendera hitam → jadi Kapten Bajak Laut.', VIEW_W / 2, 510);
}

function drawPaused(ctx, state) {
  ctx.fillStyle = 'rgba(4, 20, 26, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⏸ JEDA', VIEW_W / 2, 300);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`Hari ${state.day} · ${state.nightsSurvived} malam dilewati · ${state.stats.killed} Lanun dikalahkan`, VIEW_W / 2, 340);
  drawButton(ctx, 'resume', '▶ Lanjutkan', VIEW_W / 2 - 110, 380, 220, 50, { accent: true, onClick: (s) => { s.screen = 'playing'; } });
}

function drawEndScreen(ctx, state, won) {
  ctx.fillStyle = won ? 'rgba(10, 40, 20, 0.78)' : 'rgba(40, 8, 8, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(won ? '🏴‍☠️ KAPTEN BAJAK LAUT!' : '💀 JAKA GUGUR', VIEW_W / 2, 240);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(
    won
      ? 'Galleon Lanun direbut! Jaka berlayar dari Pulau Run sebagai Kapten Bajak Laut.'
      : state.loseReason || 'Pulau Run menelan Jaka…',
    VIEW_W / 2, 290,
  );
  ctx.fillStyle = '#d7f5e3';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`Bertahan ${state.nightsSurvived} malam · ${state.stats.gathered} kali gather · ${state.stats.built} bangunan · ${state.stats.killed} Lanun dikalahkan`, VIEW_W / 2, 330);
  drawButton(ctx, 'again', '↻ Main Lagi', VIEW_W / 2 - 110, 380, 220, 50, { accent: true, onClick: (s) => { s.requestRestart = true; } });
}
