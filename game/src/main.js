// Boot, input and the frame loop. Keyboard and mouse both play the whole game: aim with the
// mouse or arrow keys, hold Space or the button to charge and to reel, strike on the bite,
// number keys travel, Q/E change bait, B opens Ibu Sari's warung, S sells the keep-net.
import { createAudio } from './audio.js';
import { VIEW, drawGame } from './render.js';
import { stageShot } from './shots.js';
import {
  PHASE, beginCharge, buyBait, buyUpgrade, createWorld, cycleBait, hookAttempt,
  releaseCast, sellAll, startDay, travelTo, updateWorld,
} from './world.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261213) >>> 0;
const world = createWorld(seed);
const audio = createAudio();
const ui = { shop: false, help: false, paused: false, muted: false };
const input = { holding: false };
let hits = [];
let shotMode = params.get('shot');

if (shotMode) {
  Object.assign(ui, stageShot(shotMode, world));
}

function resize() {
  const scale = Math.min(innerWidth / VIEW.width, innerHeight / VIEW.height);
  canvas.width = Math.round(VIEW.width * scale);
  canvas.height = Math.round(VIEW.height * scale);
  canvas.style.width = canvas.width + 'px';
  canvas.style.height = canvas.height + 'px';
  canvas.style.left = Math.round((innerWidth - canvas.width) / 2) + 'px';
  canvas.style.top = Math.round((innerHeight - canvas.height) / 2) + 'px';
}
addEventListener('resize', resize);
resize();

function toGame(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

function press() {
  audio.unlock();
  if (world.phase === PHASE.TITLE) {
    startDay(world, false);
    return;
  }
  if (world.phase === PHASE.DAYEND) return;
  if (world.phase === PHASE.BITE || world.phase === PHASE.WAITING) {
    hookAttempt(world, audio);
    return;
  }
  if (world.phase === PHASE.READY) beginCharge(world);
  input.holding = true;
}

function release() {
  if (world.phase === PHASE.CHARGING) releaseCast(world, audio);
  input.holding = false;
}

function act(action, data) {
  audio.unlock();
  switch (action) {
    case 'start': startDay(world, false); break;
    case 'nextDay': world.day += 1; startDay(world, true); ui.shop = false; break;
    case 'spot': travelTo(world, data); break;
    case 'baitPrev': cycleBait(world, -1); break;
    case 'baitNext': cycleBait(world, 1); break;
    case 'shop': ui.shop = !ui.shop; break;
    case 'sell': sellAll(world, audio); break;
    case 'buyBait': buyBait(world, data, audio); break;
    case 'buyUpgrade': buyUpgrade(world, data, audio); break;
    default: break;
  }
}

canvas.addEventListener('pointermove', (event) => {
  const p = toGame(event);
  if (world.phase === PHASE.READY || world.phase === PHASE.CHARGING) {
    world.aim = Math.max(0.05, Math.min(1, (p.x - 500) / 470));
  }
});
canvas.addEventListener('pointerdown', (event) => {
  const p = toGame(event);
  const hit = [...hits].reverse().find((h) => p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h);
  if (hit) {
    act(hit.action, hit.data);
    return;
  }
  if (ui.shop) return;
  press();
});
addEventListener('pointerup', release);

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (event.repeat) return;
  if (key === ' ' || key === 'enter') {
    event.preventDefault();
    if (world.phase === PHASE.DAYEND && key === 'enter') act('nextDay');
    else if (!ui.shop) press();
  } else if (key === 'arrowleft' || key === 'a') {
    world.aim = Math.max(0.05, world.aim - 0.08);
  } else if (key === 'arrowright' || key === 'd') {
    world.aim = Math.min(1, world.aim + 0.08);
  } else if (key >= '1' && key <= '5') {
    travelTo(world, Number(key) - 1);
  } else if (key === 'q') cycleBait(world, -1);
  else if (key === 'e') cycleBait(world, 1);
  else if (key === 'b') ui.shop = !ui.shop;
  else if (key === 's') sellAll(world, audio);
  else if (key === 'h') ui.help = !ui.help;
  else if (key === 'p') ui.paused = !ui.paused;
  else if (key === 'm') ui.muted = audio.toggleMute();
  else if (key === 'r' && world.phase === PHASE.DAYEND) act('nextDay');
  else if (key === 'escape') { ui.shop = false; ui.help = false; }
});
addEventListener('keyup', (event) => {
  if (event.key === ' ') release();
});

let last = performance.now();
let announced = '';
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotMode && !ui.paused && !ui.help) {
    updateWorld(world, dt, input, audio);
  }
  ctx.setTransform(canvas.width / VIEW.width, 0, 0, canvas.height / VIEW.height, 0, 0);
  hits = drawGame(ctx, world, ui);
  if (world.message && world.message !== announced) {
    announced = world.message;
    status.textContent = world.message;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
