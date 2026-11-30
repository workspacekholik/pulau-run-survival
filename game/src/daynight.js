// daynight.js — jam permainan: siang → senja → malam → fajar, berputar.
// Malam mengubah apa yang aman: Lanun datang, api menjadi penting, lapar terasa.

import { DAY_LENGTH, NIGHT_LENGTH, DUSK_LENGTH, DAWN_LENGTH } from './config.js';
import { clamp, lerp } from './random.js';

export const PHASES = ['day', 'dusk', 'night', 'dawn'];

export function cycleLength() {
  return DAY_LENGTH + DUSK_LENGTH + NIGHT_LENGTH + DAWN_LENGTH;
}

export function phaseAt(elapsed) {
  const t = ((elapsed % cycleLength()) + cycleLength()) % cycleLength();
  if (t < DAY_LENGTH) return { phase: 'day', inPhase: t, phaseLength: DAY_LENGTH };
  if (t < DAY_LENGTH + DUSK_LENGTH) return { phase: 'dusk', inPhase: t - DAY_LENGTH, phaseLength: DUSK_LENGTH };
  if (t < DAY_LENGTH + DUSK_LENGTH + NIGHT_LENGTH) return { phase: 'night', inPhase: t - DAY_LENGTH - DUSK_LENGTH, phaseLength: NIGHT_LENGTH };
  return { phase: 'dawn', inPhase: t - DAY_LENGTH - DUSK_LENGTH - NIGHT_LENGTH, phaseLength: DAWN_LENGTH };
}

// 0 = siang terang, 1 = malam gelap. Dipakai render (overlay gelap + radius cahaya)
// dan logika (Lanun hanya menyerang saat gelap).
export function darknessAt(elapsed) {
  const { phase, inPhase, phaseLength } = phaseAt(elapsed);
  if (phase === 'day') return 0.08;
  if (phase === 'dusk') return lerp(0.08, 0.92, inPhase / phaseLength);
  if (phase === 'night') return 0.92;
  return lerp(0.92, 0.08, inPhase / phaseLength);
}

export function phaseLabel(phase) {
  return { day: 'SIANG', dusk: 'SENJA', night: 'MALAM', dawn: 'FAJAR' }[phase] ?? 'SIANG';
}

export function isNight(elapsed) {
  return phaseAt(elapsed).phase === 'night';
}

export function secondsLeftInPhase(elapsed) {
  const { inPhase, phaseLength } = phaseAt(elapsed);
  return Math.max(0, phaseLength - inPhase);
}

// Hujan tropis: datang dan pergi perlahan, memakai rng state agar deterministik per detik.
export function updateWeather(state, dt) {
  state.weather.timer -= dt;
  if (state.weather.timer <= 0) {
    state.weather.timer = state.rng.float(18, 40);
    state.weather.target = state.rng.chance(0.35) ? state.rng.float(0.4, 0.85) : 0;
  }
  state.weather.rain = clamp(state.weather.rain + (state.weather.target - state.weather.rain) * dt * 0.25, 0, 1);
  if (state.weather.rain > 0.05) {
    state.weather.drops = state.weather.drops ?? [];
    for (let i = 0; i < 3; i++) {
      state.weather.drops.push({ x: state.rng.float(0, 1280), y: -10, v: state.rng.float(420, 640) });
    }
  }
  if (state.weather.drops) {
    for (const d of state.weather.drops) d.y += d.v * dt;
    state.weather.drops = state.weather.drops.filter((d) => d.y < 740);
    if (state.weather.drops.length > 220) state.weather.drops.length = 220;
  }
}
