// craft.js — resep kerajinan: tombak, obat, perahu, bendera hitam.
// Crafting menjawab bahaya: tombak untuk melawan Lanun, perahu + bendera untuk endgame.

import { COSTS } from './config.js';
import { hasResources, spendResources, costText } from './inventory.js';

export const RECIPES = [
  {
    id: 'spear',
    name: 'Tombak',
    desc: 'Serangan jadi 22 dmg. Wajib untuk melawan Lanun & galleon.',
    cost: COSTS.spear,
    needs: () => true,
    lockedReason: () => '',
  },
  {
    id: 'medicine',
    name: 'Obat Herbal',
    desc: '2 Buah → 1 Obat (+32 health). Simpan atau makan?',
    cost: COSTS.medicine,
    needs: () => true,
    lockedReason: () => '',
  },
  {
    id: 'boat',
    name: 'Perahu',
    desc: 'Perahu layar untuk menyerbu galleon. Dibangun di pantai.',
    cost: COSTS.boat,
    needs: (state) => !state.flags.boatBuilt,
    lockedReason: () => 'Perahu sudah dibangun.',
  },
  {
    id: 'flag',
    name: 'Bendera Hitam',
    desc: 'Kibarkan di perahu — tanda Jaka jadi bajak laut. Butuh 5 malam dilewati.',
    cost: COSTS.flag,
    needs: (state) => state.flags.boatBuilt && state.nightsSurvived >= 5 && !state.flags.flagBuilt,
    lockedReason: (state) => {
      if (!state.flags.boatBuilt) return 'Butuh Perahu dulu.';
      if (state.nightsSurvived < 5) return `Butuh ${5 - state.nightsSurvived} malam lagi.`;
      return 'Bendera sudah berkibar.';
    },
  },
];

export function craftableRecipes(state) {
  return RECIPES.map((r) => ({
    ...r,
    can: r.needs(state) && hasResources(state.inv, r.cost),
    locked: !r.needs(state),
    lockedReason: r.needs(state) ? '' : r.lockedReason(state),
    costLabel: costText(r.cost),
  }));
}

export function craft(state, recipeId) {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return 'Resep tidak dikenal.';
  if (!recipe.needs(state)) return recipe.lockedReason(state);
  if (!spendResources(state.inv, recipe.cost)) return `Bahan kurang: butuh ${costText(recipe.cost)}.`;
  if (recipeId === 'spear') {
    state.player.hasSpear = true;
    state.stats.crafted += 1;
    return 'Tombak selesai! Tekan Spasi / klik untuk menyerang.';
  }
  if (recipeId === 'medicine') {
    state.inv.med += 1;
    state.stats.crafted += 1;
    return 'Obat herbal selesai (+1 Obat).';
  }
  if (recipeId === 'boat') {
    state.flags.boatBuilt = true;
    state.stats.built += 1;
    return 'Perahu selesai dibangun di pantai! Tinggal Bendera Hitam.';
  }
  if (recipeId === 'flag') {
    state.flags.flagBuilt = true;
    state.stats.crafted += 1;
    return 'BENDERA HITAM BERKIBAR! Klik SERBU untuk merebut galleon Lanun!';
  }
  return 'Selesai.';
}
