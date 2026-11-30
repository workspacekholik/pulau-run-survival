// gather.js — mengambil dari dunia: tebang pohon, pecah batu, petik buah,
// potong bambu, pancing ikan. Node yang habis tumbuh kembali setelah jeda.

import { PLAYER } from './config.js';
import { dist } from './random.js';

export const GATHER_YIELD = {
  tree: { wood: 2 },
  rock: { stone: 2 },
  bush: { food: 2 },
  bamboo: { bamboo: 2 },
  fish: { fish: 1, food: 1 },
};

export const GATHER_VERB = {
  tree: 'Menebang',
  rock: 'Memecah',
  bush: 'Memetik',
  bamboo: 'Memotong',
  fish: 'Memancing',
};

export const NODE_LABEL = {
  tree: 'Pohon Kelapa',
  rock: 'Batu Karang',
  bush: 'Semak Buah',
  bamboo: 'Rumpun Bambu',
  fish: 'Spot Ikan',
};

export function nearestNode(state, maxDist = PLAYER.gatherRange) {
  let best = null;
  let bestD = maxDist;
  for (const node of state.world.nodes) {
    if (node.hp <= 0) continue;
    const d = dist(state.player.x, state.player.y, node.x, node.y);
    if (d < bestD) {
      bestD = d;
      best = node;
    }
  }
  return best;
}

// Satu pukulan gather. Mengembalikan hasil (atau null bila tidak ada node dekat).
export function gatherHit(state, node) {
  if (!node || node.hp <= 0) return null;
  node.hp -= 1;
  state.stats.gathered += 1;
  const done = node.hp <= 0;
  if (done) {
    const yieldMap = GATHER_YIELD[node.kind];
    for (const [key, amount] of Object.entries(yieldMap)) {
      state.inv[key] = (state.inv[key] ?? 0) + amount;
    }
    node.respawn = 25;
    const parts = Object.entries(yieldMap).map(([k, v]) => `+${v} ${k}`).join(', ');
    return { done: true, text: `${NODE_LABEL[node.kind]} habis! ${parts}`, yieldMap };
  }
  return { done: false, text: `${GATHER_VERB[node.kind]}… (${node.hp}/${node.maxHp})`, yieldMap: null };
}

export function updateNodes(state, dt) {
  for (const node of state.world.nodes) {
    if (node.hp <= 0 && node.respawn > 0) {
      node.respawn -= dt;
      if (node.respawn <= 0) {
        node.hp = node.maxHp;
        node.respawn = 0;
      }
    }
  }
}

// Node yang sedang bisa di-gather, untuk prompt "Tekan E".
export function gatherPrompt(state) {
  const node = nearestNode(state);
  if (!node) return null;
  return `Tekan E — ${GATHER_VERB[node.kind]} ${NODE_LABEL[node.kind]}`;
}
