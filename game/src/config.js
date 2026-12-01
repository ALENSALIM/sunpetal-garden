// config.js — Sunpetal Garden: single source of truth for crops, seasons,
// prices and tuning constants. Every other module reads from here.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// Layout: top bar 0-64, bottom bar 656-712, side panels 200 wide.
export const TOP_BAR_H = 64;
export const BOTTOM_BAR_Y = 656;
export const LEFT_PANEL = { x: 8, y: 72, w: 200, h: 576 };
export const RIGHT_PANEL = { x: 1072, y: 72, w: 200, h: 576 };
export const GARDEN = { x: 216, y: 72, w: 848, h: 576 };

// The garden: 6 beds, 4 plots each = 24 plots.
export const BEDS = 6;
export const PLOTS_PER_BED = 4;

// Economy and festival.
export const START_COINS = 40;
export const FESTIVAL_GOAL = 500;
export const FESTIVAL_DAY = 28;

// Water and soil.
export const MOISTURE_MAX = 100;
export const WATER_ADD = 40;
export const MOISTURE_NIGHT_LOSS = 25;
export const MOISTURE_GROW_MIN = 30;
export const RAIN_ADD = 40;
export const WIND_EXTRA_LOSS = 10;
export const RICH_GROWTH_BONUS = 1.25; // rich soil grows 25% faster

// Pests.
export const BUG_CHANCE = 0.15; // per watered plot, per night
export const BUG_EAT_DAYS = 2; // a bug eats one growth stage after this long

// Crops: five original crops with different schedules.
// growDays: nights of watering needed to ripen (before season love / rich soil).
// lovedSeason: the season that loves this crop (-1 grow day, +bonus coins on sale).
export const CROPS = [
  {
    id: 'sunpetal',
    name: 'Sunpetal',
    blurb: 'Golden flower',
    color: '#f2b705',
    petal: '#ffd94d',
    growDays: 2,
    seedPrice: 3,
    sellPrice: 8,
    lovedSeason: 'Summer',
    loveBonus: 2,
    waterNeed: 'normal',
  },
  {
    id: 'carrot',
    name: 'Cloud Carrot',
    blurb: 'Pale blue-white root',
    color: '#cfe6f5',
    petal: '#8fc3e8',
    growDays: 3,
    seedPrice: 4,
    sellPrice: 12,
    lovedSeason: null,
    loveBonus: 0,
    waterNeed: 'normal',
  },
  {
    id: 'starberry',
    name: 'Starberry',
    blurb: 'Star-shaped pink berry',
    color: '#ff7fa8',
    petal: '#ff9ec2',
    growDays: 4,
    seedPrice: 6,
    sellPrice: 20,
    lovedSeason: 'Spring',
    loveBonus: 3,
    waterNeed: 'normal',
  },
  {
    id: 'moonmelon',
    name: 'Moonmelon',
    blurb: 'Pale night melon',
    color: '#bfe3c0',
    petal: '#8fce9b',
    growDays: 5,
    seedPrice: 8,
    sellPrice: 30,
    lovedSeason: 'Autumn',
    loveBonus: 4,
    waterNeed: 'thirsty',
  },
  {
    id: 'pumpkin',
    name: 'Ember Pumpkin',
    blurb: 'Orange fire pumpkin',
    color: '#e86a1c',
    petal: '#ff9a3d',
    growDays: 6,
    seedPrice: 10,
    sellPrice: 45,
    lovedSeason: 'Autumn',
    loveBonus: 5,
    waterNeed: 'thirsty',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

// Seasons: a 28-day year. seasonForDay lives in calendar.js.
export const SEASONS = [
  { name: 'Spring', days: [1, 7], sky: ['#cfeef7', '#fdf6d8'], grass: '#7fbf5a', leaf: '#4d9e3f', soil: '#7a5230', accent: '#ff9ec2' },
  { name: 'Summer', days: [8, 14], sky: ['#bfe6fb', '#fff3c4'], grass: '#8fbf3f', leaf: '#5da32e', soil: '#8a5a33', accent: '#f2b705' },
  { name: 'Autumn', days: [15, 21], sky: ['#f7d9b0', '#fdeec9'], grass: '#c98f3d', leaf: '#b06a28', soil: '#6e4a2a', accent: '#e86a1c' },
  { name: 'Winter', days: [22, 28], sky: ['#d7e6f5', '#f2f6fb'], grass: '#7fa3a8', leaf: '#5d8a94', soil: '#5d4632', accent: '#8fc3e8' },
];

// Weather kinds. Rain waters, wind dries, sun favours Sunpetals.
export const WEATHERS = {
  sunny: { label: 'Sunny', icon: 'sun' },
  cloudy: { label: 'Cloudy', icon: 'cloud' },
  rainy: { label: 'Rainy', icon: 'rain' },
  windy: { label: 'Windy', icon: 'wind' },
};

// Tools, in toolbar order, with hotkeys.
export const TOOLS = [
  { id: 'seeds', name: 'Seeds', key: '1' },
  { id: 'water', name: 'Water', key: '2' },
  { id: 'harvest', name: 'Harvest', key: '3' },
  { id: 'net', name: 'Bug net', key: '4' },
];

// Default deterministic seed: a fresh load always plays the same year
// unless ?seed= says otherwise. State never depends on wall-clock time.
export const DEFAULT_SEED = 20261202;
