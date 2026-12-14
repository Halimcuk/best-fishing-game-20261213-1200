// The river rules: spots, casts, bites, the tension reel, the warung ledger.
// Pure state and step functions; rendering and input live elsewhere.
import { BAITS, DAY_END_MINUTES, DAY_START_MINUTES, LEDGER_COIN_GOAL, LEDGER_DAYS, SPECIES, SPOTS, UPGRADES, baitById, speciesById, spotById } from './data.js';
import { createRandom } from './random.js';

export const PHASE_COVER = 'cover';
export const PHASE_SPOT = 'spot';
export const PHASE_CAST = 'cast';
export const PHASE_WAIT = 'wait';
export const PHASE_BITE = 'bite';
export const PHASE_REEL = 'reel';
export const PHASE_CAUGHT = 'caught';
export const PHASE_SHOP = 'shop';
export const PHASE_DUSK = 'dusk';
export const PHASE_DONE = 'done';

export function createWorld(seed) {
  const rng = createRandom(seed ?? 'kahayan-dawn');
  const world = {
    rng,
    phase: PHASE_COVER,
    day: 1,
    minutes: DAY_START_MINUTES,
    coins: 40,
    earnedTotal: 0,
    spotId: 'rungan',
    baitId: 'cacing',
    baitStock: { cacing: 10, udang: 3, seluang: 2, jagung: 4, laron: 3, sendok: 0 },
    upgrades: [],
    basket: [],
    ledger: [],
    speciesSeen: {},
    castPower: 0,
    castDirection: 1,
    castQuality: 0,
    bobberX: 0.62,
    waitTimer: 0,
    biteTimer: 0,
    hooked: null,
    tension: 0,
    lineDistance: 0,
    fishStamina: 0,
    fishRun: 0,
    runTimer: 0,
    splash: 0,
    message: 'Fajar di Sungai Kahayan. Pilih spot, lempar umpan, isi ledger tujuh hari.',
    lastCatch: null,
    dayCatchCount: 0,
    dayEarned: 0,
    castsToday: 0,
    messageTimer: 0,
  };
  return world;
}

export function hasUpgrade(world, id) {
  return world.upgrades.includes(id);
}

export function upgradeAmount(world, stat) {
  let total = 0;
  for (const upgrade of UPGRADES) {
    if (upgrade.stat === stat && hasUpgrade(world, upgrade.id)) total += upgrade.amount;
  }
  return total;
}

export function dayEndMinutes(world) {
  return DAY_END_MINUTES + upgradeAmount(world, 'dusk');
}

export function timeOfDay(world) {
  const span = dayEndMinutes(world) - DAY_START_MINUTES;
  return Math.min(1, Math.max(0, (world.minutes - DAY_START_MINUTES) / span));
}

export function isDawn(world) {
  return world.minutes < DAY_START_MINUTES + 150;
}

export function say(world, text) {
  world.message = text;
  world.messageTimer = 6;
}

export function startWeek(world) {
  world.phase = PHASE_SPOT;
  say(world, 'Hari 1. Arus pelan, kabut tipis. Spot mana pagi ini?');
}

export function chooseSpot(world, spotId) {
  world.spotId = spotById(spotId).id;
  world.phase = PHASE_CAST;
  world.castPower = 0;
  world.castDirection = 1;
  const spot = spotById(world.spotId);
  say(world, spot.name + ' — ' + spot.note + ' Tekan SPASI saat bar di zona hijau.');
}

export function chooseBait(world, baitId) {
  const bait = baitById(baitId);
  if ((world.baitStock[bait.id] || 0) <= 0) {
    say(world, bait.name + ' habis. Beli di warung terapung (tombol W).');
    return false;
  }
  world.baitId = bait.id;
  say(world, 'Umpan: ' + bait.name + '. ' + bait.note);
  return true;
}

// Cast quality: the sweet zone sits at 72% of the bar. A perfect cast lands
// in the deep seam where the bigger fish hold.
export function lockCast(world) {
  const sweet = 0.72;
  const error = Math.abs(world.castPower - sweet);
  world.castQuality = Math.max(0, 1 - error / 0.42);
  world.bobberX = 0.34 + world.castPower * 0.52 + upgradeAmount(world, 'cast') * 0.12;
  world.castsToday += 1;
  const bait = baitById(world.baitId);
  if (!bait.reusable) world.baitStock[bait.id] = Math.max(0, (world.baitStock[bait.id] || 0) - 1);
  advanceTime(world, 14);
  scheduleBite(world);
  world.phase = PHASE_WAIT;
  const label = world.castQuality > 0.92 ? 'Lemparan sempurna, tepat di alur dalam!' : world.castQuality > 0.6 ? 'Lemparan bagus.' : 'Lemparan pendek, dekat perahu.';
  say(world, label + ' Tunggu pelampung bergoyang...');
}

export function biteTable(world) {
  const spot = spotById(world.spotId);
  const bait = baitById(world.baitId);
  const dawn = isDawn(world) ? spot.dawnBias : 1;
  const entries = [];
  for (const fish of SPECIES) {
    if (!fish.spots.includes(spot.id)) continue;
    let weight = 10 / fish.rarity;
    weight *= fish.baits.includes(bait.id) ? 2.6 * bait.power : 0.35;
    weight *= dawn;
    weight *= 0.55 + world.castQuality * (0.5 + fish.rarity * 0.16);
    weight *= 1 + upgradeAmount(world, 'spot');
    if (fish.id === 'arwana' && !isDawn(world)) weight *= 0.25;
    if (fish.id === 'laron') weight = 0;
    entries.push({ item: fish, weight });
  }
  return entries;
}

export function scheduleBite(world) {
  const spot = spotById(world.spotId);
  const bait = baitById(world.baitId);
  const base = world.rng.range(2.2, 6.5);
  world.waitTimer = base / (bait.power * (isDawn(world) ? spot.dawnBias : 1) * (1 + upgradeAmount(world, 'bite')));
}

export function rollHookedFish(world) {
  const fish = world.rng.weighted(biteTable(world)) || SPECIES[0];
  const sizeRoll = Math.pow(world.rng.bell(), 1.25);
  const kg = fish.minKg + (fish.maxKg - fish.minKg) * sizeRoll * (0.75 + world.castQuality * 0.35);
  return { speciesId: fish.id, kg: Math.round(Math.min(fish.maxKg, kg) * 100) / 100 };
}

export function hookFish(world) {
  world.hooked = rollHookedFish(world);
  const fish = speciesById(world.hooked.speciesId);
  world.phase = PHASE_REEL;
  world.tension = 0.35;
  world.lineDistance = 0.82;
  world.fishStamina = 0.55 + fish.fight * 0.75 + world.hooked.kg * 0.05;
  world.fishRun = 0;
  world.runTimer = world.rng.range(0.7, 1.6);
  world.splash = 1;
  say(world, 'Sambar! Sesuatu menarik senar. Tahan untuk menggulung, lepas saat ikan lari.');
}

export function fishValue(world, catchItem) {
  const fish = speciesById(catchItem.speciesId);
  const fresh = 1 + upgradeAmount(world, 'fresh');
  return Math.max(1, Math.round(fish.price * catchItem.kg * fresh));
}

export function landFish(world) {
  const caught = world.hooked;
  const fish = speciesById(caught.speciesId);
  const value = fishValue(world, caught);
  const entry = { day: world.day, speciesId: caught.speciesId, kg: caught.kg, value, spotId: world.spotId, baitId: world.baitId };
  world.basket.push(entry);
  world.ledger.push(entry);
  world.speciesSeen[caught.speciesId] = (world.speciesSeen[caught.speciesId] || 0) + 1;
  world.lastCatch = entry;
  world.dayCatchCount += 1;
  world.hooked = null;
  world.phase = PHASE_CAUGHT;
  world.splash = 1;
  const rare = fish.rarity >= 5 ? ' Langka! Bu Sari bakal melongo.' : '';
  say(world, fish.name + ' ' + caught.kg.toFixed(2) + ' kg masuk keranjang, nilai ' + value + ' koin.' + rare);
}

export function escapeFish(world, reason) {
  world.hooked = null;
  world.phase = PHASE_SPOT;
  world.splash = 0.7;
  say(world, reason);
  checkDayEnd(world);
}

export function advanceTime(world, minutes) {
  world.minutes += minutes;
}

export function checkDayEnd(world) {
  if (world.minutes >= dayEndMinutes(world) && world.phase !== PHASE_REEL) {
    world.phase = PHASE_DUSK;
    say(world, 'Senja. Lampu warung menyala, ledger hari ' + world.day + ' ditutup.');
    return true;
  }
  return false;
}

export function basketValue(world) {
  return world.basket.reduce((sum, item) => sum + item.value, 0);
}

export function sellBasket(world) {
  const total = basketValue(world);
  if (total <= 0) {
    say(world, 'Keranjang kosong. Bu Sari menuang kopi saja.');
    return 0;
  }
  world.coins += total;
  world.earnedTotal += total;
  world.dayEarned += total;
  world.basket = [];
  say(world, 'Terjual semua: +' + total + ' koin. Ledger makin tebal.');
  return total;
}

export function buyBait(world, baitId) {
  const bait = baitById(baitId);
  if (bait.reusable && (world.baitStock[bait.id] || 0) > 0) {
    say(world, bait.name + ' sudah punya, tidak perlu dua.');
    return false;
  }
  if (world.coins < bait.price) {
    say(world, 'Koin kurang untuk ' + bait.name + '.');
    return false;
  }
  world.coins -= bait.price;
  world.baitStock[bait.id] = (world.baitStock[bait.id] || 0) + (bait.reusable ? 1 : 5);
  say(world, 'Beli ' + bait.name + (bait.reusable ? '' : ' x5') + ' seharga ' + bait.price + ' koin.');
  return true;
}

export function buyUpgrade(world, upgradeId) {
  const upgrade = UPGRADES.find((item) => item.id === upgradeId);
  if (!upgrade || hasUpgrade(world, upgrade.id)) return false;
  if (world.coins < upgrade.price) {
    say(world, 'Koin kurang untuk ' + upgrade.name + ' (' + upgrade.price + ').');
    return false;
  }
  world.coins -= upgrade.price;
  world.upgrades.push(upgrade.id);
  say(world, upgrade.name + ' terpasang. ' + upgrade.note);
  return true;
}

export function openWarung(world) {
  world.phase = PHASE_SHOP;
  say(world, 'Warung Terapung Bu Sari — jual hasil, beli umpan dan perlengkapan.');
}

export function closeWarung(world) {
  world.phase = PHASE_SPOT;
  if (!checkDayEnd(world)) say(world, 'Kembali ke sungai. Pilih spot berikutnya.');
}

export function nextDay(world) {
  if (world.day >= LEDGER_DAYS) {
    world.phase = PHASE_DONE;
    const bonus = Math.round(world.earnedTotal * upgradeAmount(world, 'ledger'));
    if (bonus > 0 && !world.ledgerBonusPaid) {
      world.coins += bonus;
      world.ledgerBonusPaid = true;
    }
    say(world, world.earnedTotal >= LEDGER_COIN_GOAL
      ? 'Ledger tujuh hari penuh. Sungai Kahayan membayar yang sabar.'
      : 'Tujuh hari lewat. Ledger belum mencapai target, tapi sungai selalu menunggu.');
    return;
  }
  world.day += 1;
  world.minutes = DAY_START_MINUTES;
  world.dayCatchCount = 0;
  world.dayEarned = 0;
  world.castsToday = 0;
  world.phase = PHASE_SPOT;
  say(world, 'Hari ' + world.day + '. Kabut di atas air, ikan lapar saat fajar.');
}

export function ledgerProgress(world) {
  return {
    days: LEDGER_DAYS,
    goal: LEDGER_COIN_GOAL,
    earned: world.earnedTotal,
    species: Object.keys(world.speciesSeen).length,
    speciesTotal: SPECIES.length,
    spots: SPOTS.length,
    baits: BAITS.length,
    upgrades: UPGRADES.length,
  };
}

// One simulation step. input: { holding } for the reel minigame.
export function stepWorld(world, dt, input) {
  // The day drifts on while you wait and while you fight: roughly one game
  // minute per three real seconds, so dawn spots reward early casts.
  if ([PHASE_WAIT, PHASE_BITE, PHASE_REEL].includes(world.phase)) advanceTime(world, dt * 0.35);
  if (world.messageTimer > 0) world.messageTimer -= dt;
  if (world.splash > 0) world.splash = Math.max(0, world.splash - dt * 0.8);
  if (world.phase === PHASE_CAST) {
    world.castPower += world.castDirection * dt * 0.85;
    if (world.castPower >= 1) { world.castPower = 1; world.castDirection = -1; }
    if (world.castPower <= 0) { world.castPower = 0; world.castDirection = 1; }
  } else if (world.phase === PHASE_WAIT) {
    world.waitTimer -= dt;
    if (world.waitTimer <= 0) {
      world.phase = PHASE_BITE;
      world.biteTimer = 0.85 + upgradeAmount(world, 'hook');
      world.splash = 0.8;
      say(world, 'Pelampung tenggelam! Sentak sekarang (SPASI / klik)!');
    }
  } else if (world.phase === PHASE_BITE) {
    world.biteTimer -= dt;
    if (world.biteTimer <= 0) {
      world.phase = PHASE_SPOT;
      say(world, 'Terlambat, umpan dicuri ikan kecil. Lempar lagi.');
      checkDayEnd(world);
    }
  } else if (world.phase === PHASE_REEL && world.hooked) {
    stepReel(world, dt, Boolean(input && input.holding));
  }
}

// The tension reel: hold to gain line, but holding through a run spikes the
// tension toward the red. Release to bleed tension while the fish rests.
export function stepReel(world, dt, holding) {
  const fish = speciesById(world.hooked.speciesId);
  world.runTimer -= dt;
  if (world.runTimer <= 0) {
    world.fishRun = world.fishRun > 0 ? 0 : (0.5 + fish.fight * 0.8) * world.rng.range(0.7, 1.25);
    world.runTimer = world.fishRun > 0 ? world.rng.range(0.55, 1.15) : world.rng.range(0.8, 1.7);
    if (world.fishRun > 0) world.splash = Math.min(1, world.splash + 0.55);
  }
  const lineBonus = upgradeAmount(world, 'line');
  const reelBonus = upgradeAmount(world, 'reel');
  if (holding) {
    world.tension += dt * (0.34 + world.fishRun * 0.85 - lineBonus * 0.35);
    const gain = dt * (0.16 + reelBonus * 0.22) * (world.fishRun > 0 ? 0.25 : 1);
    world.lineDistance -= gain;
    world.fishStamina -= dt * (world.fishRun > 0 ? 0.05 : 0.16);
  } else {
    world.tension -= dt * 0.55;
    world.lineDistance += dt * world.fishRun * 0.11;
    world.fishStamina -= dt * 0.02;
  }
  world.tension = Math.max(0, world.tension);
  world.lineDistance = Math.min(1.05, world.lineDistance);
  if (world.tension >= 1) {
    escapeFish(world, 'Senar putus! Tegangan lewat batas saat ikan lari. Lepas lebih awal lain kali.');
    return;
  }
  if (world.lineDistance >= 1.04) {
    escapeFish(world, 'Ikan lolos ke akar rambai. Terlalu lama mengulur senar.');
    return;
  }
  if (world.lineDistance <= 0.04 || world.fishStamina <= 0) {
    advanceTime(world, 12);
    landFish(world);
  }
}

export function continueAfterCatch(world) {
  world.phase = PHASE_SPOT;
  if (!checkDayEnd(world)) say(world, 'Pilih spot lagi, atau mampir warung (W) untuk menjual.');
}

// A short deterministic simulation used by main.ts and the screenshot scenes:
// cast, hook and land fish with a patient reel until the basket has weight.
export function simulateDawn(world, casts) {
  startWeek(world);
  const spotCycle = ['rungan', 'rambai', 'lubuk', 'sebangau', 'flamboyan'];
  for (let index = 0; index < casts; index += 1) {
    chooseSpot(world, spotCycle[index % spotCycle.length]);
    world.castPower = 0.72;
    lockCast(world);
    world.waitTimer = 0;
    stepWorld(world, 0.01, {});
    hookFish(world);
    let guard = 0;
    while (world.phase === PHASE_REEL && guard < 4000) {
      const holding = world.fishRun <= 0 && world.tension < 0.72;
      stepWorld(world, 1 / 30, { holding });
      guard += 1;
    }
    if (world.phase === PHASE_CAUGHT) continueAfterCatch(world);
    if (world.phase === PHASE_DUSK) break;
    if (world.phase !== PHASE_SPOT) world.phase = PHASE_SPOT;
  }
  return world;
}
