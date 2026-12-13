// main.js — Emberfin game loop, input and state machine.
// Phases: title → aim → charging → casting → waiting → bite → reeling →
// caught → aim … until the golden-hour timer ends the day (summary).
// Deterministic screenshot states: ?shot=cover|title|catch|dex&seed=N drive
// the real transitions below into those moments.

import {
  SPECIES, SPOTS, BAITS, QUESTS, makeRng, pickSpecies, rollCatch,
  makeFight, stepFight, dayStars, clamp,
} from './mechanics.js';
import { VIEW, castPoint, drawSky, drawFarShore, drawWater, drawNearShore, drawAngler, drawRod, rodGrip } from './scene.js';
import { drawFish, drawBobber, drawRipples, drawSplashes } from './fish.js';
import {
  drawTopBar, drawQuest, drawSelectors, drawHint, drawPowerMeter,
  drawTensionMeter, drawToast, drawTitle, drawCatchCard, drawDex,
  drawSummary, drawHelp, drawPaused, spotButtons, baitButton, dexButton, muteButton, label,
} from './hud.js';
import { initAudio, toggleMute, isMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;
const shot = params.get('shot');
const rng = makeRng(seed);

const DAY_LENGTH = 180; // three golden minutes per day

const state = {
  phase: 'title',
  time: 0,
  timeLeft: DAY_LENGTH,
  dayLength: DAY_LENGTH,
  coins: 0,
  catches: 0,
  totalKg: 0,
  bestKg: 0,
  bestName: null,
  bestRarity: -1,
  dex: {},
  dexCount: 0,
  spot: 0,
  bait: 0,
  baitStock: BAITS.map((b) => b.stock),
  questIndex: 0,
  quest: QUESTS[0],
  questsDone: 0,
  muted: false,
  stars: 0,
  aimAngle: -0.62,
  power: 0,
  powerDir: 1,
  bobber: null,
  castAnim: null,
  waitTimer: 0,
  nibbleTimer: 0,
  nibblesLeft: 0,
  biteTimer: 0,
  hooked: null,
  fight: null,
  lastCatch: null,
  toast: null,
  ripples: [],
  drops: [],
  shadows: [],
  holding: false,
  showDex: false,
  showHelp: false,
  paused: false,
  reelTickTimer: 0,
  leapPhase: 0,
};

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function toast(text, color) {
  state.toast = { text, color, age: 0, life: 2.6 };
  announce(text);
}

// Ambient fish shadows cruising under the surface.
function seedShadows() {
  state.shadows = [];
  for (let i = 0; i < 7; i++) {
    const species = SPECIES[Math.floor(rng() * 9)];
    state.shadows.push({
      species,
      x: 420 + rng() * 780,
      y: 500 + rng() * 230,
      vx: (rng() < 0.5 ? -1 : 1) * (14 + rng() * 26),
      size: 42 + rng() * 58,
      phase: rng() * 9,
    });
  }
}
seedShadows();

function startDay() {
  state.phase = 'aim';
  state.timeLeft = DAY_LENGTH;
  state.coins = 0;
  state.catches = 0;
  state.totalKg = 0;
  state.bestKg = 0;
  state.bestName = null;
  state.bestRarity = -1;
  state.dex = {};
  state.dexCount = 0;
  state.spot = 0;
  state.bait = 0;
  state.baitStock = BAITS.map((b) => b.stock);
  state.questIndex = 0;
  state.quest = QUESTS[0];
  state.questsDone = 0;
  state.bobber = null;
  state.hooked = null;
  state.fight = null;
  state.lastCatch = null;
  state.showDex = false;
  state.showHelp = false;
  state.paused = false;
  seedShadows();
  announce('A new golden hour. Aim with the mouse, hold Space to charge your cast.');
}

function endDay() {
  state.phase = 'summary';
  state.stars = dayStars(state.coins, state.dexCount);
  state.bobber = null;
  state.hooked = null;
  state.fight = null;
  sfx.dayEnd();
  announce('The sun has set. You earned ' + state.coins + ' coins with ' + state.catches + ' fish.');
}

// Which spot a cast fraction actually lands in (power decides, not the tab).
function spotForFraction(frac) {
  if (frac < SPOTS[1].castRange[0]) return 0;
  if (frac < SPOTS[2].castRange[0]) return 1;
  return 2;
}

function beginCharge() {
  if (state.phase !== 'aim') return;
  state.phase = 'charging';
  state.power = 0;
  state.powerDir = 1;
}

function releaseCast() {
  if (state.phase !== 'charging') return;
  const frac = clamp(state.power, 0.04, 1);
  const target = castPoint(frac);
  const grip = rodGrip(0, 0.4);
  state.castAnim = {
    t: 0,
    dur: 0.85,
    fromX: grip.x + Math.cos(state.aimAngle) * 240,
    fromY: grip.y + Math.sin(state.aimAngle) * 240,
    toX: target.x,
    toY: target.y,
    frac,
  };
  state.phase = 'casting';
  sfx.cast();
  announce('Cast away!');
}

function landBobber() {
  const anim = state.castAnim;
  state.bobber = { x: anim.toX, y: anim.toY, frac: anim.frac, dip: 0 };
  state.castAnim = null;
  state.phase = 'waiting';
  const landedSpot = spotForFraction(anim.frac);
  state.landedSpot = landedSpot;
  splash(anim.toX, anim.toY, 14);
  addRipple(anim.toX, anim.toY + 4);
  sfx.splash(false);
  // The fish that will take the bait, and how the bite sequence plays out.
  state.pendingSpecies = pickSpecies(rng, landedSpot, state.bait);
  state.nibblesLeft = 1 + Math.floor(rng() * 3);
  state.waitTimer = (2.2 + rng() * 3.4) * BAITS[state.bait].biteSpeed;
  state.nibbleTimer = state.waitTimer;
  if (landedSpot !== state.spot) {
    toast('Landed in ' + SPOTS[landedSpot].name + ' instead!', '#ffd9c0');
  } else {
    announce('Bobber down in ' + SPOTS[landedSpot].name + '. Wait for the bite…');
  }
}

function splash(x, y, count) {
  for (let i = 0; i < count; i++) {
    state.drops.push({
      x, y,
      vx: (rng() - 0.5) * 190,
      vy: -(90 + rng() * 210),
      r: 2 + rng() * 3.4,
      age: 0,
      life: 0.55 + rng() * 0.4,
    });
  }
}

function addRipple(x, y) {
  state.ripples.push({ x, y, age: 0, life: 1.5 });
}

function beginBite() {
  state.phase = 'bite';
  state.biteTimer = 1.05;
  if (state.bobber) state.bobber.dip = 1;
  splash(state.bobber.x, state.bobber.y, 10);
  addRipple(state.bobber.x, state.bobber.y + 4);
  sfx.bite();
  announce('Bite! Press Space to hook it!');
}

function hookFish() {
  const species = state.pendingSpecies || pickSpecies(rng, state.spot, state.bait);
  const roll = rollCatch(rng, species);
  state.hooked = roll;
  state.fight = makeFight(roll);
  state.phase = 'reeling';
  state.leapPhase = 0;
  if (state.bait > 0 && state.baitStock[state.bait] !== Infinity) {
    state.baitStock[state.bait] -= 1;
    if (state.baitStock[state.bait] <= 0) {
      toast('Out of ' + BAITS[state.bait].name + ' — back to Worm', '#ffd9c0');
      state.bait = 0;
    }
  }
  sfx.hook();
  splash(state.bobber.x, state.bobber.y, 20);
  announce('Hooked! Hold to reel, keep the tension in the green.');
}

function recordCatch(roll) {
  const isNew = !state.dex[roll.species.id];
  const rec = state.dex[roll.species.id] || { count: 0, bestKg: 0 };
  rec.count += 1;
  rec.bestKg = Math.max(rec.bestKg, roll.kg);
  state.dex[roll.species.id] = rec;
  state.dexCount = Object.keys(state.dex).length;
  state.catches += 1;
  state.totalKg += roll.kg;
  state.coins += roll.coins;
  if (roll.kg > state.bestKg) {
    state.bestKg = roll.kg;
    state.bestName = roll.species.name;
  }
  state.bestRarity = Math.max(state.bestRarity, roll.species.rarity);
  state.lastCatch = { ...roll, isNew };
  checkQuests();
  return isNew;
}

function checkQuests() {
  while (state.quest && state.quest.check(state)) {
    const done = state.quest;
    state.coins += done.coins;
    state.questsDone += 1;
    if (done.bait !== null && done.bait !== undefined) {
      state.baitStock[done.bait] += 3;
    }
    toast('⭐ Quest done: ' + done.text + '  +' + done.coins + '¢'
      + (done.bait ? ' +3 ' + BAITS[done.bait].name : ''), '#b8f0c0');
    sfx.quest();
    state.questIndex += 1;
    state.quest = QUESTS[state.questIndex] || null;
  }
}

function finishFight(outcome) {
  const roll = state.hooked;
  if (outcome === 'caught') {
    recordCatch(roll);
    state.phase = 'caught';
    sfx.splash(true);
    sfx.catchJingle(roll.species.rarity);
    setTimeout(() => sfx.coin(), 420);
    announce('Caught a ' + roll.species.name + ', ' + roll.kg.toFixed(2) + ' kg, worth ' + roll.coins + ' coins.');
  } else if (outcome === 'snapped') {
    toast('💥 The line snapped! Ease off in the red.', '#ff9a8a');
    sfx.snap();
    state.phase = 'aim';
  } else {
    toast('It shook free… keep some tension on.', '#ffd9c0');
    sfx.escape();
    state.phase = 'aim';
  }
  state.hooked = null;
  state.fight = null;
  state.bobber = null;
}

function update(dt) {
  state.time += dt;
  if (state.toast) {
    state.toast.age += dt;
    if (state.toast.age > state.toast.life) state.toast = null;
  }
  state.ripples = state.ripples.filter((r) => (r.age += dt) < r.life);
  state.drops = state.drops.filter((d) => {
    d.age += dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vy += 640 * dt;
    return d.age < d.life;
  });
  // Ambient shadows cruise and turn at the edges.
  state.shadows.forEach((s) => {
    s.x += s.vx * dt;
    s.phase += dt * 3;
    if (s.x < 400) s.vx = Math.abs(s.vx);
    if (s.x > 1230) s.vx = -Math.abs(s.vx);
  });
  if (state.paused || state.showDex || state.showHelp) return;

  if (state.phase !== 'title' && state.phase !== 'summary') {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      endDay();
      return;
    }
  }

  if (state.phase === 'charging') {
    state.power += state.powerDir * dt * 0.85;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  } else if (state.phase === 'casting' && state.castAnim) {
    state.castAnim.t += dt;
    if (state.castAnim.t >= state.castAnim.dur) landBobber();
  } else if (state.phase === 'waiting') {
    state.nibbleTimer -= dt;
    if (state.bobber) state.bobber.dip = Math.max(0, state.bobber.dip - dt * 2.4);
    if (state.nibbleTimer <= 0) {
      if (state.nibblesLeft > 0) {
        state.nibblesLeft -= 1;
        state.bobber.dip = 0.55;
        addRipple(state.bobber.x, state.bobber.y + 4);
        sfx.nibble();
        state.nibbleTimer = 0.9 + rng() * 1.5;
      } else {
        beginBite();
      }
    }
  } else if (state.phase === 'bite') {
    state.biteTimer -= dt;
    if (state.biteTimer <= 0) {
      toast('Too slow — it stole the bait!', '#ffd9c0');
      sfx.escape();
      state.bobber = null;
      state.phase = 'aim';
    }
  } else if (state.phase === 'reeling' && state.fight) {
    const outcome = stepFight(state.fight, state.holding, dt, rng);
    state.leapPhase += dt;
    if (state.holding) {
      state.reelTickTimer -= dt;
      if (state.reelTickTimer <= 0) {
        sfx.reelTick();
        state.reelTickTimer = 0.09;
      }
    }
    if (outcome) finishFight(outcome);
  }
}

// --- Drawing ---------------------------------------------------------------

function lineTo(ctx, tip, endX, endY, sag) {
  ctx.strokeStyle = 'rgba(255,244,224,0.85)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + endX) / 2, Math.max(tip.y, endY) + sag, endX, endY);
  ctx.stroke();
}

function draw() {
  const t = state.time;
  const dusk = state.phase === 'title' ? 0.25 : 1 - clamp(state.timeLeft / DAY_LENGTH, 0, 1);
  drawSky(ctx, t, dusk);
  drawFarShore(ctx);
  drawWater(ctx, t, dusk);

  // Underwater shadows (the hooked fish replaces one during the fight).
  state.shadows.forEach((s) => {
    drawFish(ctx, s.species, s.x, s.y + Math.sin(s.phase) * 5, s.size, s.vx < 0,
      { silhouette: true, alpha: 0.42, wiggle: s.phase * 2 });
  });

  drawNearShore(ctx, t, state.spot);
  drawRipples(ctx, state.ripples);

  // Spot landing zones while aiming/charging.
  if (state.phase === 'aim' || state.phase === 'charging') {
    const range = SPOTS[state.spot].castRange;
    const a = castPoint(range[0]);
    const b = castPoint(range[1]);
    ctx.strokeStyle = 'rgba(127,208,138,0.75)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2 + 6, (b.x - a.x) / 2, 30, 0.1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    label(ctx, SPOTS[state.spot].name, (a.x + b.x) / 2, (a.y + b.y) / 2 - 40, 19, '#b8f0c0', 'center', 900);
  }

  // Angler + rod; lean and bend follow the fight.
  const fighting = state.phase === 'reeling' && state.fight;
  const lean = fighting ? clamp(state.fight.tension / 130, 0, 0.85) : 0;
  const windup = state.phase === 'charging' ? state.power * 0.8 : 0;
  const grip = drawAngler(ctx, t, lean, windup);
  const bend = fighting ? clamp(state.fight.tension / 115, 0, 0.95)
    : state.phase === 'bite' ? 0.45 : 0.08;
  const aim = state.phase === 'aim' || state.phase === 'charging' || state.phase === 'title'
    ? state.aimAngle : -0.5;
  const tip = drawRod(ctx, grip, aim, bend);

  // Trajectory preview while aiming.
  if (state.phase === 'aim' || state.phase === 'charging') {
    const frac = state.phase === 'charging' ? state.power : 0.45;
    const target = castPoint(clamp(frac, 0.04, 1));
    ctx.fillStyle = 'rgba(255,243,224,0.8)';
    for (let i = 1; i <= 14; i++) {
      const k = i / 15;
      const x = tip.x + (target.x - tip.x) * k;
      const y = tip.y + (target.y - tip.y) * k - Math.sin(k * Math.PI) * 150;
      ctx.globalAlpha = 0.25 + k * 0.6;
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Flying bobber during the cast.
  if (state.phase === 'casting' && state.castAnim) {
    const a = state.castAnim;
    const k = clamp(a.t / a.dur, 0, 1);
    const x = a.fromX + (a.toX - a.fromX) * k;
    const y = a.fromY + (a.toY - a.fromY) * k - Math.sin(k * Math.PI) * 170;
    lineTo(ctx, tip, x, y, 26);
    drawBobber(ctx, x, y, 0, t);
  }

  // Waiting / bite: line to the bobber, curious shadow circling it.
  if ((state.phase === 'waiting' || state.phase === 'bite') && state.bobber) {
    const b = state.bobber;
    const circ = t * 1.5;
    drawFish(ctx, state.pendingSpecies || SPECIES[1],
      b.x + Math.cos(circ) * 74, b.y + 44 + Math.sin(circ * 1.7) * 12,
      104, Math.cos(circ) > 0, { silhouette: true, wiggle: t * 7 });
    lineTo(ctx, tip, b.x, b.y - 16, 34);
    drawBobber(ctx, b.x, b.y, b.dip, t);
    if (state.phase === 'bite') {
      const pulse = 1 + Math.sin(t * 16) * 0.16;
      label(ctx, '!', b.x, b.y - 74, 54 * pulse, '#ffc94d', 'center', 900);
      label(ctx, 'HOOK IT! [Space]', b.x, b.y - 116, 22, '#ffffff', 'center', 900);
    }
  }

  // The fight: hooked fish thrashing toward the dock, leaping as it tires.
  if (fighting && state.hooked) {
    const f = state.fight;
    const start = state.bobber || castPoint(0.7);
    const fx = 420 + (start.x - 420) * f.distance;
    const fy = 520 + (start.y - 520) * f.distance;
    const leap = Math.max(0, Math.sin(state.leapPhase * 2.3)) * (f.stamina < 62 ? 1 : 0.35);
    const fishY = fy - leap * 96;
    drawFish(ctx, state.hooked.species, fx, fy + 26, 132, true,
      { silhouette: true, alpha: 0.5, wiggle: t * 11 });
    if (leap > 0.25) {
      drawFish(ctx, state.hooked.species, fx, fishY, 168, true,
        { wiggle: t * 13, rotate: -0.5 + leap * 0.55 });
      if (Math.sin(state.leapPhase * 2.3) > 0.92 && !state.leapSplashed) {
        splash(fx, fy + 8, 16);
        addRipple(fx, fy + 10);
        sfx.splash(false);
        state.leapSplashed = true;
      }
    } else {
      state.leapSplashed = false;
    }
    lineTo(ctx, tip, fx + 52, fishY - 6, 8);
  }

  drawSplashes(ctx, state.drops);

  if (state.phase !== 'title') {
    drawTopBar(ctx, state);
    drawQuest(ctx, state);
    drawSelectors(ctx, state);
  }
  drawToast(ctx, state.toast);

  if (state.phase === 'title') drawTitle(ctx, t);
  else if (state.phase === 'aim') drawHint(ctx, 'Mouse aims · HOLD Space to charge the cast · 1/2/3 spot · Q bait');
  else if (state.phase === 'charging') drawPowerMeter(ctx, state.power, state.spot);
  else if (state.phase === 'waiting') drawHint(ctx, 'Something is circling your ' + BAITS[state.bait].name + '… wait for the !');
  else if (state.phase === 'reeling' && state.fight) drawTensionMeter(ctx, state.fight, state.hooked.species.name);
  else if (state.phase === 'caught') drawCatchCard(ctx, state, t);
  else if (state.phase === 'summary') drawSummary(ctx, state);

  if (state.showDex) drawDex(ctx, state);
  if (state.showHelp) drawHelp(ctx);
  if (state.paused) drawPaused(ctx);
}

// --- Input -----------------------------------------------------------------

function pressAction() {
  initAudio();
  if (state.showDex || state.showHelp) return;
  if (state.phase === 'title' || state.phase === 'summary') { startDay(); return; }
  if (state.phase === 'aim') beginCharge();
  else if (state.phase === 'bite') hookFish();
  else if (state.phase === 'caught') state.phase = 'aim';
}

function releaseAction() {
  if (state.phase === 'charging') releaseCast();
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter') {
    e.preventDefault();
    state.holding = true;
    pressAction();
  } else if (k === '1' || k === '2' || k === '3') {
    setSpot(Number(k) - 1);
  } else if (k === 'q') cycleBait();
  else if (k === 'f') { state.showDex = !state.showDex; sfx.ui(); }
  else if (k === 'h') { state.showHelp = !state.showHelp; sfx.ui(); }
  else if (k === 'escape') { state.showDex = false; state.showHelp = false; }
  else if (k === 'p') { if (state.phase !== 'title') state.paused = !state.paused; }
  else if (k === 'm') { initAudio(); state.muted = toggleMute(); }
  else if (k === 'r') { initAudio(); startDay(); }
});

window.addEventListener('keyup', (e) => {
  if (e.key === ' ' || e.key === 'Enter') {
    state.holding = false;
    releaseAction();
  }
});

function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) / rect.width * VIEW.w,
    y: (e.clientY - rect.top) / rect.height * VIEW.h,
  };
}

canvas.addEventListener('pointermove', (e) => {
  const p = canvasPos(e);
  const grip = rodGrip(0, 0);
  state.aimAngle = clamp(Math.atan2(p.y - grip.y, Math.max(60, p.x - grip.x)), -1.15, -0.12);
});

canvas.addEventListener('pointerdown', (e) => {
  initAudio();
  const p = canvasPos(e);
  const hit = (b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  if (state.phase !== 'title') {
    for (let i = 0; i < 3; i++) if (hit(spotButtons()[i])) { setSpot(i); return; }
    if (hit(baitButton())) { cycleBait(); return; }
    if (hit(dexButton())) { state.showDex = !state.showDex; sfx.ui(); return; }
    if (hit(muteButton())) { state.muted = toggleMute(); return; }
  }
  state.holding = true;
  pressAction();
});

window.addEventListener('pointerup', () => {
  state.holding = false;
  releaseAction();
});

function setSpot(i) {
  if (state.phase === 'title' || state.phase === 'summary') return;
  state.spot = i;
  sfx.ui();
  toast('📍 ' + SPOTS[i].name + ' — ' + SPOTS[i].blurb, '#e8d8ff');
}

function cycleBait() {
  if (state.phase === 'title' || state.phase === 'summary') return;
  for (let step = 1; step <= 3; step++) {
    const next = (state.bait + step) % 3;
    if (state.baitStock[next] > 0) {
      state.bait = next;
      break;
    }
  }
  sfx.ui();
  toast('Bait: ' + BAITS[state.bait].name + ' — ' + BAITS[state.bait].blurb, '#e8d8ff');
}

// --- Deterministic screenshot states (real transitions, staged moments) ----

function grantCatch(speciesId, sizeT) {
  const species = SPECIES.find((s) => s.id === speciesId);
  const kg = species.kg[0] + sizeT * (species.kg[1] - species.kg[0]);
  const cm = species.cm[0] + sizeT * (species.cm[1] - species.cm[0]);
  const coins = Math.round(kg * [6, 12, 26, 55, 130][species.rarity]);
  recordCatch({ species, kg, cm, coins, sizeT });
}

function setupShot(name) {
  if (name === 'title') {
    state.phase = 'title';
    state.time = 4.2;
    return;
  }
  startDay();
  state.time = 6.4;
  if (name === 'cover') {
    // Mid-fight with an Emberfin: day well underway, quest active, fish leaping.
    grantCatch('perch', 0.7);
    grantCatch('trout', 0.62);
    grantCatch('bluegill', 0.5);
    grantCatch('pike', 0.55);
    state.timeLeft = 96;
    state.spot = 2;
    state.bait = 2;
    state.bobber = castPoint(0.82);
    state.landedSpot = 2;
    state.pendingSpecies = SPECIES.find((s) => s.id === 'emberfin');
    hookFish();
    state.fight.tension = 63;
    state.fight.stamina = 44;
    state.fight.distance = 0.52;
    state.leapPhase = 0.62;
    state.holding = true;
    state.toast = null;
  } else if (name === 'catch') {
    grantCatch('perch', 0.6);
    grantCatch('minnow', 0.5);
    grantCatch('trout', 0.7);
    state.timeLeft = 121;
    state.spot = 1;
    grantCatch('koi', 0.82);
    state.phase = 'caught';
    state.toast = null;
  } else if (name === 'dex') {
    grantCatch('minnow', 0.6);
    grantCatch('perch', 0.74);
    grantCatch('bluegill', 0.55);
    grantCatch('catfish', 0.66);
    grantCatch('trout', 0.58);
    grantCatch('pike', 0.7);
    grantCatch('koi', 0.5);
    grantCatch('moonfish', 0.64);
    state.timeLeft = 58;
    state.showDex = true;
    state.toast = null;
  }
}

if (shot) setupShot(shot);

// Test/smoke hook: lets headless checks read the live state.
window.__emberfin = state;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  else {
    state.time += dt * 0.12; // gentle motion for screenshots, state stays staged
    state.ripples = state.ripples.filter((r) => (r.age += dt) < r.life);
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce('Emberfin — Golden Hour Fishing. Press Enter to start.');
