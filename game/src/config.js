// Tuning table for Comet Courier. Every gameplay number sits in this one file so world.js,
// render.js and shots.js never disagree. The arena uses a fixed logical size of 1280x720 and
// the renderer scales that to the player's window.

export const FIELD = { width: 1280, height: 720, wall: 30 };

/** The simulation advances in fixed steps of this many seconds (60 per second). */
export const STEP = 1 / 60;

export const DRONE = {
  radius: 16,
  cruiseSpeed: 345,
  dashSpeed: 900,
  dashTime: 0.22,
  dashRecharge: 1.1,
  graceTime: 1.4,
};

export const START_LIVES = 3;

/** Cargo pods: collect them fast to grow the chain multiplier that scores them. */
export const POD = {
  radius: 13,
  basePoints: 25,
  chainWindowSeconds: 2.6,
  chainCap: 8,
  firstQuota: 6,
};

/** Hunters: crimson comets that steer toward the drone. A dash through one wrecks it. */
export const HUNTER = {
  radius: 15,
  firstSpeed: 120,
  speedGainPerWave: 17,
  steerRate: 2.4,
  wreckPoints: 60,
  aliveCap: 14,
};

export const WAVES = { maxWave: 12 };

export const COLOURS = {
  space: '#0a0f27',
  star: '#3a4676',
  floor: '#141b42',
  border: '#5271ff',
  drone: '#ffd166',
  flame: '#ff9f1c',
  pod: '#08d69e',
  podCore: '#b5f5e3',
  hunter: '#ef476f',
  hunterCore: '#ffd0da',
  dash: '#4cc9f0',
  panel: '#1c2652',
  ink: '#f4f6ff',
  faded: '#9aa7d0',
  alarm: '#ff5d73',
};

export const TYPEFACE = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** localStorage key for the persistent best score. */
export const BEST_KEY = 'comet-courier-entry3.best';
