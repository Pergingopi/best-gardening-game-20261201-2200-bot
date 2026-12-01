// Sunpetal Hollow — a tiny seeded random stream (mulberry32).
// Screenshot states and whole seasons replay exactly from one seed number.

export function makeRandom(seed) {
  let value = seed >>> 0;
  return function nextRandom() {
    value = (value + 0x6d2b79f5) >>> 0;
    let mixed = value;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one item from a list with the stream. */
export function pickFrom(random, list) {
  return list[Math.floor(random() * list.length)];
}

/** Chance roll: true with probability `chance` (0..1). */
export function chanceRoll(random, chance) {
  return random() < chance;
}
