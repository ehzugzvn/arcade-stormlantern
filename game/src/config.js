// config.js — tuning constants and palette for STORM LANTERN.
// One job: every number and colour the rest of the game reads lives here.
export const VIEW = { w: 1280, h: 720 };

export const PALETTE = {
  sea: '#101d2b',
  seaDeep: '#0a141f',
  seaLight: '#1b3247',
  foam: '#cfe3e8',
  beam: '#f2b234',
  beamCore: '#ffd97a',
  skiff: '#f5ead6',
  skiffDark: '#8a6f4d',
  mine: '#d84a35',
  mineDark: '#7e2418',
  survivor: '#ffe9b8',
  survivorCoat: '#e8b64c',
  rock: '#3d4a55',
  text: '#f5ead6',
  textDim: '#9db4c0',
  hudBg: 'rgba(8, 18, 28, 0.62)',
  danger: '#ff6b4a',
};

export const TUNE = {
  skiffAccel: 900,      // px/s^2
  skiffMaxSpeed: 330,   // px/s
  skiffDrag: 0.92,      // velocity kept per 1/60 step at full speed
  skiffRadius: 16,
  beamLength: 420,
  beamHalfAngle: 0.34,  // radians, half-width of the lantern cone
  beamRevealRadius: 46, // mines inside the cone + near the beam axis show
  steadySlow: 0.4,      // time scale while STEADY is held
  steadyDrain: 34,      // meter points per second while held
  steadyRefill: 22,     // meter points per second while released
  steadyMax: 100,
  rescueRadius: 34,     // pick up a survivor inside this distance
  mineRadius: 18,
  grazeRadius: 62,      // passing inside this without touching = GRAZE
  rescueScore: 150,
  waveBonus: 200,
  grazeScore: 25,
  lives: 3,
  waveTime: 75,         // seconds before a wave's survivors start drifting off
  rainBase: 60,
};

export function waveSpec(wave) {
  // Escalation per wave: more survivors, more mines, stronger surge, thicker fog.
  return {
    survivors: 3 + wave,                 // wave 1 -> 4 survivors
    mines: 4 + wave * 2,                 // wave 1 -> 6 mines
    surge: 26 + wave * 9,                // px/s sideways push, grows
    fog: Math.min(0.28 + wave * 0.07, 0.72), // darkness outside the beam
    drift: 14 + wave * 6,                // mine drift speed px/s
    rain: TUNE.rainBase + wave * 26,
  };
}

export const SHOT_SEEDS = { play: 7, start: 7, end: 7, wave: 11 };

// Small helpers the renderer uses so the palette stays in one place.
export function rgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
