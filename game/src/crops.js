// Sunpetal Hollow — crop catalogue and growth maths.
// Every crop is an original invention: its own name, palette, schedule and payoff.
// Growth is measured in watered days: a bed only grows on a day it stayed moist.

export const CROPS = {
  radish: {
    id: 'radish',
    name: 'Ember Radish',
    short: 'Radish',
    days: 2,
    seedPrice: 3,
    sellPrice: 9,
    seedBonus: 0,
    leaf: '#3f9e4d',
    body: '#d94f4f',
    accent: '#ffb3b3',
    blurb: 'Fast and fiery. Ready in 2 watered days.',
  },
  lettuce: {
    id: 'lettuce',
    name: 'Moon Lettuce',
    short: 'Lettuce',
    days: 3,
    seedPrice: 5,
    sellPrice: 14,
    seedBonus: 0,
    leaf: '#7cc46a',
    body: '#a8d97e',
    accent: '#e8f7c9',
    blurb: 'Cool and leafy. Ready in 3 watered days.',
  },
  sunflower: {
    id: 'sunflower',
    name: 'Dawn Sunflower',
    short: 'Sunflower',
    days: 3,
    seedPrice: 6,
    sellPrice: 16,
    seedBonus: 1,
    leaf: '#4c8a3f',
    body: '#f2b705',
    accent: '#7a4a12',
    blurb: 'Tall and golden. Returns 1 seed at harvest.',
  },
  carrot: {
    id: 'carrot',
    name: 'Amber Carrot',
    short: 'Carrot',
    days: 4,
    seedPrice: 7,
    sellPrice: 20,
    seedBonus: 0,
    leaf: '#2f7d32',
    body: '#e8821e',
    accent: '#ffd28a',
    blurb: 'Sweet and patient. Ready in 4 watered days.',
  },
  tomato: {
    id: 'tomato',
    name: 'Sun Tomato',
    short: 'Tomato',
    days: 5,
    seedPrice: 12,
    sellPrice: 34,
    seedBonus: 0,
    leaf: '#2e7d32',
    body: '#e23b2e',
    accent: '#ff8a75',
    blurb: 'A vine of rubies. Ready in 5 watered days.',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Hollow Pumpkin',
    short: 'Pumpkin',
    days: 7,
    seedPrice: 20,
    sellPrice: 60,
    seedBonus: 0,
    leaf: '#3d7a33',
    body: '#ef7d1a',
    accent: '#ffc46b',
    blurb: 'The season prize. Ready in 7 watered days.',
  },
};

export const CROP_ORDER = ['radish', 'lettuce', 'sunflower', 'carrot', 'tomato', 'pumpkin'];

/** Growth stages shown on the plant: 0 seed, 1 sprout, 2 young, 3 mature, 4 ready. */
export const STAGE_COUNT = 5;

export function cropById(id) {
  return CROPS[id] ?? null;
}

/** Stage index (0..4) for a growth fraction 0..1. */
export function growthStage(growth) {
  if (growth >= 1) return 4;
  if (growth >= 0.75) return 3;
  if (growth >= 0.45) return 2;
  if (growth >= 0.15) return 1;
  return 0;
}

/** How much one moist day grows this crop, before the bed's fertility factor. */
export function dailyGrowth(crop) {
  return 1 / crop.days;
}

/** Sell value of one harvested crop on a given day (market days pay +20%). */
export function sellValue(crop, day) {
  const market = day % 7 === 0;
  const base = market ? Math.round(crop.sellPrice * 1.2) : crop.sellPrice;
  return base;
}

/** Festival bonus: pumpkins harvested in the final week pay half again. */
export function festivalBonus(crop, day, seasonLength) {
  if (crop.id === 'pumpkin' && day > seasonLength - 7) return Math.round(crop.sellPrice * 0.5);
  return 0;
}
