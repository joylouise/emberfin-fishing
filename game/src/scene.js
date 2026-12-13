// scene.js — Emberfin golden-hour lake painting. Every pixel is drawn in
// code: gradient sky, low sun, layered mountains, pine silhouettes, animated
// water with a sun-reflection column, wooden dock, reeds, lily pads, birds
// and fireflies. Layout constants are shared with the game logic.

export const VIEW = { w: 1280, h: 800, horizon: 428, dockTop: 486 };
export const ANGLER = { x: 218, feetY: VIEW.dockTop, handX: 252, handY: 408 };

// Where a cast fraction (0..1 across the water) lands on screen.
export function castPoint(frac) {
  return { x: 330 + frac * 880, y: VIEW.horizon + 34 + frac * 215 };
}

// Small deterministic hash for stable scatter (stars, sparkles, pines).
function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawSky(ctx, t, dusk) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.horizon + 40);
  g.addColorStop(0, dusk > 0.5 ? '#2c2a55' : '#3d3a6e');
  g.addColorStop(0.38, '#7a4a7e');
  g.addColorStop(0.66, '#c65f6e');
  g.addColorStop(0.86, '#f08a4b');
  g.addColorStop(1, '#ffc46b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.horizon + 40);

  // Early stars fading in up top.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 70; i++) {
    const x = hash(i) * VIEW.w;
    const y = hash(i + 500) * 190;
    ctx.globalAlpha = (0.25 + 0.55 * hash(i + 900)) * (0.4 + dusk * 0.6);
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // The low sun and its halo, sitting just above the far shore.
  const sunX = 905;
  const sunY = VIEW.horizon - 104 + dusk * 30;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 240);
  halo.addColorStop(0, 'rgba(255,214,140,0.85)');
  halo.addColorStop(0.35, 'rgba(255,160,90,0.35)');
  halo.addColorStop(1, 'rgba(255,140,80,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
  ctx.fillStyle = '#ffe9b8';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff7dd';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 36, 0, Math.PI * 2);
  ctx.fill();

  drawClouds(ctx, t);
  drawBirds(ctx, t);
}

function drawClouds(ctx, t) {
  ctx.fillStyle = 'rgba(255,170,140,0.5)';
  const clouds = [
    [180, 96, 150], [520, 64, 190], [1010, 120, 170], [760, 170, 120], [330, 190, 110],
  ];
  clouds.forEach(([cx, cy, w], i) => {
    const x = ((cx + t * (4 + i)) % (VIEW.w + 320)) - 160;
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.ellipse(x + (k - 2) * w * 0.22, cy + Math.sin(k * 2.1 + i) * 7, w * 0.30, 15 + hash(i * 9 + k) * 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.fillStyle = 'rgba(90,50,100,0.35)';
  clouds.forEach(([cx, cy, w], i) => {
    const x = ((cx + t * (4 + i)) % (VIEW.w + 320)) - 160;
    ctx.beginPath();
    ctx.ellipse(x, cy + 14, w * 0.52, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawBirds(ctx, t) {
  ctx.strokeStyle = 'rgba(40,26,54,0.85)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const speed = 26 + hash(i + 40) * 18;
    const x = ((hash(i + 41) * 1500 + t * speed) % 1500) - 110;
    const y = 92 + hash(i + 42) * 130 + Math.sin(t * 1.3 + i * 2) * 8;
    const flap = Math.sin(t * 7 + i * 1.7) * 6;
    const s = 7 + hash(i + 43) * 5;
    ctx.beginPath();
    ctx.moveTo(x - s, y - flap);
    ctx.quadraticCurveTo(x - s * 0.4, y + 2, x, y);
    ctx.quadraticCurveTo(x + s * 0.4, y + 2, x + s, y - flap);
    ctx.stroke();
  }
}

function mountainLayer(ctx, baseY, amp, color, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.horizon + 6);
  for (let x = 0; x <= VIEW.w; x += 32) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seed)) * amp
      - Math.sin(x * 0.013 + seed * 2) * amp * 0.35;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW.w, VIEW.horizon + 6);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, baseY, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2, baseY - h * 0.18, 4, h * 0.18);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.34 - i * 0.08);
    const y = baseY - h * (0.12 + i * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x + w / 2, y);
    ctx.lineTo(x, y - h * 0.42);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawFarShore(ctx) {
  mountainLayer(ctx, VIEW.horizon - 78, 88, 'rgba(94,58,104,0.75)', 1.7);
  mountainLayer(ctx, VIEW.horizon - 30, 46, 'rgba(62,40,78,0.9)', 4.2);
  // Far treeline silhouette.
  ctx.fillStyle = '#33254a';
  ctx.fillRect(0, VIEW.horizon - 16, VIEW.w, 22);
  for (let i = 0; i < 90; i++) {
    const x = hash(i + 200) * VIEW.w;
    pine(ctx, x, VIEW.horizon - 8, 26 + hash(i + 300) * 40, '#33254a');
  }
}

export function drawWater(ctx, t, dusk) {
  const g = ctx.createLinearGradient(0, VIEW.horizon, 0, VIEW.h);
  g.addColorStop(0, '#e8835a');
  g.addColorStop(0.14, '#a85a6e');
  g.addColorStop(0.42, '#5e4470');
  g.addColorStop(1, '#2c2a52');
  ctx.fillStyle = g;
  ctx.fillRect(0, VIEW.horizon, VIEW.w, VIEW.h - VIEW.horizon);

  // Sun reflection column: shimmering dashes under the sun.
  for (let i = 0; i < 46; i++) {
    const y = VIEW.horizon + 8 + i * 8.2;
    const spread = 26 + i * 2.6;
    const wob = Math.sin(t * 2.2 + i * 1.7) * (6 + i * 0.35);
    const w = spread * (0.45 + hash(i + Math.floor(t * 3)) * 0.8);
    ctx.fillStyle = 'rgba(255,' + (190 - i * 2) + ',110,' + (0.55 - i * 0.009) + ')';
    ctx.fillRect(905 + wob - w / 2, y, w, 3.2);
  }

  // Drifting ripple strokes across the whole lake.
  ctx.lineWidth = 2;
  for (let i = 0; i < 90; i++) {
    const y = VIEW.horizon + 14 + hash(i + 700) * (VIEW.h - VIEW.horizon - 30);
    const speed = 6 + (y - VIEW.horizon) * 0.05;
    const x = ((hash(i + 701) * 1400 + t * speed) % 1400) - 60;
    const len = 14 + hash(i + 702) * 42 * (0.5 + (y - VIEW.horizon) / 380);
    ctx.strokeStyle = 'rgba(255,205,170,' + (0.10 + hash(i + 703) * 0.16) + ')';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }
  // Sparkles.
  ctx.fillStyle = '#ffe2b0';
  for (let i = 0; i < 40; i++) {
    const x = hash(i + 800) * VIEW.w;
    const y = VIEW.horizon + 16 + hash(i + 801) * 330;
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 2.6 + i * 2.3));
    ctx.fillRect(x, y, 3, 2);
  }
  ctx.globalAlpha = 1;
  if (dusk > 0) {
    ctx.fillStyle = 'rgba(24,20,58,' + dusk * 0.28 + ')';
    ctx.fillRect(0, VIEW.horizon, VIEW.w, VIEW.h - VIEW.horizon);
  }
}

export function drawNearShore(ctx, t, spot) {
  // Left bank with pines behind the dock.
  ctx.fillStyle = '#241a3e';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.h);
  ctx.lineTo(0, 400);
  ctx.quadraticCurveTo(150, 442, 300, 512);
  ctx.quadraticCurveTo(360, 560, 330, VIEW.h);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 14; i++) {
    pine(ctx, 12 + hash(i + 60) * 190, 470 + hash(i + 61) * 90, 90 + hash(i + 62) * 130, '#1d1533');
  }
  drawDock(ctx);
  drawReeds(ctx, t, spot === 1);
  drawLilyPads(ctx, t);
  drawFireflies(ctx, t);
}

function drawDock(ctx) {
  const top = VIEW.dockTop;
  // Posts going into the water.
  ctx.fillStyle = '#3a2a20';
  [86, 196, 306].forEach((x) => ctx.fillRect(x, top + 6, 14, 150));
  // Planks with warm rim light on top.
  for (let i = 0; i < 9; i++) {
    const x = 34 + i * 38;
    ctx.fillStyle = i % 2 ? '#6e4a30' : '#7d5536';
    ctx.fillRect(x, top, 36, 15);
    ctx.fillStyle = 'rgba(255,190,120,0.55)';
    ctx.fillRect(x, top, 36, 3);
    ctx.fillStyle = 'rgba(30,18,10,0.5)';
    ctx.fillRect(x + 16, top + 7, 3, 3);
  }
  ctx.fillStyle = '#4c3421';
  ctx.fillRect(30, top + 15, 348, 9);
  // A lantern on the dock end and a tackle bucket.
  const lx = 352;
  ctx.strokeStyle = '#2c1e14';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(lx, top);
  ctx.lineTo(lx, top - 64);
  ctx.quadraticCurveTo(lx, top - 76, lx + 16, top - 74);
  ctx.stroke();
  const glow = ctx.createRadialGradient(lx + 18, top - 58, 2, lx + 18, top - 58, 58);
  glow.addColorStop(0, 'rgba(255,205,110,0.9)');
  glow.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 42, top - 118, 120, 120);
  ctx.fillStyle = '#ffdf9e';
  ctx.fillRect(lx + 12, top - 66, 12, 16);
  ctx.strokeStyle = '#2c1e14';
  ctx.lineWidth = 2;
  ctx.strokeRect(lx + 11, top - 67, 14, 18);
  ctx.fillStyle = '#8a4a3a';
  ctx.beginPath();
  ctx.moveTo(128, top);
  ctx.lineTo(136, top - 30);
  ctx.lineTo(168, top - 30);
  ctx.lineTo(176, top);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a85a48';
  ctx.fillRect(134, top - 34, 36, 6);
}

function drawReeds(ctx, t, highlighted) {
  const beds = [[560, 612], [640, 648], [716, 600], [470, 668]];
  beds.forEach(([bx, by], bed) => {
    for (let i = 0; i < 9; i++) {
      const x = bx + (hash(bed * 20 + i) - 0.5) * 74;
      const h = 64 + hash(bed * 20 + i + 50) * 66;
      const sway = Math.sin(t * 1.4 + i * 1.3 + bed) * 5;
      ctx.strokeStyle = highlighted ? '#4d7a4a' : '#33503e';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(x, by);
      ctx.quadraticCurveTo(x + sway * 0.4, by - h * 0.6, x + sway, by - h);
      ctx.stroke();
      if (hash(bed * 20 + i + 90) > 0.55) {
        ctx.fillStyle = '#6e4a2e';
        ctx.beginPath();
        ctx.ellipse(x + sway, by - h - 7, 4.5, 13, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

function drawLilyPads(ctx, t) {
  const pads = [[452, 700, 30], [520, 736, 22], [1096, 716, 34], [1170, 672, 24], [820, 748, 26]];
  pads.forEach(([x, y, r], i) => {
    const bob = Math.sin(t * 1.1 + i * 2.2) * 2.4;
    ctx.fillStyle = '#2e5e46';
    ctx.beginPath();
    ctx.ellipse(x, y + bob, r, r * 0.34, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(x, y + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,190,130,0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y + bob - 2, r * 0.8, r * 0.22, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    if (i % 2 === 0) {
      ctx.fillStyle = '#f2a8c0';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * 6, y + bob - 5 + Math.sin(a) * 3, 6, 4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffe28a';
      ctx.beginPath();
      ctx.arc(x, y + bob - 5, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function drawFireflies(ctx, t) {
  for (let i = 0; i < 26; i++) {
    const x = 60 + hash(i + 1000) * 1160 + Math.sin(t * 0.7 + i * 2.7) * 26;
    const y = 470 + hash(i + 1001) * 260 + Math.cos(t * 0.9 + i * 1.9) * 16;
    const a = 0.25 + 0.65 * Math.abs(Math.sin(t * 1.8 + i * 2.4));
    ctx.fillStyle = 'rgba(255,230,140,' + a + ')';
    ctx.beginPath();
    ctx.arc(x, y, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,220,120,' + a * 0.22 + ')';
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The angler: warm silhouette with hat, jacket and boots, leaning with effort.
// lean 0..1 pulls back during the fight; armAngle aims the rod hand.
export function drawAngler(ctx, t, lean, casting) {
  const { x, feetY } = ANGLER;
  const bob = Math.sin(t * 1.6) * 1.6;
  const hipX = x - lean * 16;
  const hipY = feetY - 74 + bob;
  const shoulderX = hipX + 8 - lean * 22;
  const shoulderY = hipY - 58;
  ctx.lineCap = 'round';
  // Legs and boots.
  ctx.strokeStyle = '#2e2440';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(x - 14, feetY - 6);
  ctx.moveTo(hipX + 6, hipY);
  ctx.lineTo(x + 26, feetY - 6);
  ctx.stroke();
  ctx.fillStyle = '#1d1533';
  ctx.fillRect(x - 26, feetY - 8, 26, 8);
  ctx.fillRect(x + 16, feetY - 8, 28, 8);
  // Jacket torso.
  ctx.strokeStyle = '#b8542e';
  ctx.lineWidth = 30;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY + 6);
  ctx.lineTo(shoulderX, shoulderY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,190,120,0.7)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(hipX + 12, hipY);
  ctx.lineTo(shoulderX + 12, shoulderY + 4);
  ctx.stroke();
  // Head, hair, wide-brim hat.
  const headX = shoulderX + 6;
  const headY = shoulderY - 26;
  ctx.fillStyle = '#e8a878';
  ctx.beginPath();
  ctx.arc(headX, headY, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a2e1e';
  ctx.beginPath();
  ctx.arc(headX - 3, headY - 4, 14, Math.PI * 0.9, Math.PI * 1.95);
  ctx.fill();
  ctx.fillStyle = '#d9a84d';
  ctx.beginPath();
  ctx.ellipse(headX + 2, headY - 11, 27, 6.5, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX, headY - 15, 15, 10, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b8542e';
  ctx.fillRect(headX - 15, headY - 15, 30, 5);
  // Arms reaching to the rod grip.
  const hand = rodGrip(lean, casting);
  ctx.strokeStyle = '#a84a28';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 4, shoulderY + 8);
  ctx.quadraticCurveTo(shoulderX + 30, shoulderY + 34, hand.x, hand.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a3c20';
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY + 14);
  ctx.quadraticCurveTo(shoulderX + 22, shoulderY + 46, hand.x - 14, hand.y + 12);
  ctx.stroke();
  ctx.fillStyle = '#e8a878';
  ctx.beginPath();
  ctx.arc(hand.x, hand.y, 6.5, 0, Math.PI * 2);
  ctx.fill();
  return hand;
}

// Where the hands hold the rod, given fight lean / cast wind-up.
export function rodGrip(lean, casting) {
  return {
    x: ANGLER.handX - lean * 26 - (casting || 0) * 30,
    y: ANGLER.handY + lean * 10 - (casting || 0) * 34,
  };
}

// The rod itself: a tapered curve from grip to tip, bending under load.
// Returns the tip point so the line can be drawn from it.
export function drawRod(ctx, grip, aimAngle, bend) {
  const len = 252;
  const tipX = grip.x + Math.cos(aimAngle) * len;
  const tipY = grip.y + Math.sin(aimAngle) * len + bend * 66;
  const midX = grip.x + Math.cos(aimAngle) * len * 0.55;
  const midY = grip.y + Math.sin(aimAngle) * len * 0.55 + bend * 22;
  ctx.strokeStyle = '#3a2a1e';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - Math.cos(aimAngle) * 34, grip.y - Math.sin(aimAngle) * 34 + 8);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,200,140,0.65)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(grip.x, grip.y - 2);
  ctx.quadraticCurveTo(midX, midY - 2, tipX, tipY - 1);
  ctx.stroke();
  // Reel spool under the grip.
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath();
  ctx.arc(grip.x - 6, grip.y + 13, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a6068';
  ctx.beginPath();
  ctx.arc(grip.x - 6, grip.y + 13, 4, 0, Math.PI * 2);
  ctx.fill();
  return { x: tipX, y: tipY };
}
