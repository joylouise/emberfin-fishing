// fish.js — Emberfin fish painters. Each species shape is a distinct drawn
// silhouette (slim, perch, round, catfish, trout, pike, koi, sturgeon, eel)
// with species colors, fins, eye and markings. Also the bobber and splashes.

// Draw one fish centered at (x, y). size = body length in px. flip faces left.
// opts: { silhouette: true } paints a dark shadow shape (underwater / dex).
export function drawFish(ctx, species, x, y, size, flip, opts) {
  const o = opts || {};
  const shadow = 'rgba(26,22,52,' + (o.alpha === undefined ? 0.72 : o.alpha) + ')';
  const body = o.silhouette ? shadow : species.body;
  const fin = o.silhouette ? shadow : species.fin;
  const belly = o.silhouette ? shadow : species.belly;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -1 : 1, 1);
  if (o.rotate) ctx.rotate(o.rotate);
  const L = size;
  const wiggle = o.wiggle || 0;
  const shape = species.shape;
  const depth = { slim: 0.30, perch: 0.44, round: 0.62, catfish: 0.40, trout: 0.38, pike: 0.30, koi: 0.42, sturgeon: 0.36, eel: 0.20 }[shape] || 0.4;
  const H = L * depth;

  // Tail fin (forked, wagging with the swim wiggle).
  ctx.fillStyle = fin;
  ctx.beginPath();
  const tailX = -L * 0.46;
  const wag = Math.sin(wiggle) * L * 0.05;
  ctx.moveTo(tailX + L * 0.06, 0);
  ctx.lineTo(tailX - L * 0.20, -H * 0.62 + wag);
  ctx.lineTo(tailX - L * 0.13, wag * 0.4);
  ctx.lineTo(tailX - L * 0.20, H * 0.62 + wag);
  ctx.closePath();
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  if (shape === 'perch' || shape === 'round') {
    ctx.moveTo(-L * 0.28, -H * 0.42);
    ctx.quadraticCurveTo(-L * 0.05, -H * 0.95, L * 0.22, -H * 0.40);
  } else if (shape === 'eel') {
    ctx.moveTo(-L * 0.42, -H * 0.4);
    ctx.quadraticCurveTo(0, -H * 0.85, L * 0.36, -H * 0.34);
  } else {
    ctx.moveTo(-L * 0.30, -H * 0.40);
    ctx.quadraticCurveTo(-L * 0.02, -H * 0.78, L * 0.24, -H * 0.36);
  }
  ctx.quadraticCurveTo(0, -H * 0.30, -L * 0.28, -H * 0.40);
  ctx.closePath();
  ctx.fill();

  // Body: nose at +L/2, tail joint at -L*0.46, belly curve below.
  const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = o.silhouette ? body : grad;
  ctx.beginPath();
  const nose = shape === 'pike' ? L * 0.56 : L * 0.5;
  ctx.moveTo(nose, H * 0.04);
  ctx.quadraticCurveTo(L * 0.28, -H * 0.52, -L * 0.10, -H * 0.46);
  ctx.quadraticCurveTo(-L * 0.38, -H * 0.36, tailX, -H * 0.10);
  ctx.lineTo(tailX, H * 0.10);
  ctx.quadraticCurveTo(-L * 0.36, H * 0.40, -L * 0.06, H * 0.48);
  ctx.quadraticCurveTo(L * 0.30, H * 0.50, nose, H * 0.04);
  ctx.closePath();
  ctx.fill();

  if (!o.silhouette) drawMarkings(ctx, species, L, H);

  // Pectoral fin.
  ctx.fillStyle = fin;
  ctx.globalAlpha = o.silhouette ? 1 : 0.9;
  ctx.beginPath();
  ctx.moveTo(L * 0.16, H * 0.16);
  ctx.quadraticCurveTo(L * 0.02, H * 0.52, -L * 0.10, H * 0.44);
  ctx.quadraticCurveTo(L * 0.02, H * 0.22, L * 0.16, H * 0.16);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Gill curve, mouth, eye.
  if (!o.silhouette) {
    ctx.strokeStyle = 'rgba(40,26,20,0.35)';
    ctx.lineWidth = Math.max(1.4, L * 0.016);
    ctx.beginPath();
    ctx.arc(L * 0.30, 0, H * 0.36, -1.1, 1.1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(40,26,20,0.55)';
    ctx.beginPath();
    ctx.moveTo(nose - L * 0.02, H * 0.10);
    ctx.quadraticCurveTo(L * 0.40, H * 0.18, L * 0.34, H * 0.12);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(L * 0.36, -H * 0.14, Math.max(2.6, L * 0.045), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#221a2e';
    ctx.beginPath();
    ctx.arc(L * 0.375, -H * 0.14, Math.max(1.5, L * 0.026), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(L * 0.39, -H * 0.19, Math.max(0.8, L * 0.011), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Species markings: stripes, spots, koi patches, sturgeon scutes, whiskers.
function drawMarkings(ctx, species, L, H) {
  const id = species.id;
  ctx.save();
  if (id === 'perch' || id === 'pike') {
    ctx.fillStyle = 'rgba(46,32,18,0.38)';
    for (let i = 0; i < 5; i++) {
      const x = L * (0.24 - i * 0.15);
      ctx.beginPath();
      ctx.ellipse(x, 0, L * 0.035, H * 0.44, 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'trout' || id === 'emberfin') {
    ctx.fillStyle = id === 'emberfin' ? 'rgba(255,214,120,0.85)' : 'rgba(70,50,40,0.5)';
    for (let i = 0; i < 16; i++) {
      const x = L * (0.34 - (i % 6) * 0.14) + Math.sin(i * 7.3) * L * 0.03;
      const y = Math.sin(i * 3.1) * H * 0.30;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1.4, L * 0.018), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = id === 'emberfin' ? 'rgba(255,150,50,0.55)' : 'rgba(232,120,150,0.5)';
    ctx.beginPath();
    ctx.ellipse(-L * 0.02, H * 0.05, L * 0.40, H * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'koi') {
    ctx.fillStyle = 'rgba(255,248,230,0.9)';
    [[0.22, -0.12, 0.13], [-0.08, 0.10, 0.16], [-0.30, -0.08, 0.10]].forEach(([fx, fy, fr]) => {
      ctx.beginPath();
      ctx.ellipse(L * fx, H * fy, L * fr, H * fr * 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.strokeStyle = 'rgba(255,243,214,0.9)';
    ctx.lineWidth = Math.max(1.6, L * 0.02);
    ctx.beginPath();
    ctx.moveTo(L * 0.47, H * 0.10);
    ctx.quadraticCurveTo(L * 0.56, H * 0.22, L * 0.52, H * 0.34);
    ctx.stroke();
  } else if (id === 'sturgeon' || id === 'leviathan') {
    ctx.fillStyle = id === 'leviathan' ? 'rgba(255,201,77,0.9)' : 'rgba(220,228,232,0.75)';
    for (let i = 0; i < 7; i++) {
      const x = L * (0.30 - i * 0.11);
      ctx.beginPath();
      ctx.moveTo(x, -H * 0.30);
      ctx.lineTo(x + L * 0.035, -H * 0.08);
      ctx.lineTo(x - L * 0.035, -H * 0.08);
      ctx.closePath();
      ctx.fill();
    }
  } else if (id === 'catfish') {
    ctx.strokeStyle = 'rgba(240,232,220,0.85)';
    ctx.lineWidth = Math.max(1.6, L * 0.018);
    [-1, 1].forEach((s) => {
      ctx.beginPath();
      ctx.moveTo(L * 0.46, H * 0.08 * s + H * 0.06);
      ctx.quadraticCurveTo(L * 0.62, H * 0.20 * s, L * 0.58, H * 0.42 * s);
      ctx.stroke();
    });
  } else if (id === 'moonfish') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(L * 0.05, -H * 0.08, H * 0.20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = species.body;
    ctx.beginPath();
    ctx.arc(L * 0.13, -H * 0.13, H * 0.17, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'void eel') {
    ctx.fillStyle = 'rgba(170,140,255,0.8)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(L * (0.30 - i * 0.13), Math.sin(i * 1.8) * H * 0.16, Math.max(1.6, L * 0.02), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'bluegill') {
    ctx.fillStyle = 'rgba(24,34,52,0.65)';
    ctx.beginPath();
    ctx.ellipse(L * 0.24, -H * 0.05, L * 0.055, H * 0.20, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'minnow') {
    ctx.fillStyle = 'rgba(255,240,200,0.8)';
    ctx.beginPath();
    ctx.ellipse(-L * 0.02, 0, L * 0.38, H * 0.10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Red-and-white bobber with a tiny flag; dip pulls it under.
export function drawBobber(ctx, x, y, dip, t) {
  const bob = Math.sin(t * 2.4) * 2.2;
  const yy = y + bob + dip * 14;
  ctx.strokeStyle = 'rgba(255,235,210,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y + 5, 20 + Math.sin(t * 2.4) * 4, 5.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y + 5, 34 + Math.sin(t * 2.4 + 1) * 6, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f4f0e8';
  ctx.beginPath();
  ctx.arc(x, yy, 9, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#e83a30';
  ctx.beginPath();
  ctx.arc(x, yy, 9, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a2018';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x, yy - 8);
  ctx.lineTo(x, yy - 22);
  ctx.stroke();
  ctx.fillStyle = '#ffc94d';
  ctx.beginPath();
  ctx.moveTo(x, yy - 22);
  ctx.lineTo(x + 11, yy - 18);
  ctx.lineTo(x, yy - 14);
  ctx.closePath();
  ctx.fill();
}

// Expanding ripple rings left by splashes and nibbles.
export function drawRipples(ctx, ripples) {
  ripples.forEach((r) => {
    const a = Math.max(0, 0.55 * (1 - r.age / r.life));
    ctx.strokeStyle = 'rgba(255,232,205,' + a + ')';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 8 + r.age * 62, (8 + r.age * 62) * 0.30, 0, 0, Math.PI * 2);
    ctx.stroke();
  });
}

// Splash droplets with simple gravity.
export function drawSplashes(ctx, drops) {
  ctx.fillStyle = 'rgba(255,240,220,0.9)';
  drops.forEach((d) => {
    ctx.globalAlpha = Math.max(0, 1 - d.age / d.life);
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}
