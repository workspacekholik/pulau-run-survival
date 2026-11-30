// threats.js — Lanun, perompak laut yang menyerang tiap malam dari arah laut.
// Api mengusir mereka; pagar menahan mereka; perangkap melukai mereka.

import { LANUN, CAMP, WORLD_W, WORLD_H, ISLAND } from './config.js';
import { makeRng, dist, clamp } from './random.js';
import { nearestFire } from './build.js';

export function spawnLanun(state, count) {
  const rng = makeRng(state.seed * 31 + state.day * 101 + state.lanunSpawned * 7 + 5);
  for (let i = 0; i < count; i++) {
    const a = rng.float(0, Math.PI * 2);
    const x = clamp(ISLAND.x + Math.cos(a) * (ISLAND.sandRx + rng.float(60, 220)), 60, WORLD_W - 60);
    const y = clamp(ISLAND.y + Math.sin(a) * (ISLAND.sandRy + rng.float(60, 220)), 60, WORLD_H - 60);
    state.lanun.push({
      id: `lanun-${state.lanunSpawned++}`,
      x, y,
      hp: LANUN.hp + (state.day - 1) * LANUN.nightBonusHp,
      maxHp: LANUN.hp + (state.day - 1) * LANUN.nightBonusHp,
      state: 'approach',
      attackCd: 0,
      targetKind: 'player',
      speed: LANUN.speed + rng.float(-8, 12),
      wobble: rng.float(0, Math.PI * 2),
    });
  }
}

export function updateLanun(state, dt) {
  const player = state.player;
  for (const l of state.lanun) {
    if (l.hp <= 0) continue;
    l.attackCd -= dt;
    l.wobble += dt * 2;
    // Api unggun mengusir: Lanun menjaga jarak dari api yang menyala.
    const { fire, dist: fireDist } = nearestFire(state, l.x, l.y);
    let tx = player.x;
    let ty = player.y;
    let fleeing = false;
    if (fire && fireDist < LANUN.fireRepelRadius) {
      fleeing = true;
      tx = l.x + (l.x - fire.x);
      ty = l.y + (l.y - fire.y);
    } else {
      // Pilih target terdekat: pemain, atau struktur kamp.
      let bestD = dist(l.x, l.y, player.x, player.y);
      let target = { kind: 'player', x: player.x, y: player.y, ref: null };
      for (const s of state.structures) {
        if (s.hp <= 0) continue;
        const d = dist(l.x, l.y, s.x, s.y);
        if (d < bestD) {
          bestD = d;
          target = { kind: 'structure', x: s.x, y: s.y, ref: s };
        }
      }
      tx = target.x;
      ty = target.y;
      l.targetKind = target.kind;
      l.targetRef = target.ref;
    }
    const d = dist(l.x, l.y, tx, ty);
    const reach = l.targetKind === 'player' ? LANUN.attackRange : LANUN.attackRange + 14;
    if (d > reach) {
      const wob = Math.sin(l.wobble) * 0.35;
      const ang = Math.atan2(ty - l.y, tx - l.x) + wob;
      l.x += Math.cos(ang) * l.speed * dt;
      l.y += Math.sin(ang) * l.speed * dt;
      l.moving = true;
    } else {
      l.moving = false;
      if (l.attackCd <= 0 && !fleeing) {
        l.attackCd = LANUN.attackCooldown;
        if (l.targetKind === 'player') {
          player.hp -= LANUN.damage;
          state.floaters.push({ x: player.x, y: player.y - 24, text: `-${LANUN.damage}`, color: '#ff5a4e', life: 0.9 });
          state.audioHit = 'player';
        } else if (l.targetRef) {
          l.targetRef.hp -= LANUN.damage;
          state.floaters.push({ x: l.targetRef.x, y: l.targetRef.y - 20, text: `-${LANUN.damage}`, color: '#ffb347', life: 0.9 });
          if (l.targetRef.hp <= 0) state.log.push(`${nameOf(l.targetRef)} hancur diserang Lanun!`);
        }
      }
    }
    // Perangkap: Lanun yang menginjaknya kena damage sekali.
    for (const s of state.structures) {
      if (s.kind === 'trap' && s.hp > 0 && !s.triggered && dist(l.x, l.y, s.x, s.y) < 30) {
        s.triggered = true;
        s.hp = 0;
        l.hp -= 26;
        state.floaters.push({ x: l.x, y: l.y - 24, text: 'JEBAKAN! -26', color: '#ffd23e', life: 1 });
        if (l.hp <= 0) state.stats.killed += 1;
      }
    }
  }
  state.lanun = state.lanun.filter((l) => l.hp > 0);
}

export function nameOf(structure) {
  return { fire: 'Api unggun', hut: 'Gubuk', fence: 'Pagar', trap: 'Perangkap', boat: 'Perahu', flag: 'Bendera hitam' }[structure.kind] ?? 'Bangunan';
}

export function lanunCountTonight(day) {
  return 2 + day;
}
