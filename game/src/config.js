// VOIDBREAKER — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, top: 64 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  width: 44,
  height: 36,
  speed: 460,
  fireInterval: 0.22,
  rapidFireInterval: 0.11,
  bulletSpeed: 780,
  invulnerable: 2,
};

export const LIVES = 3;

/** How long a power-up's effect lasts, in seconds. */
export const POWER = { rapidSeconds: 8, spreadSeconds: 10, fallSpeed: 120 };

export const ENEMY = {
  drifter: { hp: 1, speed: 90, points: 50, radius: 20 },
  darter: { hp: 1, speed: 260, points: 100, radius: 16 },
  weaver: { hp: 2, speed: 130, points: 150, radius: 22 },
  bulwark: { hp: 4, speed: 55, points: 300, radius: 34 },
};

/** Seconds between enemy spawns at wave 1, shrinking every wave down to the floor. */
export const SPAWN = { interval: 1.15, scale: 0.92, min: 0.38 };

/** A kill closer than this many pixels to the ship pays the risk bonus. */
export const RISK_DISTANCE = 190;
export const RISK_BONUS = 0.5;

/** Combo multiplier: every 6 kills without taking a hit raises it one step, to x5. */
export const COMBO = { killsPerStep: 6, max: 5 };

/** Chance a killed enemy drops a power-up, and how the three kinds share it. */
export const DROP = { chance: 0.16, shield: 0.3, rapid: 0.35, spread: 0.35 };

/** Seconds of banner time between waves. */
export const WAVE_BREAK = 2.2;

export const PALETTE = {
  backdrop: '#070a18',
  space: '#0d1230',
  nebulaA: '#1b2350',
  nebulaB: '#3d1e5e',
  star: '#dfe6ff',
  player: '#4ce0ff',
  playerCore: '#eafcff',
  bullet: '#ffe45e',
  enemyBullet: '#ff5d7a',
  drifter: '#ff9f43',
  darter: '#ff5d7a',
  weaver: '#b26bff',
  bulwark: '#7dff8a',
  powerShield: '#4ce0ff',
  powerRapid: '#ffe45e',
  powerSpread: '#ff8ad8',
  panel: '#141a33',
  panelEdge: '#2c3a6e',
  text: '#eef1ff',
  muted: '#93a0c8',
  danger: '#ff5d7a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'voidbreaker.best';
