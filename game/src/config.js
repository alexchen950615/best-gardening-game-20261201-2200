// Golden Hour Garden — tuning, crops, seasons and palette in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;

// One in-game day lasts this long in real seconds; a season is 10 days.
export const DAY_SECONDS = 45;
export const SEASON_DAYS = 10;

export const SEASONS = [
  { name: 'Spring', color: '#7ec850', sky: '#aee3f5', sky2: '#e8f9d8', ground: '#8fce62' },
  { name: 'Summer', color: '#f2b705', sky: '#8fd4f7', sky2: '#fff3b0', ground: '#79c94f' },
  { name: 'Autumn', color: '#e07b39', sky: '#f7c98f', sky2: '#ffe9c4', ground: '#c98a4b' },
  { name: 'Winter', color: '#7fb3d5', sky: '#c3d9ea', sky2: '#eef4f8', ground: '#b9c4a8' },
];

// Crops: id, name, seed price, sell price, grow seconds (watered), unlock level,
// favourite season (grows 1.5x and sells +50% there), colours per stage.
export const CROPS = [
  { id: 'carrot', name: 'Carrot', seed: 2, sell: 6, grow: 14, level: 1, season: 0, sprout: '#5da24a', leaf: '#3f8f3a', fruit: '#ed7d2d' },
  { id: 'tomato', name: 'Tomato', seed: 3, sell: 9, grow: 18, level: 1, season: 1, sprout: '#5da24a', leaf: '#2f7d32', fruit: '#e23b2e' },
  { id: 'sunflower', name: 'Sunflower', seed: 3, sell: 10, grow: 20, level: 1, season: 1, sprout: '#6ab04c', leaf: '#3e8e41', fruit: '#f7c948' },
  { id: 'strawberry', name: 'Strawberry', seed: 4, sell: 12, grow: 16, level: 2, season: 0, sprout: '#5da24a', leaf: '#2e7d32', fruit: '#e63956' },
  { id: 'corn', name: 'Corn', seed: 5, sell: 15, grow: 24, level: 2, season: 1, sprout: '#6ab04c', leaf: '#4c9a2a', fruit: '#f2d13d' },
  { id: 'pumpkin', name: 'Pumpkin', seed: 6, sell: 22, grow: 28, level: 3, season: 2, sprout: '#5da24a', leaf: '#2f6b2f', fruit: '#ef7d1a' },
];

export const GRID = { cols: 4, rows: 3, x: 150, y: 168, w: 150, h: 108, gapX: 26, gapY: 18 };
// Plot geometry is derived: plot (c, r) spans x + c*(w+gapX), y + r*(h+gapY).

export const WATER_MAX = 100;
export const WATER_DRAIN = 2.2; // water points lost per second while growing
export const WATER_PER_CAN = 55; // water added by one watering
export const WILT_SECONDS = 14; // dry seconds before a planted crop wilts
export const WEED_EVERY = 16; // seconds between weed spawns (average)
export const START_COINS = 30;
export const START_SEEDS = 4;
export const XP_PER_HARVEST = 10;
export const XP_PER_ORDER = 25;
export const LEVEL_XP = [0, 60, 150, 300, 520, 800]; // xp needed to reach level i+1

export const PALETTE = {
  soil: '#6b4a2f', soilDark: '#54371f', soilLight: '#8a6242',
  soilWet: '#4a2f1c', soilWetDark: '#3a2413',
  bed: '#a9805a', bedEdge: '#7d5a38',
  panel: 'rgba(24, 38, 24, 0.88)', panelEdge: '#d9c08a',
  text: '#fff8e7', muted: '#cfe3b8', gold: '#ffd94d',
  hud: 'rgba(20, 32, 20, 0.82)',
  water: '#4db2e8', weed: '#3f7d33',
};
export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const BEST_KEY = 'golden-hour-garden.best';
