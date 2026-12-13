// Screenshot scenes behind ?shot=cover|reel|shop|dusk. Each stages a real moment of the game
// with the game's own functions — recordCatch stamps the ledger, sellAll pays the warung price —
// so the frame is what playing really looks like, and the same seed always gives the same frame.
import { speciesById } from './data.js';
import { PHASE, recordCatch, sellAll, startDay } from './world.js';

function morningLedger(world) {
  // A dawn already fished: five stamped catches, one sold cheap at first light.
  world.clock = 372;
  recordCatch(world, speciesById('baung'), 1.84);
  world.clock = 418;
  recordCatch(world, speciesById('jelawat'), 0.92);
  world.clock = 455;
  recordCatch(world, speciesById('gabus'), 1.36);
  sellAll(world);
  world.clock = 512;
  recordCatch(world, speciesById('patin'), 2.61);
  world.clock = 548;
  recordCatch(world, speciesById('kelabau'), 0.64);
  world.clock = 586;
  recordCatch(world, speciesById('lais'), 0.48);
  world.perfectHooks = 2;
  world.casts = 9;
}

function hookFish(world, speciesId, kg, distance, tension, surge) {
  world.fish = {
    species: speciesById(speciesId),
    kg,
    distance,
    tension,
    surge,
    telegraph: false,
    surgeT: surge ? 0.8 : 1.6,
    slackT: 0,
    leapT: surge ? 1 : 0.55,
    perfect: true,
  };
  world.phase = PHASE.REELING;
}

/** Set world to the named scene and return the ui flags to draw it with. */
export function stageShot(name, world) {
  startDay(world, false);
  const ui = { shop: false, help: false, paused: false, muted: false };
  if (name === 'reel') {
    morningLedger(world);
    world.clock = 706; // 11:46, the warung price climbing toward lunch
    world.spotIndex = 3; // Bawah Jembatan
    world.rain = true;
    world.castX = 0.86;
    hookFish(world, 'toman', 3.42, 58, 74, true);
    world.message = 'Toman besar berlari di bawah jembatan — lepas gulungan!';
    world.messageT = 9;
    return ui;
  }
  if (name === 'shop') {
    morningLedger(world);
    world.clock = 724; // 12:04, Ibu Sari pays the lunch peak
    world.spotIndex = 2;
    world.phase = PHASE.READY;
    world.owned.add('senar-nilon');
    world.owned.add('petromaks');
    ui.shop = true;
    world.message = 'Jam makan siang: harga warung di puncaknya.';
    world.messageT = 9;
    return ui;
  }
  if (name === 'dusk') {
    morningLedger(world);
    world.clock = 664;
    recordCatch(world, speciesById('toman'), 3.42);
    world.clock = 721;
    sellAll(world);
    world.clock = 812;
    recordCatch(world, speciesById('gurami'), 1.18);
    world.clock = 902;
    recordCatch(world, speciesById('baung'), 2.24);
    world.clock = 1080;
    world.spotIndex = 4;
    world.phase = PHASE.DAYEND;
    world.messageT = 0;
    return ui;
  }
  // cover: dawn at Lubuk Riam, a baung leaping on the line, the ledger already counting
  morningLedger(world);
  world.clock = 398; // 06:38, gold light on the rapids pool
  world.spotIndex = 1;
  world.castX = 0.78;
  hookFish(world, 'baung', 2.87, 66, 46, true);
  world.message = 'Baung 2,9 kg melompat di ujung senar di Lubuk Riam!';
  world.messageT = 9;
  return ui;
}
