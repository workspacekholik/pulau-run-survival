// world.js — membangkitkan Pulau Run: bentuk pulau, pohon kelapa, batu, semak buah,
// rumpun bambu, spot memancing, dan dekorasi. Semua posisi lahir dari seed yang sama.

import { ISLAND, CAMP, WORLD_W, WORLD_H } from './config.js';
import { makeRng, dist } from './random.js';

export function makeWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    nodes: [],
    decor: [],
    palms: [],
    rocksDecor: [],
    flowers: [],
    waves: [],
  };

  const onGrass = (x, y) => {
    const nx = (x - ISLAND.x) / ISLAND.grassRx;
    const ny = (y - ISLAND.y) / ISLAND.grassRy;
    return nx * nx + ny * ny < 0.92;
  };
  const onSand = (x, y) => {
    const nx = (x - ISLAND.x) / ISLAND.sandRx;
    const ny = (y - ISLAND.y) / ISLAND.sandRy;
    return nx * nx + ny * ny < 0.98;
  };
  const scatter = (tries, ok) => {
    for (let i = 0; i < tries; i++) {
      const x = rng.float(150, WORLD_W - 150);
      const y = rng.float(150, WORLD_H - 150);
      if (ok(x, y)) return { x, y };
    }
    return { x: ISLAND.x + rng.float(-300, 300), y: ISLAND.y + rng.float(-200, 200) };
  };

  const addNode = (kind, count, ok, hp) => {
    for (let i = 0; i < count; i++) {
      const p = scatter(60, ok);
      world.nodes.push({ id: `${kind}-${i}`, kind, x: p.x, y: p.y, hp, maxHp: hp, amount: 0, respawn: 0, sway: rng.float(0, Math.PI * 2) });
    }
  };

  addNode('tree', 26, onGrass, 3);
  addNode('rock', 12, (x, y) => onGrass(x, y) || (onSand(x, y) && rng.chance(0.5)), 3);
  addNode('bush', 10, onGrass, 2);
  addNode('bamboo', 8, onGrass, 2);
  // Spot ikan di air dangkal dekat pantai.
  for (let i = 0; i < 6; i++) {
    const a = rng.float(0, Math.PI * 2);
    const rx = ISLAND.sandRx * rng.float(1.02, 1.12);
    const ry = ISLAND.sandRy * rng.float(1.02, 1.12);
    world.nodes.push({
      id: `fish-${i}`, kind: 'fish', x: ISLAND.x + Math.cos(a) * rx, y: ISLAND.y + Math.sin(a) * ry,
      hp: 2, maxHp: 2, amount: 0, respawn: 0, sway: rng.float(0, Math.PI * 2),
    });
  }

  for (let i = 0; i < 34; i++) {
    const p = scatter(40, onGrass);
    world.palms.push({ x: p.x, y: p.y, s: rng.float(0.85, 1.25), sway: rng.float(0, Math.PI * 2) });
  }
  for (let i = 0; i < 26; i++) {
    const p = scatter(40, (x, y) => onSand(x, y));
    world.rocksDecor.push({ x: p.x, y: p.y, s: rng.float(0.5, 1.1) });
  }
  for (let i = 0; i < 60; i++) {
    const p = scatter(40, onGrass);
    world.flowers.push({ x: p.x, y: p.y, color: rng.pick(['#ff6b9d', '#ffd23e', '#c084fc', '#ffffff']) });
  }
  for (let i = 0; i < 40; i++) {
    const a = rng.float(0, Math.PI * 2);
    world.waves.push({ a, r: rng.float(1.0, 1.35), speed: rng.float(0.05, 0.16), phase: rng.float(0, Math.PI * 2) });
  }
  return world;
}

export function isWater(x, y) {
  const nx = (x - ISLAND.x) / ISLAND.sandRx;
  const ny = (y - ISLAND.y) / ISLAND.sandRy;
  return nx * nx + ny * ny >= 1;
}

export function isOnIsland(x, y) {
  return !isWater(x, y);
}

export function nearestShorePoint(x, y) {
  // Proyeksikan titik ke tepi elips pasir (untuk menaruh perahu).
  const nx = (x - ISLAND.x) / ISLAND.sandRx;
  const ny = (y - ISLAND.y) / ISLAND.sandRy;
  const len = Math.max(0.001, Math.sqrt(nx * nx + ny * ny));
  return { x: ISLAND.x + (nx / len) * ISLAND.sandRx * 1.04, y: ISLAND.y + (ny / len) * ISLAND.sandRy * 1.04 };
}

export function campSpot() {
  return { x: CAMP.x, y: CAMP.y };
}

export function distanceToCamp(x, y) {
  return dist(x, y, CAMP.x, CAMP.y);
}
