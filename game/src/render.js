// render.js — semua gambar digambar langsung di canvas: laut, pantai, hutan,
// kamp, Jaka, Lanun, galleon, api, hujan, gelap malam, dan minimap.
// Tidak ada gambar eksternal: seni murni kode.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, ISLAND, PALETTE, GALLEON, FIRE_LIGHT_RADIUS } from './config.js';
import { darknessAt } from './daynight.js';
import { clamp, lerp } from './random.js';

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawGame(ctx, state) {
  const cam = state.camera;
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  // Langit-laut latar (di luar dunia).
  ctx.fillStyle = PALETTE.seaDeep;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.translate(-cam.x, -cam.y);
  drawSea(ctx, state);
  drawIsland(ctx, state);
  drawNodes(ctx, state);
  drawStructures(ctx, state);
  drawGalleon(ctx, state);
  drawLanun(ctx, state);
  drawPlayer(ctx, state);
  drawFloaters(ctx, state);
  ctx.restore();
  drawNight(ctx, state);
  drawRain(ctx, state);
  drawMinimap(ctx, state);
}

function drawSea(ctx, state) {
  ctx.fillStyle = PALETTE.sea;
  ctx.fillRect(state.camera.x - 40, state.camera.y - 40, VIEW_W + 80, VIEW_H + 80);
  // Ombak: cincin elips bergerak di sekitar pulau.
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  for (const w of state.world.waves) {
    const r = w.r + Math.sin(state.elapsed * w.speed + w.phase) * 0.02;
    ctx.beginPath();
    ctx.ellipse(ISLAND.x, ISLAND.y, ISLAND.sandRx * r, ISLAND.sandRy * r, 0, w.a, w.a + 0.9);
    ctx.stroke();
  }
  // Karang di laut dangkal.
  ctx.fillStyle = 'rgba(20, 90, 100, 0.5)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.3;
    ellipse(ctx, ISLAND.x + Math.cos(a) * ISLAND.sandRx * 1.25, ISLAND.y + Math.sin(a) * ISLAND.sandRy * 1.25, 26, 14);
  }
}

function drawIsland(ctx, state) {
  // Pasir.
  ctx.fillStyle = PALETTE.sand;
  ellipse(ctx, ISLAND.x, ISLAND.y, ISLAND.sandRx, ISLAND.sandRy);
  // Garis pantai basah.
  ctx.strokeStyle = PALETTE.sandWet;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(ISLAND.x, ISLAND.y, ISLAND.sandRx - 8, ISLAND.sandRy - 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Rumput.
  ctx.fillStyle = PALETTE.grass;
  ellipse(ctx, ISLAND.x, ISLAND.y, ISLAND.grassRx, ISLAND.grassRy);
  // Petak hutan gelap.
  ctx.fillStyle = PALETTE.forest;
  ellipse(ctx, ISLAND.x - 320, ISLAND.y - 140, 260, 160);
  ellipse(ctx, ISLAND.x + 330, ISLAND.y + 120, 240, 150);
  // Bunga & rumput liar.
  for (const f of state.world.flowers) {
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const r of state.world.rocksDecor) {
    ctx.fillStyle = PALETTE.rock;
    ellipse(ctx, r.x, r.y, 14 * r.s, 9 * r.s);
    ctx.fillStyle = PALETTE.rockDark;
    ellipse(ctx, r.x - 3, r.y + 2, 8 * r.s, 5 * r.s);
  }
  // Pohon kelapa dekoratif.
  for (const p of state.world.palms) {
    drawPalm(ctx, p.x, p.y, p.s, state.elapsed + p.sway);
  }
  // Tanda kamp: lingkaran tanah + bendera kecil.
  ctx.fillStyle = 'rgba(120, 72, 20, 0.35)';
  ellipse(ctx, 1200, 980, 150, 95);
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⛺ KAMP JAKA', 1200, 880);
}

function drawPalm(ctx, x, y, s, t) {
  const sway = Math.sin(t * 0.8) * 3;
  ctx.strokeStyle = PALETTE.trunk;
  ctx.lineWidth = 6 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 6 * s, y - 26 * s, x + 10 * s + sway, y - 44 * s);
  ctx.stroke();
  ctx.fillStyle = PALETTE.leaf;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.ellipse(x + 10 * s + sway + Math.cos(a) * 16 * s, y - 44 * s + Math.sin(a) * 9 * s, 17 * s, 5 * s, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.arc(x + 6 * s, y - 34 * s, 4 * s, 0, Math.PI * 2);
  ctx.arc(x + 14 * s, y - 30 * s, 4 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawNodes(ctx, state) {
  for (const n of state.world.nodes) {
    if (n.hp <= 0) {
      // Tunggul / bekas node yang sedang tumbuh kembali.
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.arc(n.x, n.y, 10, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    if (n.kind === 'tree') {
      drawPalm(ctx, n.x, n.y, 1.15, state.elapsed + n.sway);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🌴', n.x, n.y - 52);
    } else if (n.kind === 'rock') {
      ctx.fillStyle = PALETTE.rock;
      ellipse(ctx, n.x, n.y, 20, 14);
      ctx.fillStyle = PALETTE.rockDark;
      ellipse(ctx, n.x - 5, n.y + 3, 10, 6);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🪨', n.x, n.y - 18);
    } else if (n.kind === 'bush') {
      ctx.fillStyle = PALETTE.leafDark;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff6b5e';
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(n.x + Math.cos(a) * 9, n.y + Math.sin(a) * 7, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🍒', n.x, n.y - 22);
    } else if (n.kind === 'bamboo') {
      ctx.strokeStyle = '#7fc94f';
      ctx.lineWidth = 6;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(n.x + i * 9, n.y + 8);
        ctx.lineTo(n.x + i * 9 + 3, n.y - 34);
        ctx.stroke();
      }
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🎋', n.x, n.y - 38);
    } else if (n.kind === 'fish') {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(n.x, n.y, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4fc3e8';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🐟', n.x, n.y + 6);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText('ikan', n.x, n.y - 26);
    }
    // Sisa HP node.
    if (n.hp < n.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(n.x - 14, n.y + 16, 28, 5);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(n.x - 13, n.y + 17, 26 * (n.hp / n.maxHp), 3);
    }
  }
}

function drawStructures(ctx, state) {
  for (const s of state.structures) {
    if (s.hp <= 0) continue;
    if (s.kind === 'fire') {
      const flick = Math.sin(state.elapsed * 9 + s.x) * 3;
      ctx.fillStyle = '#5a4632';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.fire;
      ctx.beginPath();
      ctx.moveTo(s.x - 12, s.y + 6);
      ctx.quadraticCurveTo(s.x - 6, s.y - 22 - flick, s.x, s.y - 10);
      ctx.quadraticCurveTo(s.x + 6, s.y - 22 - flick, s.x + 12, s.y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.fireCore;
      ctx.beginPath();
      ctx.moveTo(s.x - 6, s.y + 6);
      ctx.quadraticCurveTo(s.x, s.y - 12 - flick, s.x + 6, s.y + 6);
      ctx.closePath();
      ctx.fill();
      // Lingkaran cahaya.
      const g = ctx.createRadialGradient(s.x, s.y, 10, s.x, s.y, FIRE_LIGHT_RADIUS);
      g.addColorStop(0, 'rgba(255, 180, 60, 0.20)');
      g.addColorStop(1, 'rgba(255, 180, 60, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(s.x, s.y, FIRE_LIGHT_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🔥 api unggun', s.x, s.y + 30);
    } else if (s.kind === 'hut') {
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(s.x - 26, s.y - 8, 52, 30);
      ctx.fillStyle = '#c98a4b';
      ctx.beginPath();
      ctx.moveTo(s.x - 32, s.y - 8);
      ctx.lineTo(s.x, s.y - 34);
      ctx.lineTo(s.x + 32, s.y - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3a2410';
      ctx.fillRect(s.x - 8, s.y + 4, 16, 18);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🛖 gubuk', s.x, s.y + 38);
    } else if (s.kind === 'fence') {
      ctx.strokeStyle = '#b07a35';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(s.x - 20, s.y - 8);
      ctx.lineTo(s.x + 20, s.y - 8);
      ctx.moveTo(s.x - 20, s.y + 6);
      ctx.lineTo(s.x + 20, s.y + 6);
      ctx.stroke();
      ctx.strokeStyle = '#7a4a26';
      ctx.lineWidth = 4;
      for (const dx of [-20, 0, 20]) {
        ctx.beginPath();
        ctx.moveTo(s.x + dx, s.y - 14);
        ctx.lineTo(s.x + dx, s.y + 12);
        ctx.stroke();
      }
    } else if (s.kind === 'trap') {
      ctx.strokeStyle = s.triggered ? '#666' : '#ffd23e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s.x - 10, s.y - 10);
      ctx.lineTo(s.x + 10, s.y + 10);
      ctx.moveTo(s.x + 10, s.y - 10);
      ctx.lineTo(s.x - 10, s.y + 10);
      ctx.stroke();
    } else if (s.kind === 'boat') {
      drawBoat(ctx, s.x, s.y, 1, state.flags.flagBuilt);
    } else if (s.kind === 'flag') {
      ctx.strokeStyle = '#3a2410';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y + 10);
      ctx.lineTo(s.x, s.y - 34);
      ctx.stroke();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - 34);
      ctx.lineTo(s.x + 26, s.y - 26);
      ctx.lineTo(s.x, s.y - 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText('💀', s.x + 10, s.y - 24);
    }
    // HP bar struktur yang rusak.
    if (s.hp < s.maxHp && s.kind !== 'fire') {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(s.x - 18, s.y - 44, 36, 5);
      ctx.fillStyle = '#e5484d';
      ctx.fillRect(s.x - 17, s.y - 43, 34 * (s.hp / s.maxHp), 3);
    }
  }
}

function drawBoat(ctx, x, y, scale, blackFlag) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#7a4a26';
  ctx.beginPath();
  ctx.moveTo(-42, 0);
  ctx.lineTo(42, 0);
  ctx.lineTo(30, 16);
  ctx.lineTo(-30, 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a3410';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -44);
  ctx.stroke();
  ctx.fillStyle = blackFlag ? '#141414' : '#fff8e6';
  ctx.beginPath();
  ctx.moveTo(0, -44);
  ctx.lineTo(30, -32);
  ctx.lineTo(0, -20);
  ctx.closePath();
  ctx.fill();
  if (blackFlag) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('💀', 12, -28);
  }
  ctx.restore();
}

function drawGalleon(ctx, state) {
  if (!state.flags.assault && !state.flags.won) return;
  const g = state.galleon;
  ctx.save();
  ctx.translate(g.x, g.y + Math.sin(state.elapsed * 1.2) * 3);
  ctx.fillStyle = '#4a2c14';
  ctx.beginPath();
  ctx.moveTo(-95, -10);
  ctx.lineTo(95, -10);
  ctx.lineTo(70, 26);
  ctx.lineTo(-70, 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2c1a08';
  ctx.lineWidth = 4;
  for (const mx of [-40, 20]) {
    ctx.beginPath();
    ctx.moveTo(mx, -10);
    ctx.lineTo(mx, -78);
    ctx.stroke();
  }
  ctx.fillStyle = '#141414';
  ctx.beginPath();
  ctx.moveTo(-40, -78);
  ctx.lineTo(-4, -52);
  ctx.lineTo(-40, -26);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(20, -78);
  ctx.lineTo(56, -52);
  ctx.lineTo(20, -26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('💀', -22, -52);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('GALLEON LANUN', 0, 44);
  if (g.hp > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(-60, 52, 120, 10);
    ctx.fillStyle = '#e5484d';
    ctx.fillRect(-59, 53, 118 * clamp(g.hp / GALLEON.hp, 0, 1), 8);
  }
  ctx.restore();
}

function drawLanun(ctx, state) {
  for (const l of state.lanun) {
    if (l.hp <= 0) continue;
    const bob = l.moving ? Math.sin(state.elapsed * 10 + l.wobble) * 2 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(l.x, l.y + 14, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Badan: baju gelap + bandana merah = mudah dibedakan dari Jaka.
    ctx.fillStyle = '#3a2b2b';
    ctx.beginPath();
    ctx.arc(l.x, l.y + bob, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(l.x, l.y - 16 + bob, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(l.x - 10, l.y - 26 + bob, 20, 6);
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(l.x - 3.5, l.y - 16 + bob, 1.8, 0, Math.PI * 2);
    ctx.arc(l.x + 3.5, l.y - 16 + bob, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Golok.
    ctx.strokeStyle = '#cfd6dd';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(l.x + 12, l.y + 2 + bob);
    ctx.lineTo(l.x + 24, l.y - 10 + bob);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏴‍☠️ Lanun', l.x, l.y - 32 + bob);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(l.x - 14, l.y - 42 + bob, 28, 4);
    ctx.fillStyle = '#e5484d';
    ctx.fillRect(l.x - 13, l.y - 41 + bob, 26 * clamp(l.hp / l.maxHp, 0, 1), 2);
  }
}

function drawPlayer(ctx, state) {
  const p = state.player;
  const bob = state.moving ? Math.sin(state.elapsed * 12) * 2 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 15, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ayunan tombak.
  if (p.swing > 0) {
    ctx.strokeStyle = 'rgba(255, 210, 62, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 44, p.facing - 1.1, p.facing + 1.1);
    ctx.stroke();
  }
  // Badan Jaka: baju teal + ikat kepala merah.
  ctx.fillStyle = '#0e7c7b';
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 17 + bob, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(p.x - 11, p.y - 27 + bob, 22, 6);
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(p.x - 4, p.y - 17 + bob, 2, 0, Math.PI * 2);
  ctx.arc(p.x + 4, p.y - 17 + bob, 2, 0, Math.PI * 2);
  ctx.fill();
  if (p.hasSpear) {
    const sx = p.x + Math.cos(p.facing) * 22;
    const sy = p.y + Math.sin(p.facing) * 22 + bob;
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(p.x - Math.cos(p.facing) * 14, p.y - Math.sin(p.facing) * 14 + bob);
    ctx.lineTo(sx, sy);
    ctx.stroke();
    ctx.fillStyle = '#cfd6dd';
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(p.facing) * 12, sy + Math.sin(p.facing) * 12);
    ctx.lineTo(sx + Math.cos(p.facing + 2.5) * 6, sy + Math.sin(p.facing + 2.5) * 6);
    ctx.lineTo(sx + Math.cos(p.facing - 2.5) * 6, sy + Math.sin(p.facing - 2.5) * 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Jaka', p.x, p.y - 34 + bob);
  // Arah hadap.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.arc(p.x + Math.cos(p.facing) * 20, p.y + Math.sin(p.facing) * 20 + bob, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawFloaters(ctx, state) {
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawNight(ctx, state) {
  const dark = darknessAt(state.elapsed);
  if (dark <= 0.1) return;
  ctx.fillStyle = `rgba(6, 8, 30, ${dark * 0.72})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Cahaya api menembus gelap.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of state.structures) {
    if (s.kind !== 'fire' || s.hp <= 0) continue;
    const sx = s.x - state.camera.x;
    const sy = s.y - state.camera.y;
    const g = ctx.createRadialGradient(sx, sy, 10, sx, sy, FIRE_LIGHT_RADIUS);
    g.addColorStop(0, 'rgba(255, 170, 60, 0.28)');
    g.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, FIRE_LIGHT_RADIUS, 0, Math.PI * 2);
    ctx.fill();
  }
  const px = state.player.x - state.camera.x;
  const py = state.player.y - state.camera.y;
  const pg = ctx.createRadialGradient(px, py, 10, px, py, 120);
  pg.addColorStop(0, 'rgba(255, 220, 150, 0.14)');
  pg.addColorStop(1, 'rgba(255, 220, 150, 0)');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.arc(px, py, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Label malam.
  if (state.phaseInfo.phase === 'night') {
    ctx.fillStyle = 'rgba(255, 210, 62, 0.9)';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🌙 MALAM — Lanun menyerang dari laut!', 16, 132);
  }
}

function drawRain(ctx, state) {
  const drops = state.weather.drops;
  if (!drops || drops.length === 0 || state.weather.rain < 0.05) return;
  ctx.strokeStyle = `rgba(180, 220, 255, ${0.35 * state.weather.rain})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const d of drops) {
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - 4, d.y + 14);
  }
  ctx.stroke();
  ctx.fillStyle = `rgba(180, 220, 255, ${0.8 * state.weather.rain})`;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌧 Hujan tropis', 16, 156);
}

function drawMinimap(ctx, state) {
  const mx = VIEW_W - 118;
  const my = 122;
  const mw = 102;
  const mh = 76;
  ctx.fillStyle = 'rgba(10, 30, 44, 0.85)';
  ctx.beginPath();
  ctx.roundRect(mx - 6, my - 6, mw + 12, mh + 24, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
  const sx = mw / WORLD_W;
  const sy = mh / WORLD_H;
  ctx.fillStyle = PALETTE.sea;
  ctx.fillRect(mx, my, mw, mh);
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath();
  ctx.ellipse(mx + ISLAND.x * sx, my + ISLAND.y * sy, ISLAND.sandRx * sx, ISLAND.sandRy * sy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.grass;
  ctx.beginPath();
  ctx.ellipse(mx + ISLAND.x * sx, my + ISLAND.y * sy, ISLAND.grassRx * sx, ISLAND.grassRy * sy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(mx + state.player.x * sx, my + state.player.y * sy, 3, 0, Math.PI * 2);
  ctx.fill();
  for (const l of state.lanun) {
    ctx.fillStyle = '#ff5a4e';
    ctx.beginPath();
    ctx.arc(mx + l.x * sx, my + l.y * sy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.flags.assault) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('💀', mx + state.galleon.x * sx, my + state.galleon.y * sy);
  }
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PETA PULAU RUN', mx + mw / 2, my + mh + 10);
}
