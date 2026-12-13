// mechanics.js — Emberfin pure game logic: species table, spots, baits, quests,
// weighted species picking, catch rolls and the tension-reel fight simulation.
// No DOM, no canvas: everything here is unit-testable headlessly.

// Deterministic seeded RNG (mulberry32) so ?seed=N reproduces a day exactly.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Rarity tiers: stars shown on the catch card, base coin value per kilogram.
export const RARITIES = [
  { name: 'Common', stars: 1, coinPerKg: 6, color: '#b8c4ce' },
  { name: 'Uncommon', stars: 2, coinPerKg: 12, color: '#7fd08a' },
  { name: 'Rare', stars: 3, coinPerKg: 26, color: '#5ab0e8' },
  { name: 'Epic', stars: 4, coinPerKg: 55, color: '#c07fe8' },
  { name: 'Legendary', stars: 5, coinPerKg: 130, color: '#ffc94d' },
];

// Twelve species. `spots` lists where each can be hooked (0 shallows, 1 reeds,
// 2 deep). `weight` is the base encounter weight before spot/bait modifiers.
// body/fin/belly are the drawn colors; shape picks the silhouette painter.
export const SPECIES = [
  { id: 'minnow', name: 'Ember Minnow', rarity: 0, spots: [0, 1], weight: 30, kg: [0.05, 0.3], cm: [6, 14], shape: 'slim', body: '#e8a34d', fin: '#c97a2e', belly: '#ffe3b0', fight: 0.5 },
  { id: 'perch', name: 'Sunset Perch', rarity: 0, spots: [0, 1, 2], weight: 26, kg: [0.2, 0.9], cm: [14, 32], shape: 'perch', body: '#d97b3f', fin: '#8a4a24', belly: '#ffd9a0', fight: 0.8 },
  { id: 'bluegill', name: 'Dusk Bluegill', rarity: 0, spots: [0, 1], weight: 22, kg: [0.15, 0.7], cm: [12, 26], shape: 'round', body: '#4d7fa8', fin: '#2e4f6e', belly: '#cfe4f2', fight: 0.7 },
  { id: 'catfish', name: 'Mudwhisker Catfish', rarity: 1, spots: [0, 2], weight: 14, kg: [0.8, 3.2], cm: [30, 62], shape: 'catfish', body: '#6e6257', fin: '#4a4038', belly: '#cfc2b2', fight: 1.2 },
  { id: 'trout', name: 'Rainbow Trout', rarity: 1, spots: [1, 2], weight: 13, kg: [0.5, 2.4], cm: [28, 58], shape: 'trout', body: '#7fae8e', fin: '#d96a8a', belly: '#f2e8d8', fight: 1.3 },
  { id: 'pike', name: 'Reed Pike', rarity: 1, spots: [1], weight: 11, kg: [0.9, 3.8], cm: [42, 84], shape: 'pike', body: '#5d7a3a', fin: '#3c5224', belly: '#e4e8c8', fight: 1.5 },
  { id: 'koi', name: 'Golden Koi', rarity: 2, spots: [0, 1], weight: 6, kg: [0.6, 2.2], cm: [30, 60], shape: 'koi', body: '#f2b13c', fin: '#fff3d6', belly: '#fff8e6', fight: 1.4 },
  { id: 'sturgeon', name: 'Ancient Sturgeon', rarity: 2, spots: [2], weight: 5, kg: [3.0, 9.5], cm: [80, 150], shape: 'sturgeon', body: '#7a8288', fin: '#4c545a', belly: '#d8dee2', fight: 2.0 },
  { id: 'moonfish', name: 'Moonfin', rarity: 2, spots: [1, 2], weight: 5, kg: [0.4, 1.6], cm: [24, 48], shape: 'round', body: '#a8c8e8', fin: '#e8f2ff', belly: '#ffffff', fight: 1.6 },
  { id: 'emberfin', name: 'Emberfin', rarity: 3, spots: [2], weight: 2.6, kg: [1.2, 4.5], cm: [40, 78], shape: 'trout', body: '#e85a2e', fin: '#ffb03a', belly: '#ffe0b8', fight: 2.2 },
  { id: 'void eel', name: 'Void Eel', rarity: 3, spots: [2], weight: 2.2, kg: [0.8, 3.0], cm: [70, 140], shape: 'eel', body: '#3a2e5e', fin: '#7a5fd0', belly: '#8a7fc0', fight: 2.4 },
  { id: 'leviathan', name: 'Old Emberback', rarity: 4, spots: [2], weight: 0.9, kg: [8.0, 18.0], cm: [140, 220], shape: 'sturgeon', body: '#8a4a2e', fin: '#ffc94d', belly: '#f2d8b0', fight: 3.0 },
];

// Three fishing spots along the lake. castRange is where the bobber may land
// (fraction of the water span); rareBoost multiplies rare+ encounter weights.
export const SPOTS = [
  { name: 'Dock Shallows', key: '1', castRange: [0.06, 0.38], rareBoost: 1.0, blurb: 'Warm shallows by the dock. Steady, friendly fish.' },
  { name: 'Reed Beds', key: '2', castRange: [0.36, 0.68], rareBoost: 1.5, blurb: 'Pike and trout hunt between the reeds.' },
  { name: 'Deep Water', key: '3', castRange: [0.64, 0.97], rareBoost: 2.4, blurb: 'Dark and deep. Legends sleep down there.' },
];

// Three baits. rareBoost multiplies rare+ weights; biteSpeed shortens the wait.
export const BAITS = [
  { name: 'Worm', stock: Infinity, rareBoost: 1.0, biteSpeed: 1.0, color: '#d98a6a', blurb: 'Reliable. Fish never say no to a worm.' },
  { name: 'Silver Lure', stock: 6, rareBoost: 1.8, biteSpeed: 0.8, color: '#d8e2ea', blurb: 'Flashes like a fleeing minnow. Predators bite.' },
  { name: 'Glow Bait', stock: 4, rareBoost: 5.0, biteSpeed: 0.65, color: '#9fe87a', blurb: 'Glows at dusk. Strange things rise for it.' },
];

// Sequential day quests. check(stats) decides completion; reward is paid once.
export const QUESTS = [
  { text: 'Catch 3 fish', coins: 15, bait: null, check: (s) => s.catches >= 3 },
  { text: 'Land a fish over 2 kg', coins: 25, bait: 1, check: (s) => s.bestKg >= 2 },
  { text: 'Catch 8 fish', coins: 40, bait: 2, check: (s) => s.catches >= 8 },
  { text: 'Land a Rare (3★) or better', coins: 60, bait: 1, check: (s) => s.bestRarity >= 2 },
  { text: 'Total catch weight 15 kg', coins: 90, bait: 2, check: (s) => s.totalKg >= 15 },
  { text: 'Fill 8 Fishdex pages', coins: 150, bait: 2, check: (s) => s.dexCount >= 8 },
];

// Encounter weight of one species at a spot with a bait (0 when absent there).
export function encounterWeight(species, spotIndex, baitIndex) {
  if (!species.spots.includes(spotIndex)) return 0;
  let w = species.weight;
  if (species.rarity >= 2) w *= SPOTS[spotIndex].rareBoost * BAITS[baitIndex].rareBoost;
  else if (species.rarity === 1) w *= Math.sqrt(SPOTS[spotIndex].rareBoost * BAITS[baitIndex].rareBoost);
  return w;
}

// Pick which species takes the bait, weighted by spot and bait.
export function pickSpecies(rng, spotIndex, baitIndex) {
  const pool = SPECIES.map((s) => ({ s, w: encounterWeight(s, spotIndex, baitIndex) }))
    .filter((e) => e.w > 0);
  const total = pool.reduce((sum, e) => sum + e.w, 0);
  let roll = rng() * total;
  for (const e of pool) {
    roll -= e.w;
    if (roll <= 0) return e.s;
  }
  return pool[pool.length - 1].s;
}

// Roll a concrete catch: weight/length skew small, coins from rarity and size.
export function rollCatch(rng, species) {
  const t = Math.pow(rng(), 1.35);
  const kg = species.kg[0] + t * (species.kg[1] - species.kg[0]);
  const cm = species.cm[0] + t * (species.cm[1] - species.cm[0]);
  const coins = Math.max(1, Math.round(kg * RARITIES[species.rarity].coinPerKg * (0.9 + rng() * 0.3)));
  return { species, kg, cm, coins, sizeT: t };
}

// --- The reel fight -------------------------------------------------------
// Tension 0..100. Holding reels in (tension up, distance down); releasing
// eases off. The green zone [35, 75] drains stamina and closes distance.
// Above 92 the line strains toward snapping; below 12 the fish shakes free.
export const TENSION = { greenLo: 35, greenHi: 75, snapAt: 92, slackAt: 12 };

export function makeFight(catchRoll) {
  const power = catchRoll.species.fight * (0.7 + catchRoll.sizeT * 0.8);
  return {
    tension: 45,
    stamina: 100,
    distance: 1, // 1 = far out at the bobber, 0 = at the dock
    power,
    strainTime: 0,
    slackTime: 0,
    surge: 0,
    surgeTimer: 1.2,
    outcome: null, // 'caught' | 'snapped' | 'escaped'
  };
}

// Advance the fight by dt seconds. rng drives surges. Returns the outcome.
export function stepFight(fight, holding, dt, rng) {
  if (fight.outcome) return fight.outcome;
  fight.surgeTimer -= dt;
  if (fight.surgeTimer <= 0) {
    fight.surge = (0.5 + rng()) * fight.power;
    fight.surgeTimer = 1.1 + rng() * 1.8 / fight.power;
  }
  fight.surge = Math.max(0, fight.surge - dt * 2.2);
  const reelPull = holding ? 46 : -38;
  const fishPull = fight.surge * 11 - 4;
  fight.tension = clamp(fight.tension + (reelPull + fishPull) * dt, 0, 100);

  const inGreen = fight.tension >= TENSION.greenLo && fight.tension <= TENSION.greenHi;
  if (inGreen) {
    fight.stamina -= dt * (15 + (holding ? 8 : 0));
    fight.distance -= dt * (holding ? 0.095 : 0.03);
  } else if (fight.tension > TENSION.greenHi) {
    fight.stamina -= dt * 5;
    fight.distance -= dt * 0.05;
  } else {
    fight.distance += dt * 0.045 * fight.power; // fish runs while you ease off
  }
  fight.distance = clamp(fight.distance, 0, 1.15);

  if (fight.tension >= TENSION.snapAt) fight.strainTime += dt;
  else fight.strainTime = Math.max(0, fight.strainTime - dt * 2);
  if (fight.tension <= TENSION.slackAt) fight.slackTime += dt;
  else fight.slackTime = Math.max(0, fight.slackTime - dt * 2);

  if (fight.strainTime > 0.85) fight.outcome = 'snapped';
  else if (fight.slackTime > 1.1) fight.outcome = 'escaped';
  else if (fight.stamina <= 0 || fight.distance <= 0.02) fight.outcome = 'caught';
  return fight.outcome;
}

// Day-end star rating from coins earned and dex pages filled.
export function dayStars(coins, dexCount) {
  if (coins >= 420 || dexCount >= 10) return 3;
  if (coins >= 200 || dexCount >= 6) return 2;
  if (coins >= 60 || dexCount >= 3) return 1;
  return 0;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
