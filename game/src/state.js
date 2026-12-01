// Sunpetal Hollow — game state and every rule that changes it.
// The state is plain data: beds, seeds, harvests, coins, the can and the day.
// Nothing here touches the canvas; render.js draws whatever this holds.

import { CROPS, CROP_ORDER, dailyGrowth, sellValue, festivalBonus } from './crops.js';
import { SEASON_LENGTH, buildSeasonTable, weatherForDay, isMarketDay, isFestivalWeek } from './weather.js';
import { makeRandom, chanceRoll } from './random.js';

export const BED_COUNT = 8;
export const CAN_CAPACITY = 6;
export const WATER_PER_POUR = 45;
export const MOIST_GROWTH_FLOOR = 30;
export const START_COINS = 40;
export const COMPOST_PRICE = 5;
export const GOAL_COINS = 300;
export const GAME_SEED = 20261202;

export const TOOLS = {
  plant: 'plant',
  water: 'water',
  harvest: 'harvest',
  trowel: 'trowel',
};

export function emptyBed() {
  return { crop: null, growth: 0, moisture: 55, fertility: 100, weed: false };
}

export function newGame(seed = GAME_SEED) {
  const random = makeRandom(seed);
  const beds = [];
  for (let i = 0; i < BED_COUNT; i++) beds.push(emptyBed());
  const seeds = {};
  for (const id of CROP_ORDER) seeds[id] = 0;
  seeds.radish = 4;
  seeds.lettuce = 2;
  seeds.sunflower = 2;
  seeds.carrot = 2;
  seeds.tomato = 1;
  seeds.pumpkin = 1;
  const harvests = {};
  for (const id of CROP_ORDER) harvests[id] = 0;
  return {
    screen: 'title',
    seed,
    day: 1,
    coins: START_COINS,
    earned: 0,
    spent: 0,
    beds,
    seeds,
    harvests,
    selectedCrop: 'radish',
    tool: TOOLS.plant,
    can: CAN_CAPACITY,
    weatherTable: buildSeasonTable(random),
    randomState: seed,
    paused: false,
    helpOpen: false,
    over: false,
    rating: '',
    message: 'Welcome to Sunpetal Hollow. Plant something!',
    messageAt: 0,
    nightReport: null,
    stats: { planted: 0, watered: 0, harvested: 0, weedsPulled: 0, composted: 0 },
  };
}

/**
 * The season's day/weather/market picture, grouped in one place so no rule
 * re-derives the same facts from the raw state. Every caller that needs
 * "what day is it, what is the weather, is it a market day" reads this.
 */
export function seasonOf(state) {
  return {
    day: state.day,
    weather: weatherForDay(state.weatherTable, state.day),
    tomorrow: state.day < SEASON_LENGTH ? weatherForDay(state.weatherTable, state.day + 1) : null,
    marketDay: isMarketDay(state.day),
    festivalWeek: isFestivalWeek(state.day),
    progress: state.day / SEASON_LENGTH,
    goalMet: state.earned >= GOAL_COINS,
  };
}

/** Add earned coins to the pocket and to the season total. */
function creditCoins(state, value) {
  state.coins += value;
  state.earned += value;
}

/**
 * Take `price` coins when the pocket covers it. Returns false without
 * touching the state when it does not.
 */
function debitCoins(state, price) {
  if (state.coins < price) return false;
  state.coins -= price;
  state.spent += price;
  return true;
}

export function todayWeather(state) {
  return seasonOf(state).weather;
}

export function tomorrowWeather(state) {
  return seasonOf(state).tomorrow;
}

export function totalHarvested(state) {
  return Object.values(state.harvests).reduce((sum, n) => sum + n, 0);
}

export function bedReady(bed) {
  return bed.crop !== null && bed.growth >= 1;
}

export function bedStage(bed) {
  if (bed.crop === null) return -1;
  if (bed.growth >= 1) return 4;
  if (bed.growth >= 0.75) return 3;
  if (bed.growth >= 0.45) return 2;
  if (bed.growth >= 0.15) return 1;
  return 0;
}

/** Plant the selected crop in a bed. Returns a short result message. */
export function plantInBed(state, index) {
  const bed = state.beds[index];
  if (!bed) return 'No bed there.';
  if (bed.crop !== null) return 'That bed is already planted.';
  const crop = CROPS[state.selectedCrop];
  if (state.seeds[crop.id] <= 0) return `No ${crop.name} seeds left — buy more below.`;
  state.seeds[crop.id] -= 1;
  bed.crop = crop.id;
  bed.growth = 0;
  bed.weed = false;
  state.stats.planted += 1;
  return `Planted ${crop.name}. Keep it watered!`;
}

/** Pour the can on a bed. Returns a short result message. */
export function waterBed(state, index) {
  const bed = state.beds[index];
  if (!bed) return 'No bed there.';
  if (state.can <= 0) return 'The can is empty — refill at the pond.';
  state.can -= 1;
  bed.moisture = Math.min(100, bed.moisture + WATER_PER_POUR);
  state.stats.watered += 1;
  return 'Splish! The soil drinks it in.';
}

/** Harvest a ready bed. Returns a short result message. */
export function harvestBed(state, index) {
  const bed = state.beds[index];
  if (!bed) return 'No bed there.';
  if (bed.crop === null) return 'Nothing grows here yet.';
  if (bed.growth < 1) return 'Not ready yet — let it grow.';
  const crop = CROPS[bed.crop];
  const value = sellValue(crop, state.day) + festivalBonus(crop, state.day, SEASON_LENGTH);
  creditCoins(state, value);
  state.harvests[crop.id] += 1;
  if (crop.seedBonus > 0) state.seeds[crop.id] += crop.seedBonus;
  bed.crop = null;
  bed.growth = 0;
  bed.fertility = Math.max(0, bed.fertility - 25);
  state.stats.harvested += 1;
  const bonus = crop.seedBonus > 0 ? ` (+${crop.seedBonus} seed back)` : '';
  return `Harvested ${crop.name} for ${value} coins!${bonus}`;
}

/** Pull a weed, or till an empty bed back to full fertility. */
export function trowelBed(state, index) {
  const bed = state.beds[index];
  if (!bed) return 'No bed there.';
  if (bed.weed) {
    bed.weed = false;
    state.stats.weedsPulled += 1;
    return 'Weed pulled. The bed breathes again.';
  }
  if (bed.crop === null && bed.fertility < 100) {
    bed.fertility = 100;
    state.stats.composted += 1;
    return 'Tilled and composted. Fertility restored!';
  }
  if (bed.crop === null) return 'A fine empty bed, ready for seeds.';
  return 'This bed is growing nicely — leave it be.';
}

/** Buy one seed of a crop. Returns a short result message. */
export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (!crop) return 'No such seed.';
  if (!debitCoins(state, crop.seedPrice)) return `Need ${crop.seedPrice} coins for ${crop.name} seeds.`;
  state.seeds[cropId] += 1;
  return `Bought 1 ${crop.name} seed.`;
}

/** Compost an empty bed for coins (shortcut for the trowel action). */
export function compostBed(state, index) {
  const bed = state.beds[index];
  if (!bed || bed.crop !== null) return 'Compost only an empty bed.';
  if (bed.fertility >= 100) return 'This bed is already rich.';
  if (!debitCoins(state, COMPOST_PRICE)) return `Compost costs ${COMPOST_PRICE} coins.`;
  bed.fertility = 100;
  state.stats.composted += 1;
  return 'Composted! Fertility restored to full.';
}

/** Refill the watering can at the pond. */
export function refillCan(state) {
  if (state.can >= CAN_CAPACITY) return 'The can is already full.';
  state.can = CAN_CAPACITY;
  return 'Can refilled at the pond. Glug glug!';
}

/** Apply one tool to one bed; the single entry point for clicks. */
export function applyTool(state, index) {
  if (state.screen !== 'play' || state.paused || state.over) return 'Take your time.';
  let message;
  if (state.tool === TOOLS.plant) message = plantInBed(state, index);
  else if (state.tool === TOOLS.water) message = waterBed(state, index);
  else if (state.tool === TOOLS.harvest) message = harvestBed(state, index);
  else message = trowelBed(state, index);
  state.message = message;
  state.messageAt = Date.now();
  return message;
}

/**
 * End the day: grow every moist bed, dry or rain the soil, sprout weeds,
 * then open the next morning — or the festival results on day 28.
 */
export function endDay(state) {
  if (state.screen !== 'play' || state.over) return null;
  const season = seasonOf(state);
  const weather = season.weather;
  const report = { day: state.day, weather: weather.id, grew: 0, thirsty: 0, weeds: 0, market: season.marketDay };
  const random = makeRandom(state.randomState + state.day * 7919);
  for (const bed of state.beds) {
    if (weather.rain > 0) bed.moisture = Math.min(100, bed.moisture + weather.rain);
    else bed.moisture = Math.max(0, bed.moisture - weather.dry);
    if (bed.crop !== null && !bed.weed && bed.moisture >= MOIST_GROWTH_FLOOR && bed.growth < 1) {
      const fertilityFactor = 0.6 + (bed.fertility / 100) * 0.4;
      bed.growth = Math.min(1, bed.growth + dailyGrowth(CROPS[bed.crop]) * fertilityFactor);
      report.grew += 1;
    }
    if (bed.crop !== null && bed.moisture < MOIST_GROWTH_FLOOR) report.thirsty += 1;
    if (bed.crop === null && !bed.weed && chanceRoll(random, 0.12)) {
      bed.weed = true;
      report.weeds += 1;
    }
  }
  state.randomState += 1;
  state.nightReport = report;
  if (state.day >= SEASON_LENGTH) {
    state.over = true;
    state.screen = 'results';
    state.rating = rateSeason(state);
    state.message = 'The Harvest Festival is here!';
  } else {
    state.day += 1;
    state.message = report.weeds > 0
      ? `Day ${state.day}. Weeds sprouted overnight — pull them with the trowel!`
      : `Day ${state.day}. ${weatherForDay(state.weatherTable, state.day).blurb}`;
  }
  state.messageAt = Date.now();
  return report;
}

/** Festival rating from the season's earnings. */
export function rateSeason(state) {
  const score = state.earned;
  if (score >= 500) return 'Golden Spade — a legendary harvest!';
  if (score >= GOAL_COINS) return 'Master Gardener — the valley sings your name!';
  if (score >= 180) return 'Fine Gardener — a proud, full basket.';
  if (score >= 90) return 'Sprouting Gardener — green shoots of promise.';
  return 'New Gardener — every master starts with one seed.';
}

/** Season progress 0..1 for the calendar bar. */
export function seasonProgress(state) {
  return seasonOf(state).progress;
}
