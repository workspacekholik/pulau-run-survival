// build.js — bangunan di kamp: api unggun, gubuk, pagar, perangkap.
// Kayu yang sama bisa jadi api (mengusir Lanun) atau pagar (menahan Lanun): pilih.

import { COSTS, STRUCTURE_HP, CAMP } from './config.js';
import { hasResources, spendResources, costText } from './inventory.js';
import { makeRng } from './random.js';

export const BUILDINGS = [
  {
    id: 'fire',
    name: 'Api Unggun',
    desc: 'Cahaya mengusir Lanun dalam radius besar. Jantung kamp.',
    cost: COSTS.fire,
  },
  {
    id: 'hut',
    name: 'Gubuk',
    desc: 'Berdiri di dekatnya memulihkan health (+2/dtk).',
    cost: COSTS.hut,
  },
  {
    id: 'fence',
    name: 'Pagar Bambu',
    desc: 'Menahan Lanun. Mereka harus menghancurkannya dulu.',
    cost: COSTS.fence,
  },
  {
    id: 'trap',
    name: 'Perangkap',
    desc: 'Menjebak Lanun yang menginjaknya (26 dmg).',
    cost: COSTS.trap,
  },
];

let buildCounter = 0;

export function buildableList(state) {
  return BUILDINGS.map((b) => ({
    ...b,
    can: hasResources(state.inv, b.cost),
    costLabel: costText(b.cost),
  }));
}

// Menaruh bangunan di sekitar kamp (posisi acak kecil agar tidak bertumpuk).
export function build(state, buildingId) {
  const def = BUILDINGS.find((b) => b.id === buildingId);
  if (!def) return 'Bangunan tidak dikenal.';
  if (!spendResources(state.inv, def.cost)) return `Bahan kurang: butuh ${costText(def.cost)}.`;
  buildCounter += 1;
  const rng = makeRng(state.seed + buildCounter * 977);
  const angle = rng.float(0, Math.PI * 2);
  const radius = buildingId === 'fire' ? 0 : rng.float(55, 130);
  const x = CAMP.x + Math.cos(angle) * radius;
  const y = CAMP.y + Math.sin(angle) * radius * 0.7;
  state.structures.push({
    id: `${buildingId}-${buildCounter}`,
    kind: buildingId,
    x,
    y,
    hp: STRUCTURE_HP[buildingId],
    maxHp: STRUCTURE_HP[buildingId],
    lit: buildingId === 'fire',
    triggered: false,
  });
  state.stats.built += 1;
  return `${def.name} dibangun!`;
}

export function fires(state) {
  return state.structures.filter((s) => s.kind === 'fire' && s.hp > 0);
}

export function huts(state) {
  return state.structures.filter((s) => s.kind === 'hut' && s.hp > 0);
}

export function nearestFire(state, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const f of fires(state)) {
    const d = Math.hypot(f.x - x, f.y - y);
    if (d < bestD) {
      bestD = d;
      best = f;
    }
  }
  return { fire: best, dist: bestD };
}

export function removeDestroyed(state) {
  const before = state.structures.length;
  state.structures = state.structures.filter((s) => s.hp > 0);
  return before - state.structures.length;
}
