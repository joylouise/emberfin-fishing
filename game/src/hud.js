// hud.js — Emberfin interface painting: top bar (coins, catches, day timer),
// quest banner, spot/bait selectors, power and tension meters, and the title,
// catch-card, Fishdex, help, pause and day-summary overlays.

import { SPECIES, SPOTS, BAITS, RARITIES, TENSION, formatClock } from './mechanics.js';
import { drawFish } from './fish.js';

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = 'rgba(26,20,48,' + (alpha === undefined ? 0.78 : alpha) + ')';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,120,0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

export function label(ctx, text, x, y, size, color, align, weight) {
  ctx.font = (weight || 700) + ' ' + size + 'px ' + FONT;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(20,12,34,0.55)';
  ctx.fillText(text, x + 1.5, y + 1.5);
  ctx.fillStyle = color || '#fff3e0';
  ctx.fillText(text, x, y);
}

// Clickable button rectangles shared by drawing and input.
export function spotButtons() {
  return SPOTS.map((s, i) => ({ id: 'spot' + i, x: 872 + i * 132, y: 64, w: 124, h: 44, text: s.name }));
}
export function baitButton() {
  return { id: 'bait', x: 872, y: 116, w: 388, h: 40 };
}
export function dexButton() {
  return { id: 'dex', x: 872, y: 164, w: 188, h: 40 };
}
export function muteButton() {
  return { id: 'mute', x: 1072, y: 164, w: 188, h: 40 };
}

function drawButton(ctx, b, text, active) {
  ctx.fillStyle = active ? 'rgba(255,170,80,0.92)' : 'rgba(26,20,48,0.78)';
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 11);
  ctx.fill();
  ctx.strokeStyle = active ? '#ffe2b0' : 'rgba(255,196,120,0.5)';
  ctx.lineWidth = active ? 2.4 : 1.6;
  ctx.stroke();
  label(ctx, text, b.x + b.w / 2, b.y + b.h / 2 + 1, 16.5, active ? '#3a1e10' : '#fff3e0', 'center');
}

// Top-left day ledger: coins, catches, total weight, best fish, timer bar.
export function drawTopBar(ctx, state) {
  panel(ctx, 16, 14, 468, 96);
  // Coin icon.
  ctx.fillStyle = '#ffc94d';
  ctx.beginPath();
  ctx.arc(48, 44, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c98a1e';
  ctx.lineWidth = 3;
  ctx.stroke();
  label(ctx, '¢', 48, 45, 19, '#8a5c10', 'center', 900);
  label(ctx, state.coins + ' coins', 72, 44, 25, '#ffe2a8');
  label(ctx, state.catches + ' caught', 240, 44, 21, '#fff3e0');
  label(ctx, state.totalKg.toFixed(1) + ' kg total', 466, 44, 18, '#ffd9c0', 'right');
  label(ctx, 'Best: ' + (state.bestName ? state.bestName + ' ' + state.bestKg.toFixed(2) + ' kg' : '—'), 36, 78, 17, '#e8d8ff');
  // Golden-hour timer, top center.
  panel(ctx, 528, 14, 224, 64);
  const frac = Math.max(0, state.timeLeft / state.dayLength);
  label(ctx, '☀ ' + formatClock(state.timeLeft), 640, 38, 27, state.timeLeft < 30 ? '#ff9a8a' : '#fff3e0', 'center', 900);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.roundRect(548, 60, 184, 9, 5);
  ctx.fill();
  const grad = ctx.createLinearGradient(548, 0, 732, 0);
  grad.addColorStop(0, '#ff8a4b');
  grad.addColorStop(1, '#ffc94d');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(548, 60, Math.max(9, 184 * frac), 9, 5);
  ctx.fill();
}

// Current quest banner under the ledger.
export function drawQuest(ctx, state) {
  panel(ctx, 16, 118, 468, 52);
  label(ctx, '⭐ QUEST', 36, 144, 16, '#ffc94d');
  if (state.quest) {
    label(ctx, state.quest.text, 132, 144, 19, '#fff3e0');
    label(ctx, '+' + state.quest.coins + '¢', 462, 144, 18, '#ffe2a8', 'right');
  } else {
    label(ctx, 'All quests done — legend of the lake!', 132, 144, 18, '#b8f0c0');
  }
}

// Spot tabs, bait selector, Fishdex and mute buttons (top right).
export function drawSelectors(ctx, state) {
  spotButtons().forEach((b, i) => drawButton(ctx, b, (i + 1) + ' ' + SPOTS[i].name, state.spot === i));
  const bait = BAITS[state.bait];
  const stock = bait.stock === Infinity ? '∞' : '×' + state.baitStock[state.bait];
  drawButton(ctx, baitButton(), 'Bait: ' + bait.name + ' ' + stock + '   (Q to change)', false);
  drawButton(ctx, dexButton(), '📖 Fishdex ' + state.dexCount + '/12 (F)', false);
  drawButton(ctx, muteButton(), state.muted ? '🔇 Sound off (M)' : '🔊 Sound on (M)', false);
}

// Context hint line at the bottom of the screen.
export function drawHint(ctx, text) {
  ctx.font = '700 20px ' + FONT;
  const w = ctx.measureText(text).width + 44;
  panel(ctx, (1280 - w) / 2, 736, w, 46, 0.72);
  label(ctx, text, 640, 760, 20, '#fff3e0', 'center');
}

// Cast power meter while charging (sweet-spot band marks the chosen spot).
export function drawPowerMeter(ctx, power, spotIndex) {
  const x = 440;
  const y = 668;
  const w = 400;
  panel(ctx, x - 18, y - 34, w + 36, 76, 0.8);
  label(ctx, 'CAST POWER', 640, y - 16, 16, '#ffc94d', 'center', 900);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 20, 9);
  ctx.fill();
  const range = SPOTS[spotIndex].castRange;
  ctx.fillStyle = 'rgba(127,208,138,0.75)';
  ctx.fillRect(x + range[0] * w, y, (range[1] - range[0]) * w, 20);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd08a');
  grad.addColorStop(0.6, '#ffc94d');
  grad.addColorStop(1, '#ff6a4b');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(12, power * w), 20, 9);
  ctx.fill();
  label(ctx, 'release in the green to reach ' + SPOTS[spotIndex].name, 640, y + 36, 15, '#e8d8ff', 'center', 600);
}

// The reel-fight tension meter: green zone, snap/slack danger, stamina bar.
export function drawTensionMeter(ctx, fight, speciesName) {
  const x = 390;
  const y = 640;
  const w = 500;
  panel(ctx, x - 22, y - 52, w + 44, 128, 0.85);
  label(ctx, 'REEL! Keep the needle in the green', 640, y - 32, 19, '#fff3e0', 'center', 900);
  // Track with danger ends and the green zone.
  ctx.fillStyle = '#e84a3a';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 24, 10);
  ctx.fill();
  ctx.fillStyle = '#f2b13c';
  ctx.fillRect(x + (TENSION.slackAt / 100) * w, y, ((TENSION.greenLo - TENSION.slackAt) / 100) * w, 24);
  ctx.fillRect(x + (TENSION.greenHi / 100) * w, y, ((TENSION.snapAt - TENSION.greenHi) / 100) * w, 24);
  ctx.fillStyle = '#4dc46a';
  ctx.fillRect(x + (TENSION.greenLo / 100) * w, y, ((TENSION.greenHi - TENSION.greenLo) / 100) * w, 24);
  label(ctx, 'SLACK', x + 30, y + 13, 13, '#ffffff', 'center', 900);
  label(ctx, 'SNAP!', x + w - 32, y + 13, 13, '#ffffff', 'center', 900);
  // Needle.
  const nx = x + (fight.tension / 100) * w;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(nx, y - 8);
  ctx.lineTo(nx - 9, y - 22);
  ctx.lineTo(nx + 9, y - 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(nx - 2.5, y - 4, 5, 32);
  // Fish stamina + distance.
  label(ctx, speciesName + ' stamina', x, y + 46, 15, '#ffd9c0');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(x + 190, y + 38, 310, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#ff8a6a';
  ctx.beginPath();
  ctx.roundRect(x + 190, y + 38, Math.max(8, 310 * Math.max(0, fight.stamina) / 100), 14, 7);
  ctx.fill();
  label(ctx, 'HOLD Space / mouse to reel — release to ease off', 640, y + 66, 15.5, '#e8d8ff', 'center', 600);
}

// Transient toast message (quest done, line snapped, ...).
export function drawToast(ctx, toast) {
  if (!toast) return;
  const a = Math.min(1, toast.age / 0.25, Math.max(0, (toast.life - toast.age) / 0.5));
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = '900 27px ' + FONT;
  const w = ctx.measureText(toast.text).width + 56;
  panel(ctx, (1280 - w) / 2, 196, w, 56, 0.88);
  label(ctx, toast.text, 640, 225, 27, toast.color || '#ffe2a8', 'center', 900);
  ctx.restore();
}

// Title screen over the live lake.
export function drawTitle(ctx, t) {
  ctx.fillStyle = 'rgba(24,16,48,0.34)';
  ctx.fillRect(0, 0, 1280, 800);
  const bounce = Math.sin(t * 1.8) * 5;
  label(ctx, 'EMBERFIN', 640, 128 + bounce, 92, '#ffc94d', 'center', 900);
  label(ctx, '— Golden Hour Fishing —', 640, 186 + bounce, 30, '#fff3e0', 'center', 700);
  panel(ctx, 340, 228, 600, 330, 0.86);
  const lines = [
    ['🎯  Aim with the mouse, HOLD Space to charge,', 19],
    ['     release to cast into the green band.', 19],
    ['🐟  Watch the bobber — press Space the moment', 19],
    ['     the fish bites and the ! flashes.', 19],
    ['🌀  HOLD to reel, release to ease off: keep the', 19],
    ['     tension needle in the green or lose the fish!', 19],
    ['📖  Fill the Fishdex (12 species), finish quests,', 19],
    ['     and make the 3-minute golden hour count.', 19],
  ];
  lines.forEach(([text, size], i) => label(ctx, text, 392, 268 + i * 36, size, '#fff3e0'));
  const pulse = 0.75 + 0.25 * Math.sin(t * 4);
  ctx.save();
  ctx.globalAlpha = pulse;
  label(ctx, '▶  Press ENTER or click to start fishing', 640, 606, 30, '#ffe2a8', 'center', 900);
  ctx.restore();
  label(ctx, '1/2/3 spots · Q bait · F fishdex · P pause · H help · M mute · R restart', 640, 652, 17, '#e8d8ff', 'center', 600);
}

// Catch card: the fish, its size, rarity stars and coin value.
export function drawCatchCard(ctx, state, t) {
  const c = state.lastCatch;
  if (!c) return;
  const rarity = RARITIES[c.species.rarity];
  ctx.fillStyle = 'rgba(24,16,48,0.42)';
  ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 390, 150, 500, 440, 0.94);
  label(ctx, c.isNew ? '✨ NEW SPECIES! ✨' : 'YOU CAUGHT…', 640, 192, 24, c.isNew ? '#ffc94d' : '#e8d8ff', 'center', 900);
  // Sunburst behind the fish.
  ctx.save();
  ctx.translate(640, 308);
  ctx.rotate(t * 0.25);
  ctx.fillStyle = 'rgba(255,201,77,0.16)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(190, -26);
    ctx.lineTo(190, 26);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  drawFish(ctx, c.species, 640, 308 + Math.sin(t * 2.6) * 6, 300, false, { wiggle: t * 6 });
  label(ctx, c.species.name, 640, 418, 40, '#fff3e0', 'center', 900);
  const stars = '★'.repeat(rarity.stars) + '☆'.repeat(5 - rarity.stars);
  label(ctx, stars + '  ' + rarity.name, 640, 456, 24, rarity.color, 'center', 900);
  label(ctx, c.kg.toFixed(2) + ' kg   ·   ' + Math.round(c.cm) + ' cm', 640, 494, 24, '#ffd9c0', 'center');
  label(ctx, 'Sold for ' + c.coins + ' coins  ·  Day total ' + state.coins + '¢ · ' + state.catches + ' caught', 640, 530, 19, '#ffe2a8', 'center');
  label(ctx, 'Press Space / click to cast again', 640, 618, 19, '#e8d8ff', 'center', 600);
}

// Fishdex log: every species, caught in color with best size, else silhouette.
export function drawDex(ctx, state) {
  ctx.fillStyle = 'rgba(20,14,44,0.72)';
  ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 90, 44, 1100, 712, 0.96);
  label(ctx, '📖 FISHDEX — what the day was worth', 640, 88, 34, '#ffc94d', 'center', 900);
  label(ctx, state.dexCount + ' / 12 species · ' + state.catches + ' caught · ' + state.totalKg.toFixed(1)
    + ' kg · ' + state.coins + ' coins earned', 640, 126, 20, '#fff3e0', 'center');
  SPECIES.forEach((s, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 128 + col * 268;
    const y = 158 + row * 172;
    const rec = state.dex[s.id];
    ctx.fillStyle = rec ? 'rgba(255,196,120,0.13)' : 'rgba(255,255,255,0.05)';
    ctx.beginPath();
    ctx.roundRect(x, y, 252, 156, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,196,120,0.35)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    drawFish(ctx, s, x + 126, y + 56, 148, false, { silhouette: !rec, wiggle: 1.2 });
    if (rec) {
      label(ctx, s.name, x + 126, y + 112, 19, '#fff3e0', 'center', 900);
      label(ctx, '★'.repeat(RARITIES[s.rarity].stars) + ' best ' + rec.bestKg.toFixed(2) + ' kg · ×' + rec.count,
        x + 126, y + 138, 15.5, RARITIES[s.rarity].color, 'center');
    } else {
      label(ctx, '???', x + 126, y + 112, 20, '#9a8fc0', 'center', 900);
      label(ctx, RARITIES[s.rarity].name + ' · ' + SPOTS[s.spots[0]].name, x + 126, y + 138, 15, '#9a8fc0', 'center', 600);
    }
  });
  label(ctx, 'Press F or Esc to return to the lake', 640, 730, 18, '#e8d8ff', 'center', 600);
}

// Day-end summary with stars.
export function drawSummary(ctx, state) {
  ctx.fillStyle = 'rgba(20,14,44,0.55)';
  ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 340, 120, 600, 520, 0.95);
  label(ctx, 'THE SUN HAS SET', 640, 176, 42, '#ffc94d', 'center', 900);
  const stars = '★'.repeat(state.stars) + '☆'.repeat(3 - state.stars);
  label(ctx, stars, 640, 232, 54, '#ffc94d', 'center', 900);
  const rows = [
    ['Coins earned', state.coins + '¢'],
    ['Fish caught', String(state.catches)],
    ['Total weight', state.totalKg.toFixed(1) + ' kg'],
    ['Best catch', state.bestName ? state.bestName + ' · ' + state.bestKg.toFixed(2) + ' kg' : '—'],
    ['Fishdex pages', state.dexCount + ' / 12'],
    ['Quests finished', state.questsDone + ' / 6'],
  ];
  rows.forEach(([k, v], i) => {
    label(ctx, k, 440, 300 + i * 44, 22, '#e8d8ff');
    label(ctx, v, 840, 300 + i * 44, 22, '#fff3e0', 'right', 900);
  });
  label(ctx, 'Press ENTER for another golden hour', 640, 592, 22, '#ffe2a8', 'center', 900);
}

// Help overlay.
export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(20,14,44,0.66)';
  ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 310, 110, 660, 580, 0.96);
  label(ctx, 'HOW TO FISH', 640, 158, 38, '#ffc94d', 'center', 900);
  const lines = [
    'Mouse — aim the cast (dotted arc previews the flight)',
    'HOLD Space / mouse — charge cast power, release to cast',
    'Land the bobber in the green band to reach your spot',
    'Fish shadows circle the bait; nibbles dip the bobber',
    'Press Space / click on the ! bite to hook the fish',
    'HOLD to reel (tension up), release to ease off (down)',
    'Green zone drains stamina; red ends snap or lose it',
    '1 / 2 / 3 — Dock Shallows, Reed Beds, Deep Water',
    'Q — change bait (lures & glow bait draw rarer fish)',
    'F — Fishdex · P — pause · M — mute · R — restart day',
    'Quests pay coins and bait. You have 3 golden minutes!',
  ];
  lines.forEach((text, i) => label(ctx, text, 640, 214 + i * 40, 20.5, '#fff3e0', 'center', 600));
  label(ctx, 'Press H or Esc to close', 640, 652, 18, '#e8d8ff', 'center', 600);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20,14,44,0.55)';
  ctx.fillRect(0, 0, 1280, 800);
  label(ctx, '⏸ PAUSED', 640, 380, 56, '#fff3e0', 'center', 900);
  label(ctx, 'Press P to keep fishing', 640, 436, 22, '#e8d8ff', 'center', 600);
}
