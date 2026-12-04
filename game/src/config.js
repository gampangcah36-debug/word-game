// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const RACK_SIZE = 8;
export const LIVES = 3;
export const MIN_WORD = 3;
/** Points per letter of a forged word, plus the demand bonus. */
export const POINTS_PER_LETTER = 10;
export const DEMAND_BONUS = 25;
export const GOLDEN_MULTIPLIER = 2;
/** Mulligan (redraw the rack): costs this many points, never below zero. */
export const MULLIGAN_COST = 20;

/** How the letter bag is weighted: English frequency, Scrabble-style counts. */
export const BAG = {
  A: 9, B: 2, C: 2, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1, K: 1, L: 4,
  M: 2, N: 6, O: 8, P: 2, Q: 1, R: 6, S: 4, T: 6, U: 4, V: 2, W: 2, X: 1, Y: 2, Z: 1,
};

/** Drifting ember particles on the title and play screens (pure decoration). */
export const EMBERS = { count: 42, minSpeed: 12, maxSpeed: 34, minSize: 2, maxSize: 5 };

export const PALETTE = {
  backdrop: '#171310',
  field: '#211a15',
  panel: '#2c231b',
  panelEdge: '#4a3826',
  ember: '#f2a33c',
  emberDim: '#b4712a',
  tile: '#f4e8d0',
  tileEdge: '#c9b285',
  tileUsed: '#6b5a44',
  golden: '#f7c948',
  goldenEdge: '#a97e12',
  ink: '#241a10',
  text: '#f5ead2',
  muted: '#b39a72',
  demand: '#ffcf5c',
  good: '#7fce62',
  bad: '#e5534b',
  accent: '#e8833a',
  button: '#3a2c1e',
  buttonEdge: '#6b4d2a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'word-forge.best';
