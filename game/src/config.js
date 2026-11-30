// config.js — semua angka penyeimbang dan palet RUN ISLAND di satu tempat.
// Mengubah angka di sini mengubah rasa game tanpa menyentuh logika di modul lain.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2400;
export const WORLD_H = 1800;
export const ISLAND = { x: 1200, y: 900, sandRx: 920, sandRy: 660, grassRx: 730, grassRy: 500 };
export const CAMP = { x: 1200, y: 980 };

export const DAY_LENGTH = 70; // detik siang
export const NIGHT_LENGTH = 50; // detik malam
export const DUSK_LENGTH = 8;
export const DAWN_LENGTH = 8;
export const NIGHTS_TO_WIN = 5;

export const PLAYER = {
  radius: 16,
  speed: 185,
  maxHp: 100,
  maxHunger: 100,
  hungerPerSecond: 0.55,
  starveDamagePerSecond: 2.5,
  hutRegenPerSecond: 2.0,
  fistDamage: 9,
  spearDamage: 22,
  attackRange: 62,
  attackArc: 1.5,
  attackCooldown: 0.42,
  gatherRange: 58,
};

export const LANUN = {
  radius: 15,
  speed: 78,
  hp: 34,
  damage: 7,
  attackRange: 34,
  attackCooldown: 0.9,
  fireRepelRadius: 190,
  nightBonusHp: 6,
};

export const GALLEON = { hp: 150, x: 1200, y: 210, radius: 90 };

// Biaya craft (craft.js) dan build (build.js) memakai tabel ini.
export const COSTS = {
  fire: { wood: 5, stone: 2 },
  hut: { wood: 8, bamboo: 3 },
  fence: { wood: 3 },
  trap: { wood: 2, bamboo: 1 },
  spear: { wood: 3, stone: 2 },
  medicine: { food: 2 },
  boat: { wood: 10, bamboo: 4, stone: 2 },
  flag: { wood: 2, bamboo: 2 },
};

export const STRUCTURE_HP = { fire: 60, hut: 120, fence: 45, trap: 30, boat: 200, flag: 40 };
export const TRAP_DAMAGE = 26;
export const FIRE_LIGHT_RADIUS = 230;
export const EAT_HUNGER = 26;
export const MEDICINE_HEAL = 32;
export const FISH_FOOD = 2;

// Palet tropis Pulau Run: laut teal, pasir hangat, hutan hijau, senja oranye.
export const PALETTE = {
  seaDeep: '#0a4d5e',
  sea: '#0e6b7d',
  seaLight: '#17a2a0',
  sand: '#e8cf96',
  sandWet: '#d9b978',
  grass: '#4f9e4a',
  grassDark: '#3c7f3c',
  forest: '#2c6b34',
  leaf: '#2f8f3e',
  leafDark: '#1f6b2a',
  trunk: '#7a4a26',
  rock: '#8d8d94',
  rockDark: '#6b6b72',
  wood: '#8a5a2b',
  fire: '#ff9d2e',
  fireCore: '#ffd23e',
  night: '#0b1026',
  dusk: '#ff7a3d',
  dawn: '#ffb347',
  hudPanel: 'rgba(20, 42, 38, 0.88)',
  hudEdge: '#e8cf96',
  text: '#fff8e6',
  danger: '#ff5a4e',
  gold: '#ffd23e',
};

export const RESOURCE_LABELS = {
  wood: 'Kayu',
  stone: 'Batu',
  food: 'Buah',
  fish: 'Ikan',
  bamboo: 'Bambu',
  med: 'Obat',
};

export const RESOURCE_COLORS = {
  wood: '#b07a35',
  stone: '#9a9aa2',
  food: '#ff6b5e',
  fish: '#4fc3e8',
  bamboo: '#7fc94f',
  med: '#ff8fd1',
};

// Pesan misi yang selalu terbaca di HUD sejak awal permainan.
export function missionText(day, nightsSurvived, boatBuilt, flagBuilt) {
  if (flagBuilt) return '⚑ Bendera hitam berkibar! SERBU GALLEON LANUN — klik tombol SERBU!';
  if (boatBuilt) return `Hari ${day} — Perahu siap! Rakit Bendera Hitam, lalu rebut galleon.`;
  if (nightsSurvived >= NIGHTS_TO_WIN) return `Hari ${day} — 5 malam dilewati! Bangun PERAHU di pantai.`;
  return `Hari ${day}/5 — Bertahanlah ${NIGHTS_TO_WIN - nightsSurvived} malam lagi, lalu jadilah BAJAK LAUT!`;
}
