// Entry point: canvas, keyboard and mouse, the fixed-step loop, and the
// ?shot=cover|reel|shop|dusk&seed=N screenshot mode (frozen, deterministic).
import { BAITS, SPOTS, UPGRADES } from './data.js';
import {
  PHASE_BITE, PHASE_CAST, PHASE_CAUGHT, PHASE_COVER, PHASE_DONE, PHASE_DUSK,
  PHASE_REEL, PHASE_SHOP, PHASE_SPOT, PHASE_WAIT,
  buyBait, buyUpgrade, chooseBait, chooseSpot, closeWarung, continueAfterCatch,
  createWorld, hookFish, lockCast, nextDay, openWarung, sellBasket, startWeek, stepWorld,
} from './world.js';
import {
  VIEW_HEIGHT, VIEW_WIDTH, baitChipRect, closeShopRect, drawWorld, sellButtonRect,
  shopBaitRect, shopUpgradeRect, spotCardRect, warungButtonRect,
} from './render.js';
import { stageShot } from './shots.js';
import { ensureAudio, playBite, playCast, playCaught, playCoin, playDawnBirds, playReelClick, playSnap, playSplash, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = params.get('seed') || 'kahayan-2026';
const shotName = params.get('shot');
let world = createWorld(seed);
let clock = 0;
let holding = false;
let lastPhase = world.phase;
let clickCounter = 0;

if (shotName) {
  stageShot(shotName, world);
  clock = 2.35; // a fixed pretty moment: mist, birds, leaping fish
  drawWorld(ctx, world, clock);
  document.title = 'Kahayan Dawn Ledger — ' + shotName;
} else {
  requestAnimationFrame(frame);
}

let previous = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - previous) / 1000);
  previous = now;
  clock += dt;
  stepWorld(world, dt, { holding });
  if (world.phase === PHASE_REEL && holding) {
    clickCounter += dt;
    if (clickCounter > 0.09) { clickCounter = 0; playReelClick(); }
  }
  announcePhaseChange();
  drawWorld(ctx, world, clock);
  requestAnimationFrame(frame);
}

function announcePhaseChange() {
  if (world.phase === lastPhase) return;
  const before = lastPhase;
  lastPhase = world.phase;
  if (status) status.textContent = world.message;
  if (world.phase === PHASE_BITE) playBite();
  if (world.phase === PHASE_CAUGHT) playCaught();
  if (before === PHASE_REEL && world.phase === PHASE_SPOT) playSnap();
  if (world.phase === PHASE_DUSK) playDawnBirds();
}

function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function canvasPoint(event) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - bounds.left) * (VIEW_WIDTH / bounds.width),
    y: (event.clientY - bounds.top) * (VIEW_HEIGHT / bounds.height),
  };
}

function pressAction() {
  ensureAudio();
  if (world.phase === PHASE_COVER) {
    startWeek(world);
    playDawnBirds();
  } else if (world.phase === PHASE_CAST) {
    lockCast(world);
    playCast();
    setTimeout(() => playSplash(false), 260);
  } else if (world.phase === PHASE_BITE) {
    hookFish(world);
    playSplash(true);
  } else if (world.phase === PHASE_CAUGHT) {
    continueAfterCatch(world);
  } else if (world.phase === PHASE_DUSK) {
    nextDay(world);
    playDawnBirds();
  } else if (world.phase === PHASE_DONE) {
    world = createWorld(seed + '-' + Math.floor(clock));
    lastPhase = world.phase;
    startWeek(world);
  }
}

function cycleBait(direction) {
  const index = BAITS.findIndex((bait) => bait.id === world.baitId);
  for (let step = 1; step <= BAITS.length; step += 1) {
    const next = BAITS[(index + direction * step + BAITS.length * 2) % BAITS.length];
    if ((world.baitStock[next.id] || 0) > 0) {
      chooseBait(world, next.id);
      return;
    }
  }
  chooseBait(world, BAITS[0].id);
}

window.addEventListener('keydown', (event) => {
  if (shotName) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'enter') {
    event.preventDefault();
    if (!event.repeat) {
      holding = true;
      pressAction();
    }
  } else if (key >= '1' && key <= '5' && world.phase === PHASE_SPOT) {
    chooseSpot(world, SPOTS[Number(key) - 1].id);
  } else if (key === 'q') cycleBait(-1);
  else if (key === 'e') cycleBait(1);
  else if (key === 'w') {
    if (world.phase === PHASE_SHOP) closeWarung(world);
    else if ([PHASE_SPOT, PHASE_CAUGHT].includes(world.phase)) openWarung(world);
  } else if (key === 'escape' && world.phase === PHASE_SHOP) closeWarung(world);
  else if (key === 's' && world.phase === PHASE_SHOP) {
    if (sellBasket(world) > 0) playCoin();
  } else if (key === 'm') toggleMute();
});

window.addEventListener('keyup', (event) => {
  if (event.key === ' ') holding = false;
});

canvas.addEventListener('pointerdown', (event) => {
  if (shotName) return;
  ensureAudio();
  const point = canvasPoint(event);
  holding = true;
  if (world.phase === PHASE_SPOT) {
    for (let index = 0; index < SPOTS.length; index += 1) {
      if (inside(spotCardRect(index), point.x, point.y)) { chooseSpot(world, SPOTS[index].id); return; }
    }
    for (let index = 0; index < BAITS.length; index += 1) {
      if (inside(baitChipRect(index), point.x, point.y)) { chooseBait(world, BAITS[index].id); return; }
    }
    if (inside(warungButtonRect(), point.x, point.y)) { openWarung(world); return; }
    return;
  }
  if (world.phase === PHASE_SHOP) {
    if (inside(sellButtonRect(), point.x, point.y)) { if (sellBasket(world) > 0) playCoin(); return; }
    if (inside(closeShopRect(), point.x, point.y)) { closeWarung(world); return; }
    for (let index = 0; index < BAITS.length; index += 1) {
      if (inside(shopBaitRect(index), point.x, point.y)) { if (buyBait(world, BAITS[index].id)) playCoin(); return; }
    }
    for (let index = 0; index < UPGRADES.length; index += 1) {
      if (inside(shopUpgradeRect(index), point.x, point.y)) { if (buyUpgrade(world, UPGRADES[index].id)) playCoin(); return; }
    }
    return;
  }
  if (world.phase === PHASE_WAIT) return; // patience: clicking early scares nothing, hooks nothing
  pressAction();
});

window.addEventListener('pointerup', () => { holding = false; });
canvas.addEventListener('pointerleave', () => { holding = false; });
