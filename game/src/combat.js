// combat.js — serangan tombak Jaka (Spasi / klik), serangan ke galleon di endgame,
// dan hitung arah ayunan. Satu tempat untuk semua angka damage tempur.

import { PLAYER, GALLEON } from './config.js';
import { dist, angleTo } from './random.js';

export function tryAttack(state) {
  const player = state.player;
  if (player.attackCd > 0) return null;
  player.attackCd = PLAYER.attackCooldown;
  player.swing = 0.22;
  const dmg = player.hasSpear ? PLAYER.spearDamage : PLAYER.fistDamage;
  const range = PLAYER.attackRange + (player.hasSpear ? 14 : 0);
  let hits = 0;
  // Lanun dalam busur ayunan.
  for (const l of state.lanun) {
    if (l.hp <= 0) continue;
    const d = dist(player.x, player.y, l.x, l.y);
    if (d > range + 15) continue;
    const ang = angleTo(player.x, player.y, l.x, l.y);
    let diff = Math.abs(ang - player.facing);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff < PLAYER.attackArc || d < 30) {
      l.hp -= dmg;
      hits += 1;
      state.floaters.push({ x: l.x, y: l.y - 26, text: `-${dmg}`, color: '#ffd23e', life: 0.8 });
      if (l.hp <= 0) {
        state.stats.killed += 1;
        state.log.push('Lanun dikalahkan!');
      }
    }
  }
  // Galleon di endgame: bisa diserang saat dekat.
  if (state.flags.assault && state.galleon.hp > 0) {
    const d = dist(player.x, player.y, state.galleon.x, state.galleon.y);
    if (d < GALLEON.radius + range) {
      state.galleon.hp -= dmg;
      hits += 1;
      state.floaters.push({ x: state.galleon.x, y: state.galleon.y - 60, text: `-${dmg} GALLEON`, color: '#ffd23e', life: 0.9 });
      if (state.galleon.hp <= 0) state.flags.won = true;
    }
  }
  state.audioHit = hits > 0 ? 'hit' : 'swing';
  return { damage: dmg, hits };
}

// Lanun galleon yang menjaga kapal saat penyerbuan akhir.
export function spawnGalleonGuards(state) {
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    state.lanun.push({
      id: `guard-${i}`,
      x: state.galleon.x + Math.cos(a) * 110,
      y: state.galleon.y + Math.sin(a) * 110,
      hp: 40, maxHp: 40, state: 'guard', attackCd: 0,
      targetKind: 'player', speed: 92, wobble: a,
    });
  }
}
