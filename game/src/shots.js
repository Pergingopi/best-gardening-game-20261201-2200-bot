// Sunpetal Hollow — deterministic screenshot states.
// `?shot=01-title` (and friends) rebuilds one fixed garden from the game's own
// state, so re-running the screenshot step produces byte-identical images.
// Shot ids are stable: 01-title, 02-day-planting, 03-watering-growth, 04-harvest-season.

import { newGame, TOOLS } from './state.js';
import { createParticles, spawnDroplets, spawnSparkles } from './render.js';

function setBed(state, index, crop, growth, moisture, fertility, weed = false) {
  const bed = state.beds[index];
  bed.crop = crop;
  bed.growth = growth;
  bed.moisture = moisture;
  bed.fertility = fertility;
  bed.weed = weed;
}

/** The title screen: a day-1 garden peeking out behind the welcome panel. */
function shotTitle() {
  const state = newGame();
  state.screen = 'title';
  setBed(state, 0, 'radish', 0.1, 70, 100);
  setBed(state, 1, 'lettuce', 0.4, 65, 100);
  setBed(state, 2, 'carrot', 0.6, 60, 100);
  setBed(state, 3, 'sunflower', 0.85, 75, 100);
  setBed(state, 4, 'tomato', 0.3, 55, 100);
  setBed(state, 5, 'pumpkin', 0.15, 80, 100);
  state.tool = TOOLS.water;
  state.message = 'Welcome to Sunpetal Hollow. Plant something!';
  return state;
}

/** Mid-morning planting: beds at every stage, can in hand, seeds in stock. */
function shotPlanting() {
  const state = newGame();
  state.screen = 'play';
  state.day = 6;
  state.coins = 58;
  state.earned = 41;
  state.seeds = { radish: 3, lettuce: 2, sunflower: 1, carrot: 2, tomato: 1, pumpkin: 1 };
  state.harvests = { radish: 2, lettuce: 1, sunflower: 0, carrot: 0, tomato: 0, pumpkin: 0 };
  setBed(state, 0, 'radish', 1, 45, 75);
  setBed(state, 1, 'lettuce', 0.55, 62, 100);
  setBed(state, 2, 'carrot', 0.2, 70, 100);
  setBed(state, 3, 'tomato', 0.05, 58, 100);
  setBed(state, 4, 'pumpkin', 0.35, 66, 100);
  setBed(state, 5, 'sunflower', 0.9, 50, 100);
  setBed(state, 6, null, 0, 55, 100);
  setBed(state, 7, null, 0, 48, 100, true);
  state.selectedCrop = 'carrot';
  state.tool = TOOLS.water;
  state.can = 4;
  state.message = 'Watering can in hand — click a bed to pour.';
  return state;
}

/** Watering in progress: droplets over a thirsty bed, market day, lush growth. */
function shotWatering() {
  const state = newGame();
  state.screen = 'play';
  state.day = 14;
  state.coins = 127;
  state.earned = 132;
  state.seeds = { radish: 2, lettuce: 1, sunflower: 2, carrot: 1, tomato: 2, pumpkin: 1 };
  state.harvests = { radish: 5, lettuce: 3, sunflower: 2, carrot: 2, tomato: 0, pumpkin: 0 };
  setBed(state, 0, 'radish', 1, 88, 75);
  setBed(state, 1, 'lettuce', 0.8, 92, 100);
  setBed(state, 2, 'carrot', 0.65, 85, 100);
  setBed(state, 3, 'tomato', 0.45, 78, 100);
  setBed(state, 4, 'pumpkin', 0.55, 90, 100);
  setBed(state, 5, 'sunflower', 1, 80, 75);
  setBed(state, 6, 'tomato', 0.25, 40, 100);
  setBed(state, 7, 'carrot', 0.95, 72, 100);
  state.selectedCrop = 'tomato';
  state.tool = TOOLS.water;
  state.can = 3;
  state.message = 'Splish! The soil drinks it in.';
  return state;
}

/** Late season harvest: ripe beds glowing, a full basket, festival week near. */
function shotHarvest() {
  const state = newGame();
  state.screen = 'play';
  state.day = 26;
  state.coins = 243;
  state.earned = 268;
  state.seeds = { radish: 1, lettuce: 1, sunflower: 1, carrot: 0, tomato: 1, pumpkin: 0 };
  state.harvests = { radish: 9, lettuce: 6, sunflower: 5, carrot: 4, tomato: 3, pumpkin: 1 };
  setBed(state, 0, 'radish', 1, 60, 50);
  setBed(state, 1, 'pumpkin', 1, 70, 75);
  setBed(state, 2, 'tomato', 1, 65, 75);
  setBed(state, 3, 'sunflower', 1, 72, 50);
  setBed(state, 4, 'carrot', 0.85, 68, 100);
  setBed(state, 5, 'lettuce', 1, 58, 75);
  setBed(state, 6, 'tomato', 0.6, 80, 100);
  setBed(state, 7, 'pumpkin', 0.92, 66, 100);
  state.selectedCrop = 'pumpkin';
  state.tool = TOOLS.harvest;
  state.can = 6;
  state.message = 'Festival week! Pumpkins pay +50% — harvest them now!';
  return state;
}

const SHOTS = {
  '01-title': shotTitle,
  '02-day-planting': shotPlanting,
  '03-watering-growth': shotWatering,
  '04-harvest-season': shotHarvest,
};

export function shotIds() {
  return Object.keys(SHOTS);
}

/** Build the fixed state for a shot id, or null when the id is unknown. */
export function stateForShot(shotId) {
  const build = SHOTS[shotId];
  if (!build) return null;
  return build();
}

/**
 * Fixed particles for a shot, so droplets and sparkles render identically.
 * Watering shot: droplets over bed 6 (the thirsty tomato bed).
 */
export function particlesForShot(shotId) {
  const particles = createParticles();
  if (shotId === '03-watering-growth') {
    spawnDroplets(particles, 665, 380);
    spawnSparkles(particles, 665, 330);
  }
  if (shotId === '04-harvest-season') {
    spawnSparkles(particles, 141, 200);
    spawnSparkles(particles, 927, 200);
  }
  return particles;
}

/** Fixed mouse position for a shot, so the in-hand can shows in the same place. */
export function mouseForShot(shotId) {
  if (shotId === '02-day-planting') return { x: 750, y: 130, inside: true };
  if (shotId === '03-watering-growth') return { x: 665, y: 330, inside: true };
  return { x: 640, y: 400, inside: false };
}

/** Fixed hovered bed for a shot, or -1. */
export function hoveredBedForShot(shotId) {
  if (shotId === '02-day-planting') return 2;
  if (shotId === '03-watering-growth') return 6;
  if (shotId === '04-harvest-season') return 1;
  return -1;
}
