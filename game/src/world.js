// The day itself: one Kahayan dawn-to-dusk ledger. Cast, wait, read the bite, hook, then reel
// against a fish that surges in telegraphed runs — hold while it rests, give line while it
// runs. Every catch is stamped into the log and held in the keep-net until Ibu Sari's floating
// warung pays the hour's price for it. Pure state and rules; render.js only draws this.
import {
  BAITS, DAY_END, DAY_START, SPECIES, SPOTS, START_RP, TARGET_RP, UPGRADES,
  formatClock, formatRp, priceMultiplierAt, speciesById,
} from './data.js';
import { makeRng, pickWeighted } from './random.js';

export const PHASE = {
  TITLE: 'title', READY: 'ready', CHARGING: 'charging', FLYING: 'flying', WAITING: 'waiting',
  BITE: 'bite', REELING: 'reeling', CAUGHT: 'caught', DAYEND: 'dayend',
};
const MIN_PER_SECOND = 2; // one real second is two river minutes; a day is about six minutes

export function createWorld(seed) {
  const world = {
    seed,
    rng: makeRng(seed),
    day: 1,
    clock: DAY_START,
    money: START_RP,
    spotIndex: 1, // Lubuk Riam at first light
    baitIndex: 1, // udang sungai
    baitStock: {},
    owned: new Set(),
    phase: PHASE.TITLE,
    aim: 0.62, // 0 near bank .. 1 far water, set by mouse or arrow keys
    power: 0,
    powerDir: 1,
    castX: 0.62, // where the bobber landed, same scale as aim
    flyT: 0,
    waitT: 0,
    biteAt: 0,
    biteWindow: 0,
    nibbles: 0,
    fish: null, // the hooked fish: species, kg, distance, tension, surge state
    lastCatch: null,
    caughtCount: 0,
    caughtKg: 0,
    soldRp: 0,
    photoRp: 0,
    casts: 0,
    perfectHooks: 0,
    lostFish: 0,
    best: null, // {name, kg}
    keep: [], // {speciesId, kg, caughtAt}
    log: [], // {clock, text, rp} newest first, the day's ledger
    message: '',
    messageT: 0,
    rain: false,
    rainUntil: 0,
    nextRainAt: 0,
    particles: [],
    time: 0,
  };
  for (const bait of BAITS) world.baitStock[bait.id] = bait.start;
  scheduleRain(world);
  return world;
}

function scheduleRain(world) {
  // One or two rain spells a day, seeded: rain wakes the baung, lele and betok.
  world.nextRainAt = DAY_START + 90 + world.rng() * 420;
  world.rainUntil = 0;
  world.rain = false;
}

/** Derived gear stats from the nine upgrades. */
export function gearStats(world) {
  const stats = { reel: 1, line: 1, rod: 0, boat: 0, ice: 0, lamp: 0 };
  for (const up of UPGRADES) {
    if (!world.owned.has(up.id)) continue;
    if (up.stat === 'reel' || up.stat === 'line') stats[up.stat] += up.add;
    else stats[up.stat] += up.add;
  }
  return stats;
}

export function say(world, text, seconds = 3.2) {
  world.message = text;
  world.messageT = seconds;
}

export function startDay(world, keepGear) {
  const { money, owned, day } = world;
  const fresh = createWorld(world.seed + day * 7919);
  Object.assign(world, fresh);
  world.day = day;
  if (keepGear) {
    world.money = money;
    world.owned = owned;
    for (const bait of BAITS) world.baitStock[bait.id] += 4;
  }
  world.phase = PHASE.READY;
  say(world, 'Fajar di Sungai Kahayan. Target hari ini ' + formatRp(TARGET_RP) + ' buat sewa perahu.', 4.5);
}

export function travelTo(world, spotIndex) {
  if (world.phase !== PHASE.READY && world.phase !== PHASE.CAUGHT) return false;
  if (spotIndex === world.spotIndex) return false;
  const minutes = gearStats(world).boat ? 8 : 20;
  world.spotIndex = spotIndex;
  world.clock += minutes;
  world.phase = PHASE.READY;
  world.fish = null;
  say(world, 'Klotok meluncur ke ' + SPOTS[spotIndex].name + ' (' + minutes + ' menit). ' + SPOTS[spotIndex].note + '.');
  checkDayEnd(world);
  return true;
}

export function cycleBait(world, dir) {
  world.baitIndex = (world.baitIndex + dir + BAITS.length) % BAITS.length;
  const bait = BAITS[world.baitIndex];
  say(world, 'Umpan: ' + bait.name + ' (stok ' + world.baitStock[bait.id] + ')', 1.8);
}

export function beginCharge(world) {
  if (world.phase !== PHASE.READY) return false;
  const bait = BAITS[world.baitIndex];
  if (world.baitStock[bait.id] <= 0) {
    say(world, bait.name + ' habis. Beli di warung apung (tombol TOKO / B) atau ganti umpan (Q/E).');
    return false;
  }
  world.phase = PHASE.CHARGING;
  world.power = 0;
  world.powerDir = 1;
  return true;
}

export function releaseCast(world, audio) {
  if (world.phase !== PHASE.CHARGING) return false;
  const bait = BAITS[world.baitIndex];
  world.baitStock[bait.id] -= 1;
  world.casts += 1;
  // Power and aim together place the bobber; a full-power cast reaches the far water.
  world.castX = Math.max(0.08, Math.min(1, world.aim * (0.45 + world.power * 0.65)));
  world.phase = PHASE.FLYING;
  world.flyT = 0;
  if (audio) audio.castWhoosh();
  return true;
}

/** Which species are feeding here, on this bait, at this hour, in this weather. */
export function feedingTable(world) {
  const bait = BAITS[world.baitIndex];
  const zone = world.castX < 0.38 ? 0 : world.castX < 0.72 ? 1 : 2;
  const entries = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(world.spotIndex)) continue;
    if (world.clock < sp.hours[0] || world.clock > sp.hours[1]) continue;
    let weight = 12 / (1 + sp.fight * 3.4);
    if (sp.baits.includes(bait.family)) weight *= 3.2;
    else weight *= 0.25;
    const spotDepth = SPOTS[world.spotIndex].depth;
    if (zone === spotDepth) weight *= 1.5;
    if (zone === 2 && sp.fight > 0.55) weight *= 1.8; // the far water holds the heavy fish
    if (zone === 0 && sp.fight > 0.55) weight *= 0.35;
    if (world.rain && sp.rain > 0) weight *= 1 + sp.rain * 1.6;
    if (sp.protected) weight *= 0.16; // the arwana is a dawn rumour, not a plan
    entries.push({ value: sp, weight });
  }
  return entries;
}

function rollFish(world) {
  const table = feedingTable(world);
  if (!table.length) return null;
  const sp = pickWeighted(world.rng, table);
  const t = Math.pow(world.rng(), 2.1); // most fish are ordinary, a few are the story
  const kg = sp.kg[0] + (sp.kg[1] - sp.kg[0]) * t;
  return { species: sp, kg };
}

export function hookAttempt(world, audio) {
  if (world.phase === PHASE.WAITING) {
    say(world, 'Terlalu cepat — belum ada gigitan. Tunggu pelampung tenggelam dan tanda !', 2.4);
    return 'early';
  }
  if (world.phase !== PHASE.BITE) return null;
  const rolled = rollFish(world);
  if (!rolled) {
    world.phase = PHASE.READY;
    say(world, 'Ikan lepas sebelum terkait. Lempar lagi.');
    return 'missed';
  }
  const perfect = world.biteWindow > 0.45;
  if (perfect) world.perfectHooks += 1;
  world.fish = {
    species: rolled.species,
    kg: rolled.kg,
    distance: 26 + world.castX * 40, // metres of line out
    tension: perfect ? 22 : 38,
    surge: false,
    telegraph: false,
    surgeT: 1 + world.rng() * 1.4,
    slackT: 0,
    leapT: 0,
    perfect,
  };
  world.phase = PHASE.REELING;
  say(world, (perfect ? 'Terkait sempurna! ' : 'Terkait! ') + 'Tahan untuk menggulung, lepas saat ikan berlari.', 2.6);
  if (audio) { audio.hookSet(); audio.splash(true); }
  splash(world, 26);
  return 'hooked';
}

export function splash(world, count) {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x: world.castX, y: 0, vx: (world.rng() - 0.5) * 0.24, vy: -(0.25 + world.rng() * 0.55),
      life: 0.5 + world.rng() * 0.5, size: 1.5 + world.rng() * 3,
    });
  }
}

/** Stamp a landed fish into the ledger and the keep-net (or photograph and release it). */
export function recordCatch(world, species, kg, audio) {
  world.caughtCount += 1;
  world.caughtKg += kg;
  world.lastCatch = { species, kg, at: world.clock };
  if (!world.best || kg > world.best.kg) world.best = { name: species.name, kg };
  if (species.protected) {
    world.photoRp += species.photoRp;
    world.money += species.photoRp;
    world.log.unshift({
      clock: world.clock,
      text: species.name + ' ' + kg.toFixed(2) + ' kg — difoto lalu dilepas',
      rp: species.photoRp,
    });
    say(world, 'Arwana Merah! Dilindungi — difoto, dilepas, Ibu Sari bayar foto ' + formatRp(species.photoRp) + '.', 4);
  } else {
    world.keep.push({ speciesId: species.id, kg, caughtAt: world.clock });
    const worth = fishValue(world, { speciesId: species.id, kg, caughtAt: world.clock });
    world.log.unshift({
      clock: world.clock,
      text: species.name + ' ' + kg.toFixed(2) + ' kg masuk keramba',
      rp: worth,
    });
    say(world, species.name + ' ' + kg.toFixed(2) + ' kg tertangkap! Nilai warung sekarang ' + formatRp(worth) + '.', 3.6);
  }
  if (audio) audio.catchChime();
}

/** What one kept fish fetches right now: kilo price, the hour multiplier, and freshness. */
export function fishValue(world, kept) {
  const sp = speciesById(kept.speciesId);
  const ageHours = Math.max(0, (world.clock - kept.caughtAt) / 60);
  const freshness = Math.max(0.55, 1 - ageHours * (gearStats(world).ice ? 0.03 : 0.06));
  return sp.price * kept.kg * priceMultiplierAt(world.clock) * freshness;
}

export function keepNetValue(world) {
  return world.keep.reduce((sum, kept) => sum + fishValue(world, kept), 0);
}

export function sellAll(world, audio) {
  if (!world.keep.length) {
    say(world, 'Keramba kosong. Ibu Sari menunggu ikan, bukan cerita.', 2.4);
    return 0;
  }
  const total = Math.round(keepNetValue(world));
  const count = world.keep.length;
  const mult = priceMultiplierAt(world.clock);
  world.keep = [];
  world.clock += 6; // easing the klotok alongside the warung and weighing the net takes time
  world.money += total;
  world.soldRp += total;
  world.log.unshift({
    clock: world.clock,
    text: 'Jual ' + count + ' ikan ke Warung Apung Ibu Sari (harga x' + mult.toFixed(2) + ')',
    rp: total,
  });
  say(world, 'Terjual ' + count + ' ikan: ' + formatRp(total) + ' (harga warung x' + mult.toFixed(2) + ').', 3.6);
  if (audio) audio.till();
  return total;
}

export function buyBait(world, baitId, audio) {
  const bait = BAITS.find((b) => b.id === baitId);
  if (!bait || world.money < bait.price) {
    say(world, 'Uang tidak cukup untuk ' + (bait ? bait.name : 'umpan itu') + '.', 2.2);
    return false;
  }
  world.money -= bait.price;
  world.baitStock[bait.id] += bait.pack;
  say(world, 'Beli ' + bait.name + ' x' + bait.pack + ' — ' + formatRp(bait.price) + '.', 2.2);
  if (audio) audio.till();
  return true;
}

export function buyUpgrade(world, upgradeId, audio) {
  const up = UPGRADES.find((u) => u.id === upgradeId);
  if (!up || world.owned.has(up.id)) return false;
  if (world.money < up.price) {
    say(world, up.name + ' harganya ' + formatRp(up.price) + ' — jual ikan dulu, apalagi menjelang makan siang.', 2.8);
    return false;
  }
  world.money -= up.price;
  world.owned.add(up.id);
  world.log.unshift({ clock: world.clock, text: 'Beli ' + up.name, rp: -up.price });
  say(world, up.name + ' terpasang: ' + up.note + '.', 3);
  if (audio) audio.till();
  return true;
}

function checkDayEnd(world) {
  if (world.clock >= DAY_END && world.phase !== PHASE.DAYEND) {
    world.clock = DAY_END;
    world.phase = PHASE.DAYEND;
    world.fish = null;
    return true;
  }
  return false;
}

/** The day's verdict at dusk, against the boat-rent target. */
export function dayGrade(world) {
  const worth = world.soldRp + world.photoRp + Math.round(keepNetValue(world));
  if (worth >= TARGET_RP * 1.6) return { grade: 'S', worth, line: 'Ibu Sari sampai membuka buku utang baru. Hari legendaris di Kahayan.' };
  if (worth >= TARGET_RP) return { grade: 'A', worth, line: 'Sewa perahu lunas, masih ada sisa buat kopi dan gorengan.' };
  if (worth >= TARGET_RP * 0.65) return { grade: 'B', worth, line: 'Hampir. Besok jual lebih dekat ke jam makan siang.' };
  if (worth >= TARGET_RP * 0.35) return { grade: 'C', worth, line: 'Keramba belum penuh. Coba spot dalam dan umpan hidup.' };
  return { grade: 'D', worth, line: 'Sungai menang hari ini. Fajar besok, coba lagi.' };
}

/**
 * Advance the world. input.holding is the mouse button or Space: it charges the cast, and
 * while reeling it is the whole fight — hold to gain line, release to bleed tension.
 */
export function updateWorld(world, dt, input, audio) {
  world.time += dt;
  if (world.messageT > 0) world.messageT -= dt;
  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 1.6 * dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  if (world.phase === PHASE.TITLE || world.phase === PHASE.DAYEND) return;

  world.clock += dt * MIN_PER_SECOND;
  if (!world.rain && world.clock >= world.nextRainAt && world.clock < DAY_END - 60) {
    world.rain = true;
    world.rainUntil = world.clock + 45 + world.rng() * 60;
    say(world, 'Hujan turun di Kahayan — baung, lele dan betok naik mencari makan.', 3.6);
  } else if (world.rain && world.clock >= world.rainUntil) {
    world.rain = false;
    world.nextRainAt = world.clock + 240 + world.rng() * 240;
    say(world, 'Hujan reda. Sungai kembali tenang.', 2.6);
  }
  if (checkDayEnd(world)) return;

  const stats = gearStats(world);
  switch (world.phase) {
    case PHASE.CHARGING: {
      world.power += world.powerDir * dt * 0.85;
      if (world.power >= 1) { world.power = 1; world.powerDir = -1; }
      if (world.power <= 0) { world.power = 0; world.powerDir = 1; }
      break;
    }
    case PHASE.FLYING: {
      world.flyT += dt * 1.7;
      if (world.flyT >= 1) {
        world.phase = PHASE.WAITING;
        world.waitT = 0;
        world.nibbles = 0;
        const dawnDusk = world.clock < 450 || world.clock > 960;
        let biteIn = 3 + world.rng() * 5;
        if (world.rain) biteIn *= 0.75;
        if (dawnDusk && stats.lamp) biteIn *= 0.6;
        if (feedingTable(world).length === 0) biteIn = 9;
        world.biteAt = biteIn;
        if (audio) audio.splash(false);
        splash(world, 8);
      }
      break;
    }
    case PHASE.WAITING: {
      world.waitT += dt;
      if (world.waitT > world.biteAt * 0.55 && world.nibbles === 0) {
        world.nibbles = 1;
        say(world, 'Pelampung bergetar... ada yang mencicipi umpan.', 1.6);
      }
      if (world.waitT >= world.biteAt) {
        world.phase = PHASE.BITE;
        world.biteWindow = 0.85 + stats.rod * 0.18;
        say(world, 'GIGITAN! Klik / SPASI untuk menyentak!', 1.2);
        if (audio) audio.bitePlip();
        splash(world, 12);
      }
      break;
    }
    case PHASE.BITE: {
      world.biteWindow -= dt;
      if (world.biteWindow <= 0) {
        world.phase = PHASE.READY;
        say(world, 'Ikan pergi membawa umpan. Sentak lebih cepat saat tanda ! muncul.', 2.8);
      }
      break;
    }
    case PHASE.REELING: {
      const fish = world.fish;
      const fight = fish.species.fight * (0.6 + Math.min(1.4, fish.kg / 2.5));
      fish.surgeT -= dt;
      fish.telegraph = !fish.surge && fish.surgeT < 0.38;
      if (fish.surgeT <= 0) {
        fish.surge = !fish.surge;
        fish.surgeT = fish.surge ? 0.7 + world.rng() * 0.8 : 1.1 + world.rng() * 1.5;
        if (fish.surge && audio) audio.splash(true);
        if (fish.surge) splash(world, 18);
      }
      if (input.holding) {
        const gain = (fish.surge ? 4.5 : 15) * stats.reel * (1.2 - fight * 0.4);
        fish.distance -= gain * dt;
        fish.tension += (fish.surge ? 38 + fight * 34 : 9 + fight * 7) * dt / stats.line;
        fish.slackT = 0;
        if (audio && world.rng() < dt * 6) audio.lineCreak(fish.tension);
      } else {
        fish.tension -= 62 * dt;
        fish.distance += (fish.surge ? 4 + fight * 3.5 : 0.6) * dt;
        if (fish.tension < 6) fish.slackT += dt;
        else fish.slackT = 0;
      }
      fish.tension = Math.max(0, fish.tension);
      fish.leapT = fish.surge ? Math.min(1, fish.leapT + dt * 3) : Math.max(0, fish.leapT - dt * 2);
      if (fish.tension >= 100) {
        world.lostFish += 1;
        world.fish = null;
        world.phase = PHASE.READY;
        say(world, 'Senar putus! Lepas gulungan saat ikan berlari, tahan saat ia diam.', 3.4);
        if (audio) audio.snap();
      } else if (fish.slackT > 2.6 || fish.distance > 135) {
        world.lostFish += 1;
        world.fish = null;
        world.phase = PHASE.READY;
        say(world, 'Ikan lepas — senar terlalu kendur terlalu lama.', 3.2);
      } else if (fish.distance <= 0) {
        const landed = world.fish;
        world.fish = null;
        world.phase = PHASE.CAUGHT;
        world.caughtT = 0;
        recordCatch(world, landed.species, landed.kg, audio);
        splash(world, 30);
      }
      break;
    }
    case PHASE.CAUGHT: {
      world.caughtT = (world.caughtT || 0) + dt;
      if (world.caughtT > 2.6) world.phase = PHASE.READY;
      break;
    }
    default:
      break;
  }
}

export { formatClock, formatRp, priceMultiplierAt, speciesById, TARGET_RP };
