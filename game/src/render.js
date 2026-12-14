// Procedural dawn on the Kahayan: sky, forest, boat, fisherman, floating
// warung, ledger panels. Everything is drawn with canvas paths, no images.
import { BAITS, GAME_TITLE, LEDGER_COIN_GOAL, SPOTS, UPGRADES, WARUNG, baitById, formatClock, speciesById, spotById } from './data.js';
import { PHASE_BITE, PHASE_CAST, PHASE_CAUGHT, PHASE_COVER, PHASE_DONE, PHASE_DUSK, PHASE_REEL, PHASE_SHOP, PHASE_SPOT, PHASE_WAIT, basketValue, hasUpgrade, ledgerProgress, timeOfDay } from './world.js';

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
const WATER_Y = 452;

export function spotCardRect(index) {
  return { x: 36 + index * 244, y: 548, w: 228, h: 118 };
}
export function baitChipRect(index) {
  return { x: 36 + index * 148, y: 500, w: 136, h: 36 };
}
export function warungButtonRect() {
  return { x: 1052, y: 500, w: 192, h: 36 };
}
export function shopBaitRect(index) {
  return { x: 452, y: 196 + index * 52, w: 330, h: 44 };
}
export function shopUpgradeRect(index) {
  return { x: 806, y: 150 + index * 46, w: 408, h: 40 };
}
export function sellButtonRect() {
  return { x: 66, y: 520, w: 340, h: 52 };
}
export function closeShopRect() {
  return { x: 806, y: 580, w: 408, h: 44 };
}

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(one, two, t) {
  return [Math.round(lerp(one[0], two[0], t)), Math.round(lerp(one[1], two[1], t)), Math.round(lerp(one[2], two[2], t))];
}
function rgb(color, alpha) {
  return 'rgba(' + color[0] + ',' + color[1] + ',' + color[2] + ',' + (alpha === undefined ? 1 : alpha) + ')';
}
// Sky keyframes: dawn ember, morning gold, midday blue, dusk violet.
function skyPalette(t) {
  const stops = [
    { at: 0, top: [43, 48, 92], mid: [196, 106, 84], low: [250, 183, 106], water: [38, 74, 92], deep: [18, 42, 58] },
    { at: 0.22, top: [92, 140, 190], mid: [240, 190, 128], low: [255, 226, 168], water: [52, 116, 128], deep: [24, 66, 80] },
    { at: 0.55, top: [86, 156, 214], mid: [170, 214, 232], low: [232, 244, 238], water: [46, 128, 140], deep: [22, 78, 92] },
    { at: 0.86, top: [70, 76, 130], mid: [224, 130, 92], low: [252, 190, 110], water: [44, 82, 104], deep: [20, 46, 66] },
    { at: 1, top: [30, 32, 66], mid: [120, 70, 92], low: [214, 120, 84], water: [30, 56, 76], deep: [14, 32, 48] },
  ];
  let index = 0;
  while (index < stops.length - 2 && t > stops[index + 1].at) index += 1;
  const a = stops[index];
  const b = stops[index + 1];
  const local = Math.min(1, Math.max(0, (t - a.at) / (b.at - a.at)));
  const out = {};
  for (const key of ['top', 'mid', 'low', 'water', 'deep']) out[key] = mixColor(a[key], b[key], local);
  return out;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill) {
  ctx.save();
  ctx.shadowColor = 'rgba(10,20,30,0.35)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill || 'rgba(255,248,232,0.94)';
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 14);
  ctx.strokeStyle = 'rgba(94,64,38,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, value, x, y, size, color, align, weight, family) {
  ctx.fillStyle = color;
  ctx.font = (weight || '600') + ' ' + size + 'px ' + (family || 'Georgia, serif');
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

export function drawFish(ctx, species, x, y, length, flip, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle || 0);
  ctx.scale(flip ? -1 : 1, 1);
  const L = length;
  const H = species.shape === 'deep' || species.shape === 'knife' ? L * 0.52 : species.shape === 'ribbon' ? L * 0.2 : species.shape === 'prawn' ? L * 0.34 : L * 0.34;
  if (species.shape === 'prawn') {
    ctx.strokeStyle = species.body;
    ctx.lineWidth = L * 0.13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, L * 0.34, Math.PI * 0.15, Math.PI * 1.25);
    ctx.stroke();
    ctx.strokeStyle = species.fin;
    ctx.lineWidth = Math.max(1.5, L * 0.03);
    for (let leg = 0; leg < 5; leg += 1) {
      ctx.beginPath();
      ctx.moveTo(-L * 0.1 + leg * L * 0.1, H * 0.4);
      ctx.lineTo(-L * 0.16 + leg * L * 0.1, H * 0.85);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(L * 0.3, -H * 0.5);
    ctx.quadraticCurveTo(L * 0.75, -H * 1.1, L * 0.95, -H * 0.7);
    ctx.stroke();
    ctx.fillStyle = '#1c2226';
    ctx.beginPath(); ctx.arc(L * 0.3, -H * 0.42, Math.max(2, L * 0.035), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  // Tail fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.lineTo(-L * 0.68, -H * 0.62);
  ctx.quadraticCurveTo(-L * 0.58, 0, -L * 0.68, H * 0.62);
  ctx.closePath();
  ctx.fill();
  // Body: a tapered leaf, longer and lower for snakeheads and ribbons.
  const nose = species.shape === 'snakehead' || species.shape === 'ribbon' ? L * 0.58 : L * 0.5;
  const gradient = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  gradient.addColorStop(0, species.body);
  gradient.addColorStop(0.62, species.body);
  gradient.addColorStop(1, species.belly);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(-L * 0.46, 0);
  ctx.quadraticCurveTo(-L * 0.1, -H * 0.62, nose * 0.55, -H * 0.4);
  ctx.quadraticCurveTo(nose, -H * 0.12, nose, 0);
  ctx.quadraticCurveTo(nose, H * 0.22, nose * 0.45, H * 0.42);
  ctx.quadraticCurveTo(-L * 0.12, H * 0.6, -L * 0.46, 0);
  ctx.fill();
  // Dorsal fin and pectoral fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.22, -H * 0.42);
  ctx.quadraticCurveTo(L * 0.02, -H * 0.85, L * 0.24, -H * 0.4);
  ctx.quadraticCurveTo(0, -H * 0.3, -L * 0.22, -H * 0.42);
  ctx.fill();
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(L * 0.12, H * 0.18);
  ctx.quadraticCurveTo(L * 0.3, H * 0.62, L * 0.02, H * 0.55);
  ctx.quadraticCurveTo(L * 0.02, H * 0.3, L * 0.12, H * 0.18);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Species markings: toman blotches, nila stripes, arwana scale shine.
  ctx.save();
  ctx.clip();
  if (species.id === 'toman' || species.id === 'gabus') {
    ctx.fillStyle = 'rgba(20,34,24,0.5)';
    for (let blotch = 0; blotch < 6; blotch += 1) {
      ctx.beginPath();
      ctx.ellipse(-L * 0.34 + blotch * L * 0.15, (blotch % 2 ? -1 : 1) * H * 0.16, L * 0.07, H * 0.2, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.id === 'nila' || species.id === 'betok' || species.id === 'sepat') {
    ctx.strokeStyle = 'rgba(30,44,44,0.45)';
    ctx.lineWidth = Math.max(2, L * 0.035);
    for (let stripe = 0; stripe < 5; stripe += 1) {
      ctx.beginPath();
      ctx.moveTo(-L * 0.3 + stripe * L * 0.16, -H * 0.5);
      ctx.lineTo(-L * 0.36 + stripe * L * 0.16, H * 0.5);
      ctx.stroke();
    }
  } else if (species.shape === 'catfish') {
    ctx.strokeStyle = species.fin;
    ctx.lineWidth = Math.max(1.5, L * 0.025);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(nose * 0.92, side * H * 0.08);
      ctx.quadraticCurveTo(nose * 1.18, side * H * 0.3, nose * 1.3, side * H * 0.52);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = Math.max(1.2, L * 0.02);
    for (let scale = 0; scale < 5; scale += 1) {
      ctx.beginPath();
      ctx.arc(-L * 0.28 + scale * L * 0.15, 0, H * 0.3, -1.1, 1.1);
      ctx.stroke();
    }
  }
  ctx.restore();
  // Gill curve and eye.
  ctx.strokeStyle = 'rgba(24,32,36,0.5)';
  ctx.lineWidth = Math.max(1.5, L * 0.025);
  ctx.beginPath();
  ctx.arc(nose * 0.52, 0, H * 0.34, -1.2, 1.2);
  ctx.stroke();
  ctx.fillStyle = '#141a1e';
  ctx.beginPath(); ctx.arc(nose * 0.74, -H * 0.14, Math.max(2.2, L * 0.04), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(nose * 0.74 + L * 0.015, -H * 0.14 - L * 0.015, Math.max(1, L * 0.014), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawSky(ctx, world, clock) {
  const t = timeOfDay(world);
  const palette = skyPalette(t);
  const gradient = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  gradient.addColorStop(0, rgb(palette.top));
  gradient.addColorStop(0.55, rgb(palette.mid));
  gradient.addColorStop(1, rgb(palette.low));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_WIDTH, WATER_Y + 2);
  // Sun travelling its arc; low and huge at dawn and dusk.
  const sunX = lerp(180, 1100, t);
  const sunY = WATER_Y - 40 - Math.sin(t * Math.PI) * 300;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,224,150,0.95)');
  glow.addColorStop(0.25, 'rgba(255,190,110,0.45)');
  glow.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  // Drifting cloud bands, thin enough to let the dawn through.
  ctx.fillStyle = 'rgba(255,244,226,0.3)';
  for (let cloud = 0; cloud < 7; cloud += 1) {
    const cx = ((cloud * 231 + clock * (4 + cloud)) % 1500) - 120;
    const cy = 52 + cloud * 34;
    for (let puff = 0; puff < 5; puff += 1) {
      ctx.beginPath();
      ctx.ellipse(cx + puff * 34, cy + Math.sin(puff * 1.7 + cloud) * 7, 40 - puff * 4, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Birds leaving the roost trees at dawn.
  ctx.strokeStyle = 'rgba(30,36,52,0.75)';
  ctx.lineWidth = 2.4;
  for (let bird = 0; bird < 6; bird += 1) {
    const bx = 240 + bird * 90 + Math.sin(clock * 0.4 + bird) * 18;
    const by = 110 + bird * 16 + Math.sin(clock * 2 + bird * 2) * 5;
    const flap = Math.sin(clock * 7 + bird * 1.9) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
  return palette;
}

function drawForest(ctx, palette, clock) {
  // Far bank: layered rainforest silhouettes with emergent crowns.
  const layers = [
    { y: WATER_Y - 92, color: mixColor(palette.top, [34, 66, 58], 0.55), amp: 26, seed: 3 },
    { y: WATER_Y - 58, color: mixColor(palette.top, [24, 54, 44], 0.75), amp: 20, seed: 7 },
    { y: WATER_Y - 26, color: [22, 48, 40], amp: 13, seed: 11 },
  ];
  for (const layer of layers) {
    ctx.fillStyle = rgb(layer.color);
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y + 4);
    for (let x = 0; x <= VIEW_WIDTH; x += 32) {
      const crown = Math.sin(x * 0.021 + layer.seed) * layer.amp + Math.sin(x * 0.007 + layer.seed * 2) * layer.amp * 0.7;
      ctx.lineTo(x, layer.y + crown);
    }
    ctx.lineTo(VIEW_WIDTH, WATER_Y + 4);
    ctx.closePath();
    ctx.fill();
    // Rounded tree crowns along the ridge so the far bank reads as forest,
    // not mountains, with a few emergent trunks poking through the mist.
    for (let x = 8; x < VIEW_WIDTH; x += 46) {
      const crownY = layer.y + Math.sin(x * 0.021 + layer.seed) * layer.amp + Math.sin(x * 0.007 + layer.seed * 2) * layer.amp * 0.7;
      ctx.beginPath();
      ctx.arc(x, crownY + 6, 24 + ((x * 7 + layer.seed * 13) % 17), Math.PI, Math.PI * 2);
      ctx.fill();
    }
  }
  // Mist ribbons over the waterline.
  ctx.fillStyle = 'rgba(255,240,220,0.16)';
  for (let ribbon = 0; ribbon < 4; ribbon += 1) {
    const y = WATER_Y - 44 + ribbon * 15;
    ctx.beginPath();
    ctx.ellipse(640 + Math.sin(clock * 0.12 + ribbon * 2) * 70, y, 560 - ribbon * 60, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWater(ctx, world, palette, clock) {
  const gradient = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_HEIGHT);
  gradient.addColorStop(0, rgb(palette.water));
  gradient.addColorStop(1, rgb(palette.deep));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, WATER_Y, VIEW_WIDTH, VIEW_HEIGHT - WATER_Y);
  // Sun glitter path.
  const t = timeOfDay(world);
  const sunX = lerp(180, 1100, t);
  for (let row = 0; row < 26; row += 1) {
    const y = WATER_Y + 10 + row * 9.5;
    const spread = 26 + row * 7;
    ctx.strokeStyle = 'rgba(255,214,140,' + (0.34 - row * 0.01) + ')';
    ctx.lineWidth = 2.4;
    for (let dash = 0; dash < 5; dash += 1) {
      const offset = Math.sin(clock * 2.2 + row * 1.7 + dash * 2.4) * spread;
      const x = sunX + offset + (dash - 2) * spread * 0.55;
      ctx.beginPath();
      ctx.moveTo(x - 14 - row, y);
      ctx.lineTo(x + 14 + row, y);
      ctx.stroke();
    }
  }
  // Current lines drifting downstream.
  ctx.strokeStyle = 'rgba(220,242,240,0.18)';
  ctx.lineWidth = 2;
  for (let line = 0; line < 34; line += 1) {
    const y = WATER_Y + 16 + (line % 12) * 20;
    const x = ((line * 173 + clock * (14 + (line % 5) * 5)) % 1420) - 80;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 34, y + Math.sin(clock * 2 + line) * 3, x + 72, y);
    ctx.stroke();
  }
  // Submerged shadows of fish cruising the seam.
  ctx.fillStyle = 'rgba(12,34,44,0.35)';
  for (let shadow = 0; shadow < 5; shadow += 1) {
    const x = ((shadow * 307 + clock * (10 + shadow * 3)) % 1400) - 60;
    const y = WATER_Y + 66 + shadow * 34;
    ctx.beginPath();
    ctx.ellipse(x, y, 44 + shadow * 7, 8 + shadow, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWarung(ctx, world, clock) {
  const bob = Math.sin(clock * 0.9) * 3;
  const x = 972;
  const y = WATER_Y - 8 + bob;
  ctx.save();
  ctx.translate(x, y);
  // Raft logs and hull.
  ctx.fillStyle = '#5d4230';
  for (let log = 0; log < 6; log += 1) {
    roundRect(ctx, -6, 26 + log * 2, 268, 9, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#7a5638';
  ctx.beginPath();
  ctx.moveTo(4, 6); ctx.lineTo(252, 6); ctx.lineTo(236, 34); ctx.lineTo(22, 34); ctx.closePath(); ctx.fill();
  // Walls, window glow, roof.
  ctx.fillStyle = '#e8d9b8';
  ctx.fillRect(30, -86, 196, 92);
  ctx.fillStyle = '#c9a86a';
  for (let plank = 0; plank < 7; plank += 1) ctx.fillRect(30 + plank * 28, -86, 3, 92);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(52, -66, 52, 44);
  ctx.fillRect(150, -66, 52, 44);
  ctx.strokeStyle = '#6b4c2e';
  ctx.lineWidth = 4;
  ctx.strokeRect(52, -66, 52, 44);
  ctx.strokeRect(150, -66, 52, 44);
  ctx.fillStyle = '#8c4a34';
  ctx.beginPath();
  ctx.moveTo(8, -84); ctx.lineTo(128, -138); ctx.lineTo(248, -84); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a85c40';
  ctx.beginPath();
  ctx.moveTo(8, -84); ctx.lineTo(128, -138); ctx.lineTo(128, -84); ctx.closePath(); ctx.fill();
  // Sign board and hanging lanterns.
  panel(ctx, 58, -112, 140, 30, 'rgba(70,44,26,0.95)');
  text(ctx, 'WARUNG BU SARI', 128, -96, 15, '#ffe2a8', 'center', '700');
  for (const lx of [38, 218]) {
    ctx.strokeStyle = '#4a3626';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, -84); ctx.lineTo(lx, -58); ctx.stroke();
    const flicker = 0.75 + Math.sin(clock * 9 + lx) * 0.25;
    const lamp = ctx.createRadialGradient(lx, -48, 2, lx, -48, 30);
    lamp.addColorStop(0, 'rgba(255,214,130,' + flicker + ')');
    lamp.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(lx - 32, -80, 64, 64);
    ctx.fillStyle = '#ffca6a';
    ctx.beginPath(); ctx.ellipse(lx, -48, 8, 11, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Crates of the morning catch on the deck.
  ctx.fillStyle = '#9a7448';
  ctx.fillRect(196, -22, 44, 26);
  ctx.strokeStyle = '#6b4c2e';
  ctx.strokeRect(196, -22, 44, 26);
  drawFish(ctx, speciesById('jelawat'), 218, -26, 46, false, -0.25);
  ctx.restore();
  text(ctx, WARUNG.name, x + 128, y + 58, 14, 'rgba(255,240,214,0.92)', 'center', '700');
}

function drawBoatAndFisherman(ctx, world, clock) {
  const bob = Math.sin(clock * 1.3) * 4;
  const boatX = 330;
  const boatY = WATER_Y + 66 + bob;
  // Reflection smudge.
  ctx.fillStyle = 'rgba(16,40,52,0.35)';
  ctx.beginPath();
  ctx.ellipse(boatX + 20, boatY + 44, 170, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  // Longboat hull, painted prow.
  ctx.fillStyle = '#6e4a2f';
  ctx.beginPath();
  ctx.moveTo(boatX - 168, boatY - 16);
  ctx.quadraticCurveTo(boatX - 60, boatY + 30, boatX + 96, boatY + 26);
  ctx.quadraticCurveTo(boatX + 176, boatY + 18, boatX + 196, boatY - 34);
  ctx.lineTo(boatX + 168, boatY - 30);
  ctx.quadraticCurveTo(boatX + 60, boatY - 2, boatX - 120, boatY - 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c96f3b';
  ctx.beginPath();
  ctx.moveTo(boatX + 168, boatY - 30);
  ctx.quadraticCurveTo(boatX + 196, boatY - 34, boatX + 196, boatY - 34);
  ctx.lineTo(boatX + 182, boatY - 6);
  ctx.lineTo(boatX + 150, boatY - 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(46,30,18,0.6)';
  ctx.lineWidth = 3;
  for (let plank = 0; plank < 3; plank += 1) {
    ctx.beginPath();
    ctx.moveTo(boatX - 150 + plank * 8, boatY - 2 + plank * 9);
    ctx.quadraticCurveTo(boatX + 20, boatY + 16 + plank * 6, boatX + 168, boatY - 8 + plank * 8);
    ctx.stroke();
  }
  // Basket with the catch so far, tails sticking out.
  ctx.fillStyle = '#a97e4c';
  ctx.beginPath();
  ctx.moveTo(boatX - 128, boatY - 34);
  ctx.lineTo(boatX - 62, boatY - 34);
  ctx.lineTo(boatX - 72, boatY + 2);
  ctx.lineTo(boatX - 118, boatY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#77572f';
  ctx.lineWidth = 2;
  for (let weave = 0; weave < 4; weave += 1) {
    ctx.beginPath();
    ctx.moveTo(boatX - 126 + weave * 3, boatY - 26 + weave * 8);
    ctx.lineTo(boatX - 64 - weave * 3, boatY - 26 + weave * 8);
    ctx.stroke();
  }
  const basketFish = world.basket.slice(-3);
  basketFish.forEach((item, index) => {
    drawFish(ctx, speciesById(item.speciesId), boatX - 112 + index * 22, boatY - 40, 52, index % 2 === 0, -0.9 + index * 0.35);
  });
  text(ctx, 'keranjang ' + world.basket.length, boatX - 95, boatY + 22, 13, 'rgba(255,240,214,0.95)', 'center', '700');
  // Fisherman: seated, wide hat, rod arm following the phase.
  const manX = boatX + 58;
  const manY = boatY - 26;
  const lean = world.phase === PHASE_REEL ? Math.sin(clock * 6) * 4 - world.tension * 7 : Math.sin(clock * 1.3) * 2;
  ctx.save();
  ctx.translate(manX, manY);
  ctx.rotate(lean * 0.006);
  ctx.fillStyle = '#31456b'; // trousers, crossed legs
  ctx.beginPath(); ctx.ellipse(2, 8, 34, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b5523c'; // shirt
  ctx.beginPath();
  ctx.moveTo(-16, 8);
  ctx.quadraticCurveTo(-20, -38, -4, -52);
  ctx.quadraticCurveTo(16, -56, 20, -36);
  ctx.quadraticCurveTo(22, -10, 16, 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c98d5f'; // head
  ctx.beginPath(); ctx.arc(4, -66, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e3c078'; // woven hat
  ctx.beginPath(); ctx.ellipse(4, -76, 30, 8, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(4, -82, 15, 9, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Rod: angle by phase, bending under tension.
  const handX = manX + 20;
  const handY = manY - 38;
  let rodAngle = -0.62;
  if (world.phase === PHASE_CAST) rodAngle = -1.15 + world.castPower * 0.5;
  if (world.phase === PHASE_REEL) rodAngle = -0.78 - world.tension * 0.35;
  if (world.phase === PHASE_CAUGHT) rodAngle = -0.25;
  const rodLength = 300;
  const tipX = handX + Math.cos(rodAngle) * rodLength;
  const tipY = handY + Math.sin(rodAngle) * rodLength;
  const bend = world.phase === PHASE_REEL ? world.tension * 46 : 8;
  ctx.strokeStyle = '#4a3421';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(handX - 26, handY + 16);
  ctx.quadraticCurveTo(handX + Math.cos(rodAngle) * rodLength * 0.55, handY + Math.sin(rodAngle) * rodLength * 0.55 + bend * 0.4, tipX, tipY + bend);
  ctx.stroke();
  // Arms to the grip.
  ctx.strokeStyle = '#c98d5f';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(manX + 12, manY - 44);
  ctx.quadraticCurveTo(manX + 30, manY - 30, handX + 6, handY + 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(manX + 8, manY - 40);
  ctx.quadraticCurveTo(manX + 22, manY - 18, handX - 12, handY + 12);
  ctx.stroke();
  // Reel drum.
  ctx.fillStyle = '#2e3438';
  ctx.beginPath(); ctx.arc(handX + 2, handY + 14, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9d4d8';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(handX + 2, handY + 14, 7, clock * (world.phase === PHASE_REEL ? 9 : 0.4), clock * (world.phase === PHASE_REEL ? 9 : 0.4) + 4); ctx.stroke();
  return { tipX, tipY: tipY + bend, boatX, boatY };
}

function drawLineAndFish(ctx, world, clock, rod) {
  const inWater = [PHASE_WAIT, PHASE_BITE, PHASE_REEL, PHASE_COVER].includes(world.phase);
  if (!inWater) return;
  let targetX = world.bobberX * VIEW_WIDTH;
  let targetY = WATER_Y + 92 + Math.sin(clock * 2.4) * 3;
  if (world.phase === PHASE_COVER) { targetX = 760; targetY = WATER_Y + 96; }
  if (world.phase === PHASE_REEL && world.hooked) {
    targetX = lerp(560, 940, world.lineDistance);
    targetY = WATER_Y + 84 + Math.sin(clock * 5) * 8;
  }
  // The line: slack curve while waiting, taut straight under tension, and
  // tied to the fish's mouth while it fights at the surface.
  const taut = world.phase === PHASE_REEL ? world.tension : 0.12;
  let lineEndX = targetX;
  let lineEndY = targetY;
  let jump = 0;
  if (world.phase === PHASE_REEL && world.hooked) {
    jump = Math.max(0, Math.sin(clock * 3.4)) * (world.fishRun > 0 ? 66 : 26);
    lineEndX = targetX - (120 + world.hooked.kg * 16) * 0.52;
    lineEndY = targetY - jump - 4;
  }
  ctx.strokeStyle = 'rgba(245,250,252,0.92)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rod.tipX, rod.tipY);
  ctx.quadraticCurveTo((rod.tipX + lineEndX) / 2, Math.max(rod.tipY, lineEndY) + 60 * (1 - taut), lineEndX, lineEndY);
  ctx.stroke();
  if (world.phase === PHASE_REEL && world.hooked) {
    const fish = speciesById(world.hooked.speciesId);
    drawFish(ctx, fish, targetX, targetY - jump, 120 + world.hooked.kg * 16, true, -0.5 + Math.sin(clock * 3.4) * 0.45);
    drawSplash(ctx, targetX, targetY + 6, 1 + world.splash, clock);
    text(ctx, fish.name + ' melawan!', targetX, targetY - jump - 62, 19, '#fff3d6', 'center', '800');
  } else {
    // Bobber with ripples; it dives on the bite.
    const dive = world.phase === PHASE_BITE ? 12 + Math.sin(clock * 18) * 3 : 0;
    for (let ring = 0; ring < 3; ring += 1) {
      const radius = 14 + ((clock * 26 + ring * 17) % 46);
      ctx.strokeStyle = 'rgba(230,248,248,' + (0.5 - radius / 130) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(targetX, targetY + 4, radius, radius * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#e8e3d5';
    ctx.beginPath(); ctx.arc(targetX, targetY + dive, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c93b2e';
    ctx.beginPath(); ctx.arc(targetX, targetY + dive, 9, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(targetX - 1.5, targetY + dive - 22, 3, 14);
    if (world.phase === PHASE_BITE) {
      text(ctx, '!', targetX, targetY - 58, 52, '#ffd23e', 'center', '900', 'Arial, sans-serif');
      drawSplash(ctx, targetX, targetY + 4, 1.2, clock);
    }
    if (world.phase === PHASE_COVER) {
      // A toman leaping by the bobber sells the cover.
      const leap = Math.abs(Math.sin(clock * 1.6)) * 74;
      drawFish(ctx, speciesById('toman'), targetX + 96, targetY - leap, 168, true, -0.55 + Math.sin(clock * 1.6) * 0.5);
      drawSplash(ctx, targetX + 96, targetY + 8, 1.15, clock);
    }
  }
}

function drawSplash(ctx, x, y, strength, clock) {
  ctx.fillStyle = 'rgba(238,250,252,0.9)';
  for (let drop = 0; drop < 16; drop += 1) {
    const angle = (drop / 16) * Math.PI - Math.PI;
    const speed = (26 + (drop % 5) * 13) * strength;
    const phase = (clock * 1.7 + drop * 0.37) % 1;
    const dx = Math.cos(angle) * speed * phase;
    const dy = Math.sin(angle) * speed * phase + 60 * phase * phase;
    ctx.beginPath();
    ctx.arc(x + dx, y + dy - 8, 3.2 - phase * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(238,250,252,0.65)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 44 * strength, 11 * strength, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawHud(ctx, world) {
  panel(ctx, 24, 18, 1232, 56, 'rgba(26,38,48,0.82)');
  text(ctx, GAME_TITLE, 44, 46, 21, '#ffe2a8', 'left', '800');
  const progress = ledgerProgress(world);
  const items = [
    'Hari ' + world.day + ' / ' + progress.days,
    'Jam ' + formatClock(world.minutes),
    'Koin ' + world.coins,
    'Keranjang ' + world.basket.length + ' (' + basketValue(world) + ')',
    'Spesies ' + progress.species + '/' + progress.speciesTotal + ' · ' + world.earnedTotal + '/' + LEDGER_COIN_GOAL + ' koin',
  ];
  items.forEach((item, index) => {
    text(ctx, item, 428 + index * 146, 38, 16, '#f4ecd8', 'center', '700');
  });
  // Ledger goal bar.
  const barX = 428;
  const barW = 782;
  roundRect(ctx, barX, 56, barW, 9, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fill();
  const filled = Math.min(1, world.earnedTotal / LEDGER_COIN_GOAL);
  if (filled > 0) {
    roundRect(ctx, barX, 56, barW * filled, 9, 4);
    ctx.fillStyle = '#f2b64a';
    ctx.fill();
  }
}

function drawMessage(ctx, world) {
  if (!world.message) return;
  panel(ctx, 240, 92, 800, 42, 'rgba(255,248,232,0.92)');
  text(ctx, world.message, 640, 113, 17, '#3d2c1c', 'center', '600');
}

function drawCover(ctx, world) {
  panel(ctx, 56, 118, 560, 300, 'rgba(24,34,46,0.78)');
  text(ctx, 'KAHAYAN', 88, 176, 58, '#ffe2a8', 'left', '900');
  text(ctx, 'DAWN LEDGER', 88, 232, 58, '#fff6e0', 'left', '900');
  text(ctx, 'Tujuh fajar di Sungai Kahayan, Kalimantan Tengah.', 90, 282, 19, '#e8ddc2', 'left', '600');
  text(ctx, '5 spot sungai · 18 spesies lokal · 6 umpan', 90, 314, 18, '#ffd98a', 'left', '700');
  text(ctx, '9 upgrade · 1 warung terapung · target ' + LEDGER_COIN_GOAL + ' koin', 90, 340, 18, '#ffd98a', 'left', '700');
  text(ctx, 'Pilih spot, lempar tepat di alur, jaga tegangan senar,', 90, 372, 16, '#d8e2e4', 'left', '500');
  text(ctx, 'jual ke Bu Sari, dan isi ledger sebelum senja hari ke-7.', 90, 394, 16, '#d8e2e4', 'left', '500');
  drawLedgerCard(ctx, world, 884, 118, 340, 252);
  panel(ctx, 392, 622, 496, 58, 'rgba(180,84,44,0.95)');
  text(ctx, 'TEKAN SPASI / KLIK — MULAI HARI 1', 640, 651, 21, '#fff6e0', 'center', '800');
}

function drawLedgerCard(ctx, world, x, y, w, h) {
  panel(ctx, x, y, w, h, 'rgba(255,248,232,0.95)');
  text(ctx, 'BUKU LEDGER', x + 20, y + 28, 18, '#5d4026', 'left', '800');
  text(ctx, 'hari ' + world.day + ' · ' + world.ledger.length + ' tangkapan', x + w - 20, y + 28, 14, '#8a6a48', 'right', '600');
  ctx.strokeStyle = 'rgba(140,106,72,0.4)';
  ctx.lineWidth = 1;
  const rows = world.ledger.slice(-6);
  if (rows.length === 0) {
    text(ctx, 'Halaman masih kosong.', x + 20, y + 66, 15, '#8a6a48', 'left', '500');
    text(ctx, 'Baung, toman, belida menunggu fajar.', x + 20, y + 90, 15, '#8a6a48', 'left', '500');
  }
  rows.forEach((entry, index) => {
    const fish = speciesById(entry.speciesId);
    const rowY = y + 62 + index * 28;
    drawFish(ctx, fish, x + 42, rowY, 52, false, 0);
    text(ctx, fish.name, x + 82, rowY, 15, '#3d2c1c', 'left', '700');
    text(ctx, entry.kg.toFixed(2) + ' kg', x + w - 96, rowY, 14, '#6b5136', 'right', '600');
    text(ctx, entry.value + ' koin', x + w - 20, rowY, 14, '#a86a1e', 'right', '700');
    ctx.beginPath(); ctx.moveTo(x + 18, rowY + 14); ctx.lineTo(x + w - 18, rowY + 14); ctx.stroke();
  });
  const progress = ledgerProgress(world);
  text(ctx, 'terkumpul ' + progress.earned + ' / ' + progress.goal + ' koin · spesies ' + progress.species + '/' + progress.speciesTotal, x + 20, y + h - 22, 14, '#5d4026', 'left', '700');
}

function drawSpotPicker(ctx, world) {
  text(ctx, 'PILIH SPOT (1-5 / klik) — umpan: ' + baitById(world.baitId).name, 36, 478, 17, '#fff3d6', 'left', '800');
  BAITS.forEach((bait, index) => {
    const rect = baitChipRect(index);
    const active = world.baitId === bait.id;
    panel(ctx, rect.x, rect.y, rect.w, rect.h, active ? 'rgba(242,182,74,0.96)' : 'rgba(26,38,48,0.82)');
    text(ctx, bait.name, rect.x + rect.w / 2, rect.y + 13, 13, active ? '#3d2c1c' : '#f4ecd8', 'center', '700');
    text(ctx, 'stok ' + (world.baitStock[bait.id] || 0), rect.x + rect.w / 2, rect.y + 27, 11, active ? '#6b5136' : 'rgba(244,236,216,0.7)', 'center', '600');
  });
  const warung = warungButtonRect();
  panel(ctx, warung.x, warung.y, warung.w, warung.h, 'rgba(140,74,52,0.95)');
  text(ctx, 'WARUNG (W) jual/beli', warung.x + warung.w / 2, warung.y + 18, 14, '#fff6e0', 'center', '800');
  SPOTS.forEach((spot, index) => {
    const rect = spotCardRect(index);
    const active = world.spotId === spot.id;
    panel(ctx, rect.x, rect.y, rect.w, rect.h, active ? 'rgba(255,236,196,0.97)' : 'rgba(255,248,232,0.9)');
    text(ctx, (index + 1) + '. ' + spot.name, rect.x + 14, rect.y + 24, 16, '#3d2c1c', 'left', '800');
    text(ctx, 'dalam ' + spot.depth + ' m · arus ' + Math.round(spot.current * 100) + '%', rect.x + 14, rect.y + 48, 13, '#6b5136', 'left', '600');
    wrapText(ctx, spot.note, rect.x + 14, rect.y + 72, rect.w - 28, 16, 13, '#5d4a34');
  });
}

function wrapText(ctx, value, x, y, maxWidth, lineHeight, size, color) {
  ctx.font = '500 ' + size + 'px Georgia, serif';
  const words = value.split(' ');
  let line = '';
  let row = 0;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      text(ctx, line, x, y + row * lineHeight, size, color, 'left', '500');
      line = word;
      row += 1;
      if (row > 1) return;
    } else {
      line = trial;
    }
  }
  if (line) text(ctx, line, x, y + row * lineHeight, size, color, 'left', '500');
}

function drawCastBar(ctx, world) {
  const spot = spotById(world.spotId);
  panel(ctx, 290, 566, 700, 112, 'rgba(26,38,48,0.88)');
  text(ctx, 'LEMPAR DI ' + spot.name.toUpperCase() + ' — SPASI / klik di zona hijau', 640, 592, 18, '#ffe2a8', 'center', '800');
  const barX = 340;
  const barW = 600;
  const barY = 622;
  roundRect(ctx, barX, barY, barW, 26, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  const sweetX = barX + barW * 0.72;
  roundRect(ctx, sweetX - 42, barY, 84, 26, 12);
  ctx.fillStyle = '#58b368';
  ctx.fill();
  roundRect(ctx, sweetX - 14, barY, 28, 26, 8);
  ctx.fillStyle = '#ffd23e';
  ctx.fill();
  const needleX = barX + world.castPower * barW;
  ctx.fillStyle = '#fff6e0';
  ctx.beginPath();
  ctx.moveTo(needleX, barY - 10);
  ctx.lineTo(needleX - 9, barY - 24);
  ctx.lineTo(needleX + 9, barY - 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(needleX - 2, barY - 6, 4, 38);
  text(ctx, 'dekat perahu', barX, barY + 44, 12, 'rgba(244,236,216,0.75)', 'left', '600');
  text(ctx, 'alur dalam', sweetX, barY + 44, 12, '#a8e0b0', 'center', '700');
  text(ctx, 'terlalu jauh', barX + barW, barY + 44, 12, 'rgba(244,236,216,0.75)', 'right', '600');
}

function drawReelGauge(ctx, world) {
  panel(ctx, 290, 548, 700, 132, 'rgba(26,38,48,0.9)');
  const running = world.fishRun > 0;
  text(ctx, running ? 'IKAN LARI — LEPAS SENAR!' : 'IKAN DIAM — TAHAN SPASI / MOUSE UNTUK GULUNG', 640, 576, 19, running ? '#ff9a7a' : '#a8e0b0', 'center', '800');
  const barX = 340;
  const barW = 600;
  // Tension bar with safe, warning and snap zones.
  const zones = [[0, 0.55, '#58b368'], [0.55, 0.8, '#f2b64a'], [0.8, 1, '#d64533']];
  for (const [from, to, color] of zones) {
    ctx.fillStyle = color;
    ctx.fillRect(barX + barW * from, 600, barW * (to - from), 22);
  }
  const needleX = barX + Math.min(1, world.tension) * barW;
  ctx.fillStyle = '#fff6e0';
  ctx.fillRect(needleX - 3, 594, 6, 34);
  text(ctx, 'tegangan senar', barX, 640, 13, 'rgba(244,236,216,0.85)', 'left', '600');
  text(ctx, 'PUTUS', barX + barW, 640, 13, '#ff9a7a', 'right', '800');
  // Distance bar: fish to boat.
  roundRect(ctx, barX, 652, barW, 12, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  roundRect(ctx, barX, 652, barW * (1 - Math.min(1, world.lineDistance)), 12, 6);
  ctx.fillStyle = '#7fc4d8';
  ctx.fill();
  text(ctx, 'jarak ke perahu', barX, 672, 12, 'rgba(244,236,216,0.75)', 'left', '600');
}

function drawCaught(ctx, world) {
  const entry = world.lastCatch;
  if (!entry) return;
  const fish = speciesById(entry.speciesId);
  panel(ctx, 390, 150, 500, 330, 'rgba(255,248,232,0.96)');
  text(ctx, 'DAPAT!', 640, 192, 34, '#a8522e', 'center', '900');
  drawFish(ctx, fish, 640, 272, 300, false, -0.06);
  text(ctx, fish.name + ' · ' + entry.kg.toFixed(2) + ' kg', 640, 352, 26, '#3d2c1c', 'center', '800');
  text(ctx, fish.latin, 640, 382, 16, '#8a6a48', 'center', '500', 'Georgia, serif');
  text(ctx, 'nilai warung ' + entry.value + ' koin · keranjang ' + world.basket.length + ' ekor (' + basketValue(world) + ' koin)', 640, 412, 16, '#5d4026', 'center', '700');
  panel(ctx, 490, 500, 300, 50, 'rgba(180,84,44,0.95)');
  text(ctx, 'SPASI / KLIK — LANJUT', 640, 525, 17, '#fff6e0', 'center', '800');
}

function drawShop(ctx, world) {
  panel(ctx, 42, 96, 1196, 560, 'rgba(255,246,228,0.97)');
  text(ctx, WARUNG.name, 66, 132, 30, '#5d3520', 'left', '900');
  text(ctx, '"' + WARUNG.greeting + '"', 66, 164, 16, '#8a6a48', 'left', '500');
  text(ctx, 'koin ' + world.coins, 1214, 132, 24, '#a86a1e', 'right', '800');
  // Left: sell the basket.
  text(ctx, 'KERANJANG HARI INI', 66, 202, 16, '#5d4026', 'left', '800');
  const rows = world.basket.slice(-8);
  if (rows.length === 0) text(ctx, 'Kosong. Sungai menunggu.', 66, 234, 15, '#8a6a48', 'left', '500');
  rows.forEach((entry, index) => {
    const fish = speciesById(entry.speciesId);
    const rowY = 232 + index * 34;
    drawFish(ctx, fish, 104, rowY, 58, false, 0);
    text(ctx, fish.name + ' ' + entry.kg.toFixed(2) + ' kg', 146, rowY, 15, '#3d2c1c', 'left', '600');
    text(ctx, entry.value + '', 406, rowY, 15, '#a86a1e', 'right', '700');
  });
  const sell = sellButtonRect();
  panel(ctx, sell.x, sell.y, sell.w, sell.h, basketValue(world) > 0 ? 'rgba(88,150,80,0.96)' : 'rgba(150,140,124,0.9)');
  text(ctx, 'JUAL SEMUA (' + basketValue(world) + ' koin) — S', sell.x + sell.w / 2, sell.y + 26, 17, '#fff6e0', 'center', '800');
  text(ctx, 'terkumpul ' + world.earnedTotal + ' / ' + LEDGER_COIN_GOAL + ' koin', 66, 606, 15, '#5d4026', 'left', '700');
  // Middle: six baits.
  text(ctx, 'UMPAN (6)', 452, 202 - 34, 16, '#5d4026', 'left', '800');
  BAITS.forEach((bait, index) => {
    const rect = shopBaitRect(index);
    const afford = world.coins >= bait.price;
    panel(ctx, rect.x, rect.y, rect.w, rect.h, afford ? 'rgba(255,255,255,0.85)' : 'rgba(230,222,206,0.8)');
    text(ctx, bait.name, rect.x + 14, rect.y + 15, 15, '#3d2c1c', 'left', '700');
    text(ctx, 'stok ' + (world.baitStock[bait.id] || 0) + (bait.reusable ? ' · awet' : ' · +5'), rect.x + 14, rect.y + 33, 12, '#8a6a48', 'left', '500');
    text(ctx, bait.price + ' koin', rect.x + rect.w - 14, rect.y + 22, 15, afford ? '#a86a1e' : '#b09a80', 'right', '800');
  });
  // Right: nine upgrades.
  text(ctx, 'PERLENGKAPAN (9)', 806, 132, 16, '#5d4026', 'left', '800');
  UPGRADES.forEach((upgrade, index) => {
    const rect = shopUpgradeRect(index);
    const owned = hasUpgrade(world, upgrade.id);
    const afford = world.coins >= upgrade.price;
    panel(ctx, rect.x, rect.y, rect.w, rect.h, owned ? 'rgba(214,232,196,0.95)' : afford ? 'rgba(255,255,255,0.85)' : 'rgba(230,222,206,0.8)');
    text(ctx, upgrade.name, rect.x + 14, rect.y + 14, 15, '#3d2c1c', 'left', '700');
    text(ctx, upgrade.note, rect.x + 14, rect.y + 30, 12, '#8a6a48', 'left', '500');
    text(ctx, owned ? 'TERPASANG' : upgrade.price + ' koin', rect.x + rect.w - 14, rect.y + 20, 14, owned ? '#4a7a3c' : afford ? '#a86a1e' : '#b09a80', 'right', '800');
  });
  const close = closeShopRect();
  panel(ctx, close.x, close.y, close.w, close.h, 'rgba(180,84,44,0.95)');
  text(ctx, 'KEMBALI KE SUNGAI (W / Esc)', close.x + close.w / 2, close.y + 22, 16, '#fff6e0', 'center', '800');
}

function drawDusk(ctx, world) {
  panel(ctx, 330, 118, 620, 452, 'rgba(32,36,58,0.9)');
  text(ctx, world.phase === PHASE_DONE ? 'LEDGER TUJUH HARI' : 'SENJA HARI ' + world.day, 640, 162, 34, '#ffe2a8', 'center', '900');
  const today = world.ledger.filter((entry) => entry.day === world.day);
  text(ctx, today.length + ' tangkapan hari ini · ' + world.ledger.length + ' total · spesies ' + Object.keys(world.speciesSeen).length + '/18', 640, 200, 17, '#e8ddc2', 'center', '600');
  const rows = (world.phase === PHASE_DONE ? world.ledger.slice(-7) : today.slice(-7));
  rows.forEach((entry, index) => {
    const fish = speciesById(entry.speciesId);
    const rowY = 240 + index * 34;
    drawFish(ctx, fish, 430, rowY, 64, false, 0);
    text(ctx, fish.name, 478, rowY, 16, '#f4ecd8', 'left', '700');
    text(ctx, entry.kg.toFixed(2) + ' kg', 760, rowY, 15, '#d8c9a3', 'right', '600');
    text(ctx, entry.value + ' koin', 856, rowY, 15, '#ffd98a', 'right', '700');
  });
  if (rows.length === 0) text(ctx, 'Hari tanpa tangkapan. Besok fajar lagi.', 640, 270, 16, '#d8c9a3', 'center', '500');
  const progress = ledgerProgress(world);
  text(ctx, 'terkumpul ' + progress.earned + ' / ' + progress.goal + ' koin · koin di saku ' + world.coins, 640, 492, 18, '#ffe2a8', 'center', '800');
  if (world.phase === PHASE_DONE) {
    text(ctx, progress.earned >= progress.goal ? 'Target tercapai. Bu Sari mentraktir kopi.' : 'Target belum tercapai. Sungai tidak pernah tutup.', 640, 522, 16, '#e8ddc2', 'center', '600');
  }
  panel(ctx, 470, 592, 340, 52, 'rgba(180,84,44,0.95)');
  text(ctx, world.phase === PHASE_DONE ? 'SPASI — MINGGU BARU' : 'SPASI — FAJAR HARI ' + (world.day + 1), 640, 618, 17, '#fff6e0', 'center', '800');
}

export function drawWorld(ctx, world, clock) {
  const palette = drawSky(ctx, world, clock);
  drawForest(ctx, palette, clock);
  drawWater(ctx, world, palette, clock);
  drawWarung(ctx, world, clock);
  const rod = drawBoatAndFisherman(ctx, world, clock);
  drawLineAndFish(ctx, world, clock, rod);
  drawHud(ctx, world);
  if (world.phase === PHASE_COVER) drawCover(ctx, world);
  else if (world.phase === PHASE_SPOT) { drawMessage(ctx, world); drawSpotPicker(ctx, world); }
  else if (world.phase === PHASE_CAST) { drawMessage(ctx, world); drawCastBar(ctx, world); }
  else if (world.phase === PHASE_WAIT || world.phase === PHASE_BITE) drawMessage(ctx, world);
  else if (world.phase === PHASE_REEL) drawReelGauge(ctx, world);
  else if (world.phase === PHASE_CAUGHT) drawCaught(ctx, world);
  else if (world.phase === PHASE_SHOP) drawShop(ctx, world);
  else if (world.phase === PHASE_DUSK || world.phase === PHASE_DONE) drawDusk(ctx, world);
  text(ctx, '1-5 spot · Q/E umpan · SPASI lempar/sentak/tahan gulung · W warung · M suara', 640, 706, 13, 'rgba(255,244,220,0.85)', 'center', '600');
}
