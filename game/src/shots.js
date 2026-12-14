// Deterministic screenshot scenes behind ?shot=cover|reel|shop|dusk&seed=N.
// Each scene plays the real rules forward, then poses the world so the frame
// shows water, line, fish, counted catch and the ledger or warung at once.
import { DAY_END_MINUTES, DAY_START_MINUTES } from './data.js';
import {
  PHASE_CAUGHT, PHASE_COVER, PHASE_DUSK, PHASE_REEL, PHASE_SHOP, PHASE_SPOT,
  chooseSpot, continueAfterCatch, hookFish, lockCast, openWarung, sellBasket,
  simulateDawn, startWeek, stepWorld,
} from './world.js';

export const SHOT_NAMES = ['cover', 'reel', 'shop', 'dusk'];

function stageCover(world) {
  // A morning already underway behind the title: basket has fish, the ledger
  // has rows, the bobber is out and a toman is leaping beside it.
  simulateDawn(world, 5);
  world.phase = PHASE_COVER;
  world.day = 2;
  world.earnedTotal = 132; // day 1 already sold at the warung
  world.coins = 96;
  world.minutes = DAY_START_MINUTES + 38;
  world.spotId = 'rambai';
  world.bobberX = 0.59;
  world.splash = 0.9;
  return world;
}

function stageReel(world) {
  simulateDawn(world, 3);
  world.minutes = DAY_START_MINUTES + 74;
  world.day = 2;
  chooseSpot(world, 'rambai');
  world.baitId = 'seluang';
  world.castPower = 0.72;
  lockCast(world);
  world.waitTimer = 0;
  stepWorld(world, 0.01, {});
  hookFish(world);
  // Force the hero fish of the frame: a heavy toman mid-run, line taut.
  world.hooked = { speciesId: 'toman', kg: 4.86 };
  world.phase = PHASE_REEL;
  world.tension = 0.68;
  world.lineDistance = 0.58;
  world.fishRun = 1.1;
  world.runTimer = 0.9;
  world.splash = 1;
  world.message = 'Toman besar lari ke akar rambai!';
  return world;
}

function stageShop(world) {
  simulateDawn(world, 7);
  world.day = 3;
  world.minutes = DAY_START_MINUTES + 320;
  world.coins = Math.max(world.coins, 132);
  world.earnedTotal = 248; // two dawns already in the ledger
  if (world.basket.length === 0) {
    world.basket.push(
      { day: 3, speciesId: 'baung', kg: 2.4, value: 62, spotId: 'lubuk', baitId: 'udang' },
      { day: 3, speciesId: 'jelawat', kg: 1.85, value: 52, spotId: 'rungan', baitId: 'jagung' },
      { day: 3, speciesId: 'udang', kg: 0.32, value: 18, spotId: 'rungan', baitId: 'cacing' },
    );
  }
  openWarung(world);
  world.phase = PHASE_SHOP;
  return world;
}

function stageDusk(world) {
  simulateDawn(world, 9);
  world.day = 3;
  world.minutes = DAY_END_MINUTES - 6;
  // Guarantee a full-looking page even on an unlucky seed.
  if (world.ledger.length < 5) {
    const extras = [
      { day: 3, speciesId: 'toman', kg: 3.92, value: 133, spotId: 'rambai', baitId: 'seluang' },
      { day: 3, speciesId: 'baung', kg: 2.15, value: 56, spotId: 'lubuk', baitId: 'udang' },
      { day: 3, speciesId: 'gurami', kg: 1.44, value: 46, spotId: 'rambai', baitId: 'laron' },
      { day: 3, speciesId: 'jelawat', kg: 1.7, value: 48, spotId: 'rungan', baitId: 'jagung' },
      { day: 3, speciesId: 'lais', kg: 0.42, value: 13, spotId: 'rungan', baitId: 'udang' },
    ];
    for (const extra of extras) {
      world.ledger.push(extra);
      world.speciesSeen[extra.speciesId] = (world.speciesSeen[extra.speciesId] || 0) + 1;
    }
  }
  world.ledger.forEach((entry) => { entry.day = 3; });
  if (world.earnedTotal < 240) {
    world.earnedTotal = 386;
    world.coins = Math.max(world.coins, 214);
  }
  world.basket = []; // sold to Bu Sari before the lamps came on
  world.phase = PHASE_DUSK;
  world.message = 'Senja hari 3. Ledger ditutup, lampu warung menyala.';
  return world;
}

export function stageShot(name, world) {
  if (name === 'reel') return stageReel(world);
  if (name === 'shop') return stageShop(world);
  if (name === 'dusk') return stageDusk(world);
  return stageCover(world);
}

// Kept for callers that stage by hand: a fresh week at first light.
export function freshDawn(world) {
  startWeek(world);
  world.phase = PHASE_SPOT;
  if (world.phase === PHASE_CAUGHT) continueAfterCatch(world);
  sellBasket(world);
  return world;
}
