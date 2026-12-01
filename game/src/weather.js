// Sunpetal Hollow — season calendar and weather.
// One season is 28 days in four weeks. Weather is rolled per day from the game's
// seeded random stream, so a season replays exactly the same way from its seed.
// Rain waters every bed for free; sun dries the soil faster; cloud is gentle.

export const SEASON_NAME = 'Verdant Season';
export const SEASON_LENGTH = 28;
export const DAYS_PER_WEEK = 7;

export const WEATHERS = {
  sunny: { id: 'sunny', name: 'Sunny', icon: '☀', dry: 35, rain: 0, blurb: 'Bright sun. Soil dries fast.' },
  cloudy: { id: 'cloudy', name: 'Cloudy', icon: '☁', dry: 20, rain: 0, blurb: 'Soft grey light. Soil dries slowly.' },
  rainy: { id: 'rainy', name: 'Rain', icon: '☂', dry: 0, rain: 45, blurb: 'Rain waters every bed for free.' },
};

/** Roll tomorrow's weather from a random function returning 0..1. */
export function rollWeather(random) {
  const roll = random();
  if (roll < 0.55) return 'sunny';
  if (roll < 0.8) return 'cloudy';
  return 'rainy';
}

/** Weather for a day number (1-based) inside a pre-rolled season table. */
export function weatherForDay(table, day) {
  return WEATHERS[table[day - 1]] ?? WEATHERS.sunny;
}

/** Build the whole season's weather table up front, from the seeded stream. */
export function buildSeasonTable(random) {
  const table = [];
  for (let day = 1; day <= SEASON_LENGTH; day++) table.push(rollWeather(random));
  return table;
}

/** True on market days (every 7th day): harvests sell for +20%. */
export function isMarketDay(day) {
  return day % DAYS_PER_WEEK === 0;
}

/** True in the final week, when the harvest festival nears. */
export function isFestivalWeek(day) {
  return day > SEASON_LENGTH - DAYS_PER_WEEK;
}

/** Week number (1..4) of a day. */
export function weekOf(day) {
  return Math.ceil(day / DAYS_PER_WEEK);
}

/** Short label for the calendar cell of a day. */
export function dayLabel(day) {
  return `D${day}`;
}
