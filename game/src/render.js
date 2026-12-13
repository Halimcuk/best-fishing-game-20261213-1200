// Drawing the Kahayan: sky by the hour, five spot backdrops, the klotok and its fisherman,
// Ibu Sari's floating warung with the hour's price board, species-true fish, the tension fight,
// and the ledger panels. Canvas only, no images; every frame is drawn from world state.
import { BAITS, SPOTS, SUBTITLE, TARGET_RP, TITLE, UPGRADES, formatClock, formatRp, priceMultiplierAt } from './data.js';
import { PHASE, dayGrade, fishValue, gearStats, keepNetValue } from './world.js';

export const VIEW = { width: 1280, height: 720 };
const HUD_H = 82;
const SCENE_BOTTOM = 638;
const WATER_Y = 452;
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'Verdana, Geneva, sans-serif';

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1); const b = p(c2);
  return 'rgb(' + a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',') + ')';
}

/** Sky colours through the day: dawn gold, noon blue, lunch glare, dusk ember. */
function skyAt(clock) {
  const stops = [
    [330, '#2c3e63', '#e8906a', '#f7c873'],
    [450, '#5d8fc0', '#cfe3ee', '#ffe9b8'],
    [720, '#4a90c8', '#bfe0f2', '#fff3cf'],
    [960, '#5d84b8', '#e8d9b0', '#ffd98a'],
    [1080, '#33355e', '#c96a52', '#f2a65a'],
  ];
  for (let i = 1; i < stops.length; i += 1) {
    if (clock <= stops[i][0]) {
      const t = (clock - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]);
      return [mixColor(stops[i - 1][1], stops[i][1], t), mixColor(stops[i - 1][2], stops[i][2], t), mixColor(stops[i - 1][3], stops[i][3], t)];
    }
  }
  return [stops[4][1], stops[4][2], stops[4][3]];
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

function panel(ctx, x, y, w, h, fill = 'rgba(16,34,36,0.92)') {
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(247,200,115,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, font = SANS, align = 'left', weight = 'bold') {
  ctx.font = weight + ' ' + size + 'px ' + font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

/** One fish, drawn to its species: shape, pattern, whiskers, colours from data.js. */
export function drawFish(ctx, species, x, y, length, angle, flip) {
  const hRatio = species.shape === 'deep' ? 0.46 : species.shape === 'long' ? 0.24 : 0.33;
  const h = length * hRatio;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(-1, 1);
  // tail
  ctx.fillStyle = species.body;
  ctx.beginPath();
  ctx.moveTo(-length * 0.42, 0);
  ctx.lineTo(-length * 0.62, -h * 0.62);
  ctx.lineTo(-length * 0.56, 0);
  ctx.lineTo(-length * 0.62, h * 0.62);
  ctx.closePath();
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.72, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-length * 0.46, 0);
  ctx.quadraticCurveTo(-length * 0.1, -h * 0.62, length * 0.3, -h * 0.34);
  ctx.quadraticCurveTo(length * 0.52, -h * 0.1, length * 0.52, 0);
  ctx.quadraticCurveTo(length * 0.52, h * 0.16, length * 0.28, h * 0.36);
  ctx.quadraticCurveTo(-length * 0.12, h * 0.6, -length * 0.46, 0);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = 'rgba(20,30,26,0.85)';
  if (species.pattern === 'stripe') ctx.fillRect(-length * 0.46, -h * 0.07, length, h * 0.14);
  if (species.pattern === 'bars') {
    for (let i = 0; i < 5; i += 1) ctx.fillRect(-length * 0.34 + i * length * 0.16, -h / 2, length * 0.055, h);
  }
  if (species.pattern === 'spots' || species.pattern === 'blotch') {
    for (let i = 0; i < 9; i += 1) {
      const px = -length * 0.38 + ((i * 37) % 80) / 100 * length;
      const py = Math.sin(i * 2.7) * h * 0.24;
      ctx.beginPath();
      ctx.ellipse(px, py, length * (species.pattern === 'blotch' ? 0.09 : 0.035), h * 0.16, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (species.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(255,235,200,0.8)';
    ctx.lineWidth = Math.max(1.5, length * 0.012);
    for (let row = 0; row < 3; row += 1) {
      for (let i = 0; i < 7; i += 1) {
        ctx.beginPath();
        ctx.arc(-length * 0.34 + i * length * 0.12 + (row % 2) * length * 0.05, -h * 0.22 + row * h * 0.22, length * 0.055, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  // dorsal and pectoral fins
  ctx.fillStyle = species.body;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(-length * 0.18, -h * 0.42);
  ctx.quadraticCurveTo(length * 0.02, -h * 0.78, length * 0.2, -h * 0.36);
  ctx.quadraticCurveTo(0, -h * 0.3, -length * 0.18, -h * 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(length * 0.16, h * 0.14);
  ctx.quadraticCurveTo(length * 0.02, h * 0.52, -length * 0.08, h * 0.4);
  ctx.quadraticCurveTo(length * 0.06, h * 0.1, length * 0.16, h * 0.14);
  ctx.fill();
  ctx.globalAlpha = 1;
  // gill, eye, mouth
  ctx.strokeStyle = 'rgba(20,30,26,0.55)';
  ctx.lineWidth = Math.max(1.5, length * 0.014);
  ctx.beginPath();
  ctx.arc(length * 0.3, 0, h * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#14201c';
  ctx.beginPath();
  ctx.arc(length * 0.38, -h * 0.12, Math.max(2.4, length * 0.032), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff8e6';
  ctx.beginPath();
  ctx.arc(length * 0.39, -h * 0.15, Math.max(1, length * 0.012), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,26,0.7)';
  ctx.beginPath();
  ctx.arc(length * 0.5, h * 0.05, length * 0.045, 0.4, 2.4);
  ctx.stroke();
  if (species.whiskers) {
    ctx.strokeStyle = 'rgba(240,230,205,0.9)';
    ctx.lineWidth = Math.max(1.4, length * 0.012);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(length * 0.5, h * 0.08);
      ctx.quadraticCurveTo(length * 0.68, h * 0.08 + s * h * 0.3, length * 0.6, h * 0.1 + s * h * 0.62);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawForest(ctx, world, baseY, color, scale, seedOff) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= VIEW.width; x += 16) {
    const n = Math.sin((x + seedOff) * 0.021) * 0.5 + Math.sin((x + seedOff) * 0.007) * 0.5;
    ctx.lineTo(x, baseY - (26 + (n * 0.5 + 0.5) * 54) * scale);
  }
  ctx.lineTo(VIEW.width, baseY);
  ctx.closePath();
  ctx.fill();
  // emergent kapok crowns
  for (let i = 0; i < 7; i += 1) {
    const x = 60 + i * 185 + Math.sin(i * 9 + seedOff) * 30;
    const top = baseY - (92 + (i % 3) * 16) * scale;
    ctx.fillRect(x - 3, top, 6, baseY - top);
    ctx.beginPath();
    ctx.ellipse(x, top, 58 * scale, 17 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSpotBackdrop(ctx, world) {
  const spot = SPOTS[world.spotIndex];
  ctx.save();
  if (spot.id === 'jembatan') {
    ctx.fillStyle = 'rgba(38,48,58,0.92)';
    ctx.fillRect(0, 236, VIEW.width, 26);
    ctx.fillRect(0, 262, VIEW.width, 8);
    for (const x of [150, 560, 970]) ctx.fillRect(x, 262, 44, WATER_Y - 262 + 60);
    ctx.strokeStyle = 'rgba(200,215,225,0.5)';
    ctx.lineWidth = 3;
    for (let x = 30; x < VIEW.width; x += 90) {
      ctx.beginPath(); ctx.moveTo(x, 236); ctx.lineTo(x, 214); ctx.stroke();
    }
    text(ctx, 'JEMBATAN KAHAYAN', 640, 228, 19, 'rgba(230,240,245,0.85)', SANS, 'center');
  } else if (spot.id === 'dermaga') {
    ctx.fillStyle = '#4a3826';
    for (let x = 30; x < 520; x += 62) ctx.fillRect(x, WATER_Y + 18, 13, 120);
    ctx.fillRect(0, WATER_Y + 6, 540, 15);
    ctx.fillStyle = '#5d4830';
    for (let x = 8; x < 540; x += 46) ctx.fillRect(x, WATER_Y + 2, 40, 7);
  } else if (spot.id === 'rawa') {
    ctx.strokeStyle = 'rgba(30,42,30,0.95)';
    ctx.lineWidth = 9;
    for (let i = 0; i < 9; i += 1) {
      const x = 40 + i * 150;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y + 70);
      ctx.quadraticCurveTo(x + 26, WATER_Y - 30, x + 6, WATER_Y - 130 - (i % 3) * 34);
      ctx.stroke();
      ctx.fillStyle = 'rgba(38,58,38,0.95)';
      ctx.beginPath();
      ctx.ellipse(x + 6, WATER_Y - 142 - (i % 3) * 34, 62, 24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (spot.id === 'muara') {
    ctx.fillStyle = 'rgba(46,84,58,0.95)';
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y + 4);
    ctx.quadraticCurveTo(300, WATER_Y - 66, 560, WATER_Y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(760, WATER_Y + 4);
    ctx.quadraticCurveTo(1020, WATER_Y - 58, 1280, WATER_Y + 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawWarung(ctx, world) {
  const x = 1006; const hullY = WATER_Y + 42;
  ctx.save();
  // hull
  ctx.fillStyle = '#6b4429';
  ctx.beginPath();
  ctx.moveTo(x - 8, hullY);
  ctx.lineTo(x + 268, hullY);
  ctx.lineTo(x + 238, hullY + 40);
  ctx.lineTo(x + 26, hullY + 40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#84552f';
  ctx.fillRect(x - 8, hullY - 8, 276, 10);
  // posts and thatch roof
  ctx.fillStyle = '#4a3826';
  ctx.fillRect(x + 18, hullY - 108, 9, 108);
  ctx.fillRect(x + 232, hullY - 108, 9, 108);
  ctx.fillStyle = '#8a6a38';
  ctx.beginPath();
  ctx.moveTo(x - 26, hullY - 104);
  ctx.lineTo(x + 130, hullY - 158);
  ctx.lineTo(x + 286, hullY - 104);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,50,24,0.6)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x - 10 + i * 34, hullY - 108 - Math.abs(i - 4) * -7);
    ctx.lineTo(x + 2 + i * 34, hullY - 96);
    ctx.stroke();
  }
  // back wall and counter
  ctx.fillStyle = '#7a5a36';
  ctx.fillRect(x + 24, hullY - 104, 212, 62);
  ctx.fillStyle = '#5d4230';
  ctx.fillRect(x + 14, hullY - 44, 232, 12);
  // Ibu Sari behind the counter, headscarf and all
  ctx.fillStyle = '#b8512f';
  ctx.beginPath();
  ctx.arc(x + 196, hullY - 82, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath();
  ctx.arc(x + 196, hullY - 78, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e7a72';
  ctx.fillRect(x + 180, hullY - 66, 32, 26);
  // crates, jars, hanging fish
  ctx.fillStyle = '#97713f';
  ctx.fillRect(x + 36, hullY - 66, 34, 24);
  ctx.fillRect(x + 76, hullY - 60, 28, 18);
  ctx.fillStyle = '#c8b088';
  ctx.beginPath(); ctx.arc(x + 128, hullY - 54, 11, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 152, hullY - 52, 9, 0, Math.PI * 2); ctx.fill();
  // sign
  panel(ctx, x + 6, hullY - 212, 248, 50, 'rgba(94,58,28,0.96)');
  text(ctx, 'WARUNG APUNG', x + 130, hullY - 186, 21, '#ffe9b8', SERIF, 'center');
  text(ctx, 'IBU SARI', x + 130, hullY - 166, 15, '#f7c873', SANS, 'center');
  // the hour's price board: the twist of the game, readable from the boat
  const mult = priceMultiplierAt(world.clock);
  panel(ctx, x + 38, hullY + 52, 184, 58, 'rgba(20,40,38,0.94)');
  text(ctx, 'HARGA IKAN x' + mult.toFixed(2), x + 130, hullY + 78, 19, mult >= 1.35 ? '#8ef0a0' : '#ffe9b8', SANS, 'center');
  text(ctx, mult >= 1.5 ? 'PUNCAK MAKAN SIANG!' : 'puncak 12:00 x1.60', x + 130, hullY + 100, 14, '#bfe3d8', SANS, 'center', 'normal');
  // lanterns
  for (const lx of [x + 30, x + 230]) {
    const glow = ctx.createRadialGradient(lx, hullY - 92, 2, lx, hullY - 92, 34);
    glow.addColorStop(0, 'rgba(255,205,110,0.85)');
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, hullY - 92, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffdf9e';
    ctx.beginPath(); ctx.arc(lx, hullY - 92, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawBoatAndFisher(ctx, world, rodTip) {
  const bob = Math.sin(world.time * 1.6) * 3;
  const hullY = WATER_Y + 108 + bob;
  ctx.save();
  // klotok hull
  ctx.fillStyle = '#5d3d24';
  ctx.beginPath();
  ctx.moveTo(96, hullY);
  ctx.lineTo(452, hullY);
  ctx.quadraticCurveTo(486, hullY + 6, 470, hullY + 30);
  ctx.lineTo(150, hullY + 42);
  ctx.quadraticCurveTo(104, hullY + 34, 96, hullY);
  ctx.fill();
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(96, hullY - 9, 368, 11);
  ctx.fillStyle = '#2e7a72';
  ctx.fillRect(96, hullY + 12, 362, 7);
  // keep-net hanging off the side, fuller as the day goes
  ctx.strokeStyle = 'rgba(230,220,190,0.8)';
  ctx.lineWidth = 2;
  ctx.strokeRect(392, hullY + 16, 46, 40);
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath(); ctx.moveTo(392 + i * 11, hullY + 16); ctx.lineTo(392 + i * 11, hullY + 56); ctx.stroke();
  }
  if (world.keep.length) {
    ctx.fillStyle = 'rgba(160,190,170,0.85)';
    ctx.beginPath();
    ctx.ellipse(415, hullY + 42, 18, 9, 0.3, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, String(world.keep.length), 415, hullY + 48, 17, '#10222a', SANS, 'center');
  }
  // fisherman: legs, teal shirt, tudung hat
  const fx = 300; const fy = hullY - 9;
  ctx.strokeStyle = '#33424e';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fx, fy - 52); ctx.lineTo(fx - 16, fy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx, fy - 52); ctx.lineTo(fx + 22, fy); ctx.stroke();
  ctx.strokeStyle = '#177e74';
  ctx.lineWidth = 21;
  ctx.beginPath(); ctx.moveTo(fx, fy - 52); ctx.lineTo(fx + 8, fy - 112); ctx.stroke();
  ctx.fillStyle = '#d99a68';
  ctx.beginPath(); ctx.arc(fx + 11, fy - 128, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9a24e';
  ctx.beginPath();
  ctx.moveTo(fx - 26, fy - 136);
  ctx.lineTo(fx + 11, fy - 164);
  ctx.lineTo(fx + 48, fy - 136);
  ctx.closePath();
  ctx.fill();
  // arms to the rod handle
  const hand = { x: fx + 52, y: fy - 96 };
  ctx.strokeStyle = '#177e74';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(fx + 8, fy - 106); ctx.lineTo(hand.x, hand.y); ctx.stroke();
  ctx.strokeStyle = '#d99a68';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(hand.x - 14, hand.y + 4); ctx.lineTo(hand.x + 8, hand.y - 3); ctx.stroke();
  // rod, bending with power or tension
  const bend = world.phase === PHASE.REELING && world.fish ? world.fish.tension / 100
    : world.phase === PHASE.CHARGING ? world.power * 0.7 : 0.12;
  rodTip.x = hand.x + 218 - bend * 66;
  rodTip.y = hand.y - 148 + bend * 74;
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(hand.x - 34, hand.y + 16);
  ctx.quadraticCurveTo(hand.x + 120, hand.y - 104 + bend * 30, rodTip.x, rodTip.y);
  ctx.stroke();
  ctx.fillStyle = '#8a97a3';
  ctx.beginPath(); ctx.arc(hand.x + 6, hand.y + 12, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  return { hand, hullY };
}

function bobberPos(world) {
  return { x: 500 + world.castX * 470, y: WATER_Y + 74 + world.castX * 52 };
}
function fishPos(world) {
  const fish = world.fish;
  const t = Math.max(0, Math.min(1, fish.distance / 100));
  return {
    x: 470 + t * 500,
    y: WATER_Y + 96 + t * 34 - fish.leapT * 86,
  };
}

function drawScene(ctx, world) {
  const [skyTop, skyMid, skyLow] = skyAt(world.clock);
  const sky = ctx.createLinearGradient(0, HUD_H, 0, WATER_Y);
  sky.addColorStop(0, skyTop);
  sky.addColorStop(0.62, skyMid);
  sky.addColorStop(1, skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, HUD_H, VIEW.width, WATER_Y - HUD_H);
  // sun on its arc
  const dayT = (world.clock - 330) / 750;
  const sunX = 140 + dayT * 1000;
  const sunY = WATER_Y - 26 - Math.sin(Math.max(0, Math.min(1, dayT)) * Math.PI) * 250;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, 'rgba(255,230,170,0.95)');
  glow.addColorStop(0.25, 'rgba(255,205,120,0.55)');
  glow.addColorStop(1, 'rgba(255,205,120,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(sunX, sunY, 130, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff2cf';
  ctx.beginPath(); ctx.arc(sunX, sunY, 27, 0, Math.PI * 2); ctx.fill();
  // clouds
  ctx.fillStyle = 'rgba(255,248,235,0.75)';
  for (let i = 0; i < 6; i += 1) {
    const cx = ((i * 263 + world.time * 7) % 1420) - 70;
    const cy = 128 + (i % 3) * 44;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 52, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawForest(ctx, world, WATER_Y + 6, 'rgba(52,84,72,0.75)', 0.8, 40);
  drawSpotBackdrop(ctx, world);
  drawForest(ctx, world, WATER_Y + 14, 'rgba(30,58,48,0.95)', 0.55, 310);
  // river
  const spot = SPOTS[world.spotIndex];
  const water = ctx.createLinearGradient(0, WATER_Y, 0, SCENE_BOTTOM);
  water.addColorStop(0, mixColor('#7fb6b0', spot.hue, 0.45));
  water.addColorStop(0.35, spot.hue);
  water.addColorStop(1, '#12333a');
  ctx.fillStyle = water;
  ctx.fillRect(0, WATER_Y, VIEW.width, SCENE_BOTTOM - WATER_Y);
  // sun path and current streaks
  ctx.strokeStyle = 'rgba(255,226,160,0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 26; i += 1) {
    const y = WATER_Y + 14 + i * 7;
    const wob = Math.sin(world.time * 1.7 + i * 1.9) * 16;
    const len = 26 + ((i * 53) % 70);
    ctx.beginPath();
    ctx.moveTo(sunX - len / 2 + wob, y);
    ctx.lineTo(sunX + len / 2 + wob, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(220,245,240,0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 34; i += 1) {
    const x = ((i * 173 + world.time * 22) % 1340) - 30;
    const y = WATER_Y + 22 + ((i * 47) % 150);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 34 + (i % 4) * 12, y); ctx.stroke();
  }
  if (spot.id === 'lubuk') { // rapids foam above the deep pool
    ctx.fillStyle = 'rgba(240,250,248,0.45)';
    for (let i = 0; i < 26; i += 1) {
      const x = 520 + ((i * 97 + world.time * 60) % 560);
      const y = WATER_Y + 16 + ((i * 31) % 44);
      ctx.beginPath(); ctx.ellipse(x, y, 10, 3, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  drawWarung(ctx, world);
  const rodTip = { x: 0, y: 0 };
  drawBoatAndFisher(ctx, world, rodTip);

  // fish shadows circling the bobber while waiting
  if (world.phase === PHASE.WAITING || world.phase === PHASE.BITE) {
    const b = bobberPos(world);
    ctx.fillStyle = 'rgba(10,32,34,0.5)';
    for (let i = 0; i < 3; i += 1) {
      const a = world.time * (0.7 + i * 0.23) + i * 2.1;
      const sx = b.x + Math.cos(a) * (44 + i * 20);
      const sy = b.y + 16 + Math.sin(a) * 9;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 30 - i * 5, 7, Math.cos(a) * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // line, bobber, hooked fish
  ctx.strokeStyle = 'rgba(250,250,240,0.92)';
  ctx.lineWidth = 2.2;
  if (world.phase === PHASE.FLYING) {
    const b = bobberPos(world);
    const t = world.flyT;
    const px = lerp(rodTip.x, b.x, t);
    const py = lerp(rodTip.y, b.y, t) - Math.sin(t * Math.PI) * 130;
    ctx.beginPath(); ctx.moveTo(rodTip.x, rodTip.y); ctx.quadraticCurveTo((rodTip.x + px) / 2, py - 40, px, py); ctx.stroke();
    ctx.fillStyle = '#e8483f';
    ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
  } else if (world.phase === PHASE.WAITING || world.phase === PHASE.BITE) {
    const b = bobberPos(world);
    const dip = world.phase === PHASE.BITE ? 9 : Math.sin(world.time * 3.2) * 2.5;
    ctx.beginPath(); ctx.moveTo(rodTip.x, rodTip.y);
    ctx.quadraticCurveTo((rodTip.x + b.x) / 2, Math.min(rodTip.y, b.y) + 56, b.x, b.y + dip);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(240,255,250,0.65)';
    for (let i = 0; i < 3; i += 1) {
      const r = 12 + ((world.time * 26 + i * 15) % 44);
      ctx.globalAlpha = 1 - r / 58;
      ctx.beginPath(); ctx.ellipse(b.x, b.y + 5, r, r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#e8483f';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6e0';
    ctx.fillRect(b.x - 2, b.y + dip - 17, 4, 12);
    if (world.phase === PHASE.BITE) {
      text(ctx, '!', b.x, b.y - 34, 58, '#ffd23f', SERIF, 'center');
      panel(ctx, b.x - 128, b.y - 128, 256, 46, 'rgba(140,32,24,0.94)');
      text(ctx, 'GIGITAN! SENTAK!', b.x, b.y - 96, 25, '#fff3d6', SANS, 'center');
    }
  } else if (world.phase === PHASE.REELING && world.fish) {
    const f = fishPos(world);
    const tremble = world.fish.telegraph ? Math.sin(world.time * 46) * 4 : 0;
    ctx.beginPath(); ctx.moveTo(rodTip.x, rodTip.y);
    ctx.quadraticCurveTo((rodTip.x + f.x) / 2, (rodTip.y + f.y) / 2 - 26 + tremble, f.x + 52, f.y - 6);
    ctx.stroke();
    const size = 92 + Math.min(120, world.fish.kg * 26);
    const angle = world.fish.leapT > 0.15 ? -0.5 + Math.sin(world.time * 9) * 0.22 : Math.sin(world.time * 5) * 0.12;
    drawFish(ctx, world.fish.species, f.x, f.y, size, angle, true);
    ctx.strokeStyle = 'rgba(240,255,250,0.8)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      const r = 26 + ((world.time * 60 + i * 26) % 76);
      ctx.globalAlpha = 1 - r / 110;
      ctx.beginPath(); ctx.ellipse(f.x, WATER_Y + 104 + (f.y - WATER_Y) * 0.18, r, r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (world.phase === PHASE.READY || world.phase === PHASE.CHARGING || world.phase === PHASE.TITLE) {
    const aimX = 500 + world.aim * 470;
    ctx.setLineDash([6, 8]);
    ctx.strokeStyle = 'rgba(255,233,184,0.75)';
    ctx.beginPath(); ctx.moveTo(rodTip.x, rodTip.y);
    ctx.quadraticCurveTo((rodTip.x + aimX) / 2, rodTip.y - 90, aimX, WATER_Y + 74 + world.aim * 52);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(aimX, WATER_Y + 78 + world.aim * 52, 30, 9, 0, 0, Math.PI * 2); ctx.stroke();
  }

  // splash particles
  ctx.fillStyle = 'rgba(245,255,252,0.92)';
  for (const p of world.particles) {
    const px = 500 + p.x * 470;
    const py = WATER_Y + 96 + p.y * 130;
    ctx.beginPath(); ctx.arc(px, py, p.size, 0, Math.PI * 2); ctx.fill();
  }

  if (world.rain) {
    ctx.strokeStyle = 'rgba(210,235,245,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 130; i += 1) {
      const x = ((i * 97 + world.time * 260) % 1320) - 20;
      const y = HUD_H + ((i * 61 + world.time * 520) % (SCENE_BOTTOM - HUD_H));
      ctx.moveTo(x, y);
      ctx.lineTo(x - 7, y + 22);
    }
    ctx.stroke();
  }
  return rodTip;
}

function drawHud(ctx, world, ui) {
  ctx.fillStyle = '#10262b';
  ctx.fillRect(0, 0, VIEW.width, HUD_H);
  ctx.fillStyle = '#f7c873';
  ctx.fillRect(0, HUD_H - 3, VIEW.width, 3);
  text(ctx, TITLE, 20, 38, 31, '#ffd968', SERIF);
  text(ctx, SUBTITLE, 20, 66, 14.5, '#bfe3d8', SANS, 'left', 'bold');
  // clock and conditions
  text(ctx, formatClock(world.clock), 676, 44, 38, '#fff6d8', SANS, 'center');
  const cond = (world.rain ? 'HUJAN · ' : '') + SPOTS[world.spotIndex].name + ' · Hari ' + world.day;
  text(ctx, cond, 676, 70, 15, world.rain ? '#9fd8f0' : '#bfe3d8', SANS, 'center');
  // the counted catch, big enough to read in a thumbnail
  panel(ctx, 822, 8, 168, 66, 'rgba(23,62,58,0.95)');
  text(ctx, 'IKAN TERTANGKAP', 906, 30, 13.5, '#bfe3d8', SANS, 'center');
  text(ctx, String(world.caughtCount), 906, 68, 42, '#8ef0a0', SANS, 'center');
  panel(ctx, 1002, 8, 262, 66, 'rgba(23,62,58,0.95)');
  text(ctx, 'DOMPET ' + formatRp(world.money), 1133, 34, 20, '#ffe9b8', SANS, 'center');
  text(ctx, 'keramba ' + formatRp(keepNetValue(world)) + ' · target ' + formatRp(TARGET_RP), 1133, 60, 12.5, '#bfe3d8', SANS, 'center', 'normal');
  if (ui.muted) text(ctx, 'SUARA MATI (M)', 648, 96, 13, '#f0b27a', SANS, 'center');
}

function button(ctx, hits, x, y, w, h, label, action, data, fill, fg = '#fff6d8', size = 16) {
  roundRect(ctx, x, y, w, h, 9);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(247,200,115,0.6)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + size * 0.36, size, fg, SANS, 'center');
  hits.push({ x, y, w, h, action, data });
}

function drawBottomBar(ctx, world, ui, hits) {
  ctx.fillStyle = '#0d2026';
  ctx.fillRect(0, SCENE_BOTTOM, VIEW.width, VIEW.height - SCENE_BOTTOM);
  ctx.fillStyle = '#f7c873';
  ctx.fillRect(0, SCENE_BOTTOM, VIEW.width, 3);
  // spot tabs
  SPOTS.forEach((spot, i) => {
    const x = 14 + i * 158;
    const active = i === world.spotIndex;
    button(ctx, hits, x, SCENE_BOTTOM + 10, 150, 40,
      (i + 1) + ' ' + spot.name, 'spot', i,
      active ? '#177e74' : '#1b3a40', active ? '#ffffff' : '#bfe3d8', 14.5);
  });
  // bait selector
  const bait = BAITS[world.baitIndex];
  button(ctx, hits, 814, SCENE_BOTTOM + 10, 34, 40, '‹', 'baitPrev', null, '#1b3a40', '#ffe9b8', 22);
  panel(ctx, 852, SCENE_BOTTOM + 10, 196, 40, 'rgba(27,58,64,0.95)');
  text(ctx, bait.name, 950, SCENE_BOTTOM + 29, 15, '#fff6d8', SANS, 'center');
  text(ctx, 'stok ' + world.baitStock[bait.id] + ' · Q/E ganti', 950, SCENE_BOTTOM + 46, 12.5, '#bfe3d8', SANS, 'center', 'normal');
  button(ctx, hits, 1052, SCENE_BOTTOM + 10, 34, 40, '›', 'baitNext', null, '#1b3a40', '#ffe9b8', 22);
  button(ctx, hits, 1096, SCENE_BOTTOM + 10, 170, 40,
    ui.shop ? 'TUTUP TOKO (B)' : 'TOKO WARUNG (B)', 'shop', null, '#8a5a1e', '#fff6d8', 15);
  text(ctx,
    'Tahan SPASI/klik = tenaga lempar · lepas = lempar · sentak saat ! · tahan/lepas saat menggulung · S jual · H bantuan · P jeda · M suara',
    640, VIEW.height - 8, 14.5, '#9fc4ba', SANS, 'center', 'normal');
}

function drawFightUi(ctx, world) {
  if (world.phase === PHASE.CHARGING) {
    panel(ctx, 440, SCENE_BOTTOM - 74, 400, 58);
    text(ctx, 'TENAGA LEMPAR — lepas untuk melempar', 640, SCENE_BOTTOM - 48, 16, '#ffe9b8', SANS, 'center');
    ctx.fillStyle = '#243d42';
    ctx.fillRect(462, SCENE_BOTTOM - 38, 356, 16);
    const grad = ctx.createLinearGradient(462, 0, 818, 0);
    grad.addColorStop(0, '#8ef0a0');
    grad.addColorStop(0.7, '#ffd23f');
    grad.addColorStop(1, '#e8483f');
    ctx.fillStyle = grad;
    ctx.fillRect(462, SCENE_BOTTOM - 38, 356 * world.power, 16);
    return;
  }
  if (world.phase !== PHASE.REELING || !world.fish) return;
  const fish = world.fish;
  panel(ctx, 330, SCENE_BOTTOM - 104, 620, 92);
  const cue = fish.surge ? 'IKAN BERLARI — LEPAS!' : fish.telegraph ? 'IKAN MENEGANG... siap lepas' : 'TAHAN untuk menggulung';
  text(ctx, cue, 640, SCENE_BOTTOM - 74, 24, fish.surge ? '#ff8a7a' : fish.telegraph ? '#ffd23f' : '#8ef0a0', SANS, 'center');
  // tension bar with safe / danger zones
  ctx.fillStyle = '#243d42';
  ctx.fillRect(362, SCENE_BOTTOM - 62, 556, 20);
  ctx.fillStyle = 'rgba(142,240,160,0.5)';
  ctx.fillRect(362, SCENE_BOTTOM - 62, 556 * 0.55, 20);
  ctx.fillStyle = 'rgba(255,210,63,0.55)';
  ctx.fillRect(362 + 556 * 0.55, SCENE_BOTTOM - 62, 556 * 0.27, 20);
  ctx.fillStyle = 'rgba(232,72,63,0.65)';
  ctx.fillRect(362 + 556 * 0.82, SCENE_BOTTOM - 62, 556 * 0.18, 20);
  ctx.fillStyle = fish.tension > 82 ? '#e8483f' : '#fff6d8';
  ctx.fillRect(362, SCENE_BOTTOM - 62, 556 * Math.min(1, fish.tension / 100), 20);
  text(ctx, 'TEGANGAN SENAR ' + Math.round(fish.tension) + '%', 640, SCENE_BOTTOM - 47, 14, '#10222a', SANS, 'center');
  text(ctx, 'jarak ikan ' + Math.max(0, fish.distance).toFixed(0) + ' m · ' + fish.species.name + ' ±' + fish.kg.toFixed(1) + ' kg',
    640, SCENE_BOTTOM - 20, 15, '#bfe3d8', SANS, 'center', 'normal');
}

function drawCaughtCard(ctx, world) {
  if (world.phase !== PHASE.CAUGHT || !world.lastCatch) return;
  const { species, kg } = world.lastCatch;
  panel(ctx, 392, 150, 496, 196);
  text(ctx, 'TERTANGKAP!  #' + world.caughtCount, 640, 190, 27, '#8ef0a0', SANS, 'center');
  drawFish(ctx, species, 640, 248, 250, -0.06, false);
  text(ctx, species.name + ' — ' + kg.toFixed(2) + ' kg', 640, 316, 25, '#fff6d8', SERIF, 'center');
  text(ctx, species.protected ? 'dilindungi: difoto lalu dilepas' : 'masuk keramba · nilai sekarang ' + formatRp(fishValue(world, { speciesId: species.id, kg, caughtAt: world.clock })),
    640, 340, 15.5, '#bfe3d8', SANS, 'center', 'normal');
}

function drawShop(ctx, world, hits) {
  const x = 684; const y = HUD_H + 10; const w = 584; const h = SCENE_BOTTOM - HUD_H - 20;
  panel(ctx, x, y, w, h, 'rgba(13,32,36,0.97)');
  const mult = priceMultiplierAt(world.clock);
  text(ctx, 'WARUNG APUNG IBU SARI', x + 22, y + 36, 24, '#ffd968', SERIF);
  text(ctx, formatClock(world.clock) + ' · harga ikan x' + mult.toFixed(2) + (mult >= 1.5 ? ' — PUNCAK MAKAN SIANG!' : ' · puncak 12:00 x1.60'),
    x + 22, y + 62, 16, mult >= 1.35 ? '#8ef0a0' : '#bfe3d8', SANS, 'left', 'normal');
  // ledger: the log that shows what the day was worth
  text(ctx, 'BUKU HARIAN — tangkapan & penjualan', x + 22, y + 94, 15, '#f7c873', SANS);
  world.log.slice(0, 5).forEach((entry, i) => {
    const ly = y + 118 + i * 21;
    text(ctx, formatClock(entry.clock), x + 22, ly, 14, '#9fc4ba', SANS, 'left', 'normal');
    text(ctx, entry.text, x + 82, ly, 14, '#eef3e4', SANS, 'left', 'normal');
    if (entry.rp) text(ctx, (entry.rp > 0 ? '+' : '') + formatRp(entry.rp), x + w - 22, ly, 14, entry.rp > 0 ? '#8ef0a0' : '#f0b27a', SANS, 'right');
  });
  const keepValue = keepNetValue(world);
  button(ctx, hits, x + 22, y + 232, w - 44, 44,
    'JUAL SEMUA KERAMBA (' + world.keep.length + ' ikan) — ' + formatRp(keepValue) + '  [S]',
    'sell', null, world.keep.length ? '#1e7a4a' : '#33504a', '#ffffff', 17);
  // baits
  text(ctx, 'UMPAN', x + 22, y + 306, 15, '#f7c873', SANS);
  BAITS.forEach((bait, i) => {
    const bx = x + 22 + (i % 3) * 182;
    const by = y + 316 + Math.floor(i / 3) * 52;
    button(ctx, hits, bx, by, 174, 46,
      bait.name.split(' ')[0] + ' x' + bait.pack + ' · ' + formatRp(bait.price).replace('Rp', '') + ' (stok ' + world.baitStock[bait.id] + ')',
      'buyBait', bait.id, world.money >= bait.price ? '#1b4a52' : '#2a3a3e', '#eef3e4', 13.5);
  });
  // nine upgrades
  text(ctx, 'PERALATAN — 9 upgrade, sekali beli untuk selamanya', x + 22, y + 448, 15, '#f7c873', SANS);
  UPGRADES.forEach((up, i) => {
    const ux = x + 22 + (i % 3) * 182;
    const uy = y + 458 + Math.floor(i / 3) * 30;
    const owned = world.owned.has(up.id);
    button(ctx, hits, ux, uy, 174, 26,
      (owned ? '✓ ' : '') + up.name + (owned ? '' : ' ' + formatRp(up.price).replace('Rp', '')),
      'buyUpgrade', up.id, owned ? '#1e5a3a' : world.money >= up.price ? '#5d4517' : '#2a3a3e',
      owned ? '#bfe8c8' : '#ffe9b8', 11.5);
  });
}

function drawTitle(ctx, world, hits) {
  ctx.fillStyle = 'rgba(8,22,28,0.55)';
  ctx.fillRect(0, HUD_H, VIEW.width, SCENE_BOTTOM - HUD_H);
  panel(ctx, 264, 128, 752, 430, 'rgba(13,34,38,0.96)');
  text(ctx, TITLE, 640, 196, 47, '#ffd968', SERIF, 'center');
  text(ctx, SUBTITLE, 640, 230, 19, '#bfe3d8', SANS, 'center');
  text(ctx, 'Satu hari di Sungai Kahayan, Kalimantan Tengah: 05:30–18:00.', 640, 268, 18, '#eef3e4', SANS, 'center', 'normal');
  text(ctx, 'Tangkap ikan sungai asli, lalu jual ke warung apung Ibu Sari —', 640, 296, 18, '#eef3e4', SANS, 'center', 'normal');
  text(ctx, 'harganya naik menjelang makan siang, jadi waktu jual sama penting dengan tangkapan.', 640, 322, 18, '#eef3e4', SANS, 'center', 'normal');
  const lines = [
    'Mouse / ←→ bidik air jauh-dekat · tahan SPASI/klik tenaga · lepas untuk lempar',
    'Sentak saat tanda ! · menggulung: TAHAN saat ikan diam, LEPAS saat ia berlari',
    '1–5 pindah spot · Q/E umpan · B toko warung · S jual keramba · H bantuan',
    'Target hari ini ' + formatRp(TARGET_RP) + ' buat sewa perahu. Arwana merah dilindungi: foto, lepas, dibayar.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 366 + i * 30, 16.5, '#cfe6da', SANS, 'center', 'normal'));
  button(ctx, hits, 490, 492, 300, 50, 'MULAI MEMANCING  [Enter]', 'start', null, '#1e7a4a', '#ffffff', 19);
}

function drawHelp(ctx) {
  panel(ctx, 304, 118, 672, 452, 'rgba(13,34,38,0.97)');
  text(ctx, 'CARA MAIN', 640, 164, 30, '#ffd968', SERIF, 'center');
  const lines = [
    'Bidik: mouse atau ←/→ memilih air dekat, tengah, atau jauh.',
    'Lempar: tahan SPASI / klik untuk tenaga, lepas untuk melempar.',
    'Gigitan: pelampung bergetar dulu, lalu tanda ! — sentak cepat (SPASI/klik).',
    'Menggulung: TAHAN saat ikan diam, LEPAS saat badannya menegak dan ia berlari.',
    'Senar putus di tegangan 100%; ikan lepas bila senar kendur terlalu lama.',
    'Spot: 1 Dermaga Kayu · 2 Lubuk Riam · 3 Muara · 4 Bawah Jembatan · 5 Rawa Hitam.',
    'Pindah spot makan waktu 20 menit (8 dengan mesin klotok).',
    'Umpan Q/E: tiap spesies punya umpan, jam makan, dan spot kesukaan.',
    'Hujan membangunkan baung, lele, betok. Fajar untuk tapah, belida, arwana.',
    'Jual (S) ke Ibu Sari: harga x0.80 fajar, x1.60 jam 12:00, ikan makin basi.',
    'Toko (B): 6 umpan dan 9 upgrade. Hari tamat 18:00, nilai dihitung di buku harian.',
    'P jeda · M suara · R hari berikutnya setelah tamat.',
  ];
  lines.forEach((line, i) => text(ctx, line, 348, 206 + i * 29, 16.5, '#eef3e4', SANS, 'left', 'normal'));
}

function drawDayEnd(ctx, world, hits) {
  ctx.fillStyle = 'rgba(8,22,28,0.5)';
  ctx.fillRect(0, HUD_H, VIEW.width, SCENE_BOTTOM - HUD_H);
  const verdict = dayGrade(world);
  panel(ctx, 324, 116, 632, 466, 'rgba(13,34,38,0.97)');
  text(ctx, 'SENJA DI KAHAYAN — HARI ' + world.day + ' SELESAI', 640, 164, 27, '#ffd968', SERIF, 'center');
  text(ctx, verdict.grade, 470, 268, 96, '#8ef0a0', SERIF, 'center');
  const rows = [
    ['Ikan tertangkap', world.caughtCount + ' ekor · ' + world.caughtKg.toFixed(1) + ' kg'],
    ['Terjual ke warung', formatRp(world.soldRp)],
    ['Foto arwana dilepas', formatRp(world.photoRp)],
    ['Sisa keramba', formatRp(keepNetValue(world)) + ' (' + world.keep.length + ' ikan)'],
    ['Nilai hari ini', formatRp(verdict.worth) + ' / ' + formatRp(TARGET_RP)],
    ['Ikan terbesar', world.best ? world.best.name + ' ' + world.best.kg.toFixed(2) + ' kg' : '—'],
    ['Sentakan sempurna', String(world.perfectHooks) + ' · ikan lepas ' + world.lostFish],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, 548, 210 + i * 30, 16.5, '#bfe3d8', SANS, 'left', 'normal');
    text(ctx, value, 920, 210 + i * 30, 16.5, '#fff6d8', SANS, 'right');
  });
  text(ctx, verdict.line, 640, 448, 17, '#eef3e4', SERIF, 'center', 'italic');
  world.log.slice(0, 3).forEach((entry, i) => {
    text(ctx, formatClock(entry.clock) + '  ' + entry.text, 640, 480 + i * 22, 14, '#9fc4ba', SANS, 'center', 'normal');
  });
  button(ctx, hits, 470, 540, 340, 40, 'FAJAR BERIKUTNYA  [R]', 'nextDay', null, '#1e7a4a', '#ffffff', 18);
}

/** Draw one frame; returns clickable hitboxes for main.js. */
export function drawGame(ctx, world, ui) {
  const hits = [];
  drawScene(ctx, world);
  drawFightUi(ctx, world);
  drawCaughtCard(ctx, world);
  if (ui.shop && world.phase !== PHASE.TITLE) drawShop(ctx, world, hits);
  if (world.messageT > 0 && world.phase !== PHASE.TITLE && !ui.shop) {
    ctx.font = 'bold 18px ' + SANS;
    const w = Math.min(920, ctx.measureText(world.message).width + 44);
    panel(ctx, 640 - w / 2, HUD_H + 14, w, 42, 'rgba(13,34,38,0.9)');
    text(ctx, world.message, 640, HUD_H + 42, 18, '#fff6d8', SANS, 'center');
  }
  if (world.phase === PHASE.TITLE) drawTitle(ctx, world, hits);
  if (world.phase === PHASE.DAYEND) drawDayEnd(ctx, world, hits);
  if (ui.help) drawHelp(ctx);
  if (ui.paused) {
    panel(ctx, 540, 300, 200, 64);
    text(ctx, 'JEDA (P)', 640, 342, 28, '#ffe9b8', SANS, 'center');
  }
  drawHud(ctx, world, ui);
  drawBottomBar(ctx, world, ui, hits);
  return hits;
}

export { gearStats };
