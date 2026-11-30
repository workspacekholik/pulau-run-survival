// inventory.js — tas Jaka: kayu, batu, buah, ikan, bambu, obat.
// Aturan trade-off: buah dimakan sekarang (+lapar) atau diolah jadi obat (+health).

import { EAT_HUNGER, MEDICINE_HEAL, RESOURCE_LABELS } from './config.js';

export function emptyInventory() {
  return { wood: 0, stone: 0, food: 0, fish: 0, bamboo: 0, med: 0 };
}

export function hasResources(inv, cost) {
  return Object.entries(cost).every(([key, amount]) => (inv[key] ?? 0) >= amount);
}

export function spendResources(inv, cost) {
  if (!hasResources(inv, cost)) return false;
  for (const [key, amount] of Object.entries(cost)) inv[key] -= amount;
  return true;
}

export function costText(cost) {
  return Object.entries(cost)
    .map(([key, amount]) => `${amount} ${RESOURCE_LABELS[key] ?? key}`)
    .join(' + ');
}

export function eatFood(state) {
  if (state.inv.food <= 0 && state.inv.fish <= 0) return 'Tidak ada makanan! Petik buah atau pancing ikan.';
  if (state.inv.food > 0) {
    state.inv.food -= 1;
    state.player.hunger = Math.min(100, state.player.hunger + EAT_HUNGER);
    return `Makan buah (+${EAT_HUNGER} lapar).`;
  }
  state.inv.fish -= 1;
  state.player.hunger = Math.min(100, state.player.hunger + EAT_HUNGER + 6);
  return `Makan ikan bakar (+${EAT_HUNGER + 6} lapar).`;
}

export function useMedicine(state) {
  if (state.inv.med <= 0) return 'Tidak ada obat! Olah 2 buah jadi obat di panel Craft.';
  state.inv.med -= 1;
  state.player.hp = Math.min(100, state.player.hp + MEDICINE_HEAL);
  return `Minum obat (+${MEDICINE_HEAL} health).`;
}

export function totalCarried(inv) {
  return Object.values(inv).reduce((a, b) => a + b, 0);
}
