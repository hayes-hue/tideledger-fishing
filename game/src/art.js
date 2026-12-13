// Tideledger art: the whole scene is painted in code — sky by time of
// day, three shores, the angler on the dock, and every fish species
// drawn from its recipe in data.js. No images, no network.

export const W = 1280, H = 720, WATER_Y = 438;

function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function pine(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - s * 0.05, y - s * 0.25, s * 0.1, s * 0.25);
  for (let i = 0; i < 3; i++) {
    const w = s * (0.62 - i * 0.16), ty = y - s * (0.2 + i * 0.3);
    ctx.beginPath(); ctx.moveTo(x - w / 2, ty); ctx.lineTo(x + w / 2, ty); ctx.lineTo(x, ty - s * 0.42); ctx.closePath(); ctx.fill();
  }
}

function cloud(ctx, x, y, s, alpha) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = '#ffffff';
  for (const [dx, dy, r] of [[0, 0, 34], [38, 6, 26], [-40, 8, 24], [12, -14, 24]]) {
    ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, r * s, r * 0.55 * s, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
}

export function drawScene(ctx, S, t) {
  const ph = S.phase;
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, ph.sky[0]); sky.addColorStop(0.62, ph.sky[1]); sky.addColorStop(1, ph.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, WATER_Y + 2);

  if (ph.id === 'night' || ph.id === 'dusk') {
    ctx.fillStyle = '#ffffff';
    const n = ph.id === 'night' ? 130 : 40;
    for (let i = 0; i < n; i++) {
      const x = hash(i) * W, y = hash(i + 500) * 300;
      ctx.globalAlpha = 0.25 + 0.65 * Math.abs(Math.sin(t * 0.7 + i));
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // sun or moon travelling the arc
  if (ph.sun >= 0) {
    const sx = 180 + ph.sun * 920, sy = 330 - Math.sin(ph.sun * Math.PI) * 235;
    const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 130);
    glow.addColorStop(0, 'rgba(255,236,180,0.85)'); glow.addColorStop(1, 'rgba(255,236,180,0)');
    ctx.fillStyle = glow; ctx.fillRect(sx - 140, sy - 140, 280, 280);
    ctx.fillStyle = ph.id === 'dawn' || ph.id === 'dusk' ? '#ffb36b' : '#fff3c4';
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, 7); ctx.fill();
    S.sunX = sx;
  } else {
    const mx = 980, my = 105;
    const glow = ctx.createRadialGradient(mx, my, 8, mx, my, 110);
    glow.addColorStop(0, 'rgba(210,228,255,0.5)'); glow.addColorStop(1, 'rgba(210,228,255,0)');
    ctx.fillStyle = glow; ctx.fillRect(mx - 120, my - 120, 240, 240);
    ctx.fillStyle = '#eef4fb'; ctx.beginPath(); ctx.arc(mx, my, 30, 0, 7); ctx.fill();
    ctx.fillStyle = ph.sky[0]; ctx.beginPath(); ctx.arc(mx + 14, my - 7, 26, 0, 7); ctx.fill();
    S.sunX = mx;
  }
  const cloudA = ph.id === 'night' ? 0.1 : 0.75;
  cloud(ctx, ((t * 6) % 1500) - 120, 84, 1, cloudA);
  cloud(ctx, ((t * 4 + 700) % 1500) - 120, 140, 0.7, cloudA * 0.8);
  cloud(ctx, ((t * 8 + 300) % 1500) - 120, 52, 0.55, cloudA * 0.7);

  // far hills + pine shore
  ctx.fillStyle = ph.hill;
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, WATER_Y - 92 - Math.sin(x * 0.004 + 2) * 46 - hash(x) * 22);
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 0.55; ctx.fillStyle = ph.pine;
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, WATER_Y - 46 - Math.sin(x * 0.006) * 26 - hash(x + 9) * 14);
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  for (let i = 0; i < 46; i++) {
    const x = 330 + hash(i + 77) * 950, s = 34 + hash(i + 31) * 52;
    pine(ctx, x, WATER_Y - 6 - hash(i + 3) * 26, s, ph.pine);
  }

  // spot dressing on the far shore
  if (S.spot.id === 'millpond') drawMill(ctx, ph, t);
  if (S.spot.id === 'channel') drawBoat(ctx, ph, t);

  // water
  const wat = ctx.createLinearGradient(0, WATER_Y, 0, H);
  wat.addColorStop(0, ph.water[0]); wat.addColorStop(1, ph.water[1]);
  ctx.fillStyle = wat; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // light column under sun/moon
  ctx.save(); ctx.globalAlpha = ph.id === 'night' ? 0.16 : 0.28; ctx.fillStyle = '#ffeec2';
  for (let i = 0; i < 42; i++) {
    const y = WATER_Y + 8 + i * 6.4, spread = 26 + i * 3.4;
    const x = S.sunX + Math.sin(t * 1.6 + i * 1.7) * spread * 0.35;
    ctx.fillRect(x - spread / 2, y, spread * (0.5 + hash(i + ((t * 2) | 0)) * 0.5), 2.4);
  }
  ctx.restore();
  // sparkle ripples
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 34; i++) {
    const x = (hash(i + 900) * W + t * (6 + hash(i) * 10)) % W;
    const y = WATER_Y + 14 + hash(i + 40) * (H - WATER_Y - 40);
    const len = 14 + hash(i + 8) * 30;
    ctx.globalAlpha = 0.14 + 0.3 * Math.abs(Math.sin(t + i * 2.1));
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(0, WATER_Y, W, 2);

  // fish shadows cruising under the surface
  for (const sh of S.shadows) {
    ctx.save(); ctx.globalAlpha = 0.3; ctx.translate(sh.x, sh.y); ctx.scale(sh.dir, 1);
    ctx.fillStyle = '#0e2c3e';
    ctx.beginPath(); ctx.ellipse(0, 0, sh.len / 2, sh.len * 0.16, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-sh.len / 2, 0); ctx.lineTo(-sh.len / 2 - sh.len * 0.24, -sh.len * 0.15);
    ctx.lineTo(-sh.len / 2 - sh.len * 0.24, sh.len * 0.15); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  if (S.spot.id === 'reeds') drawReeds(ctx, ph, t);
  if (S.spot.id === 'channel') drawBuoy(ctx, t);
  drawDock(ctx, ph, t, S);
}

function drawMill(ctx, ph, t) {
  const x = 1052, y = WATER_Y - 4;
  ctx.fillStyle = ph.pine;
  ctx.fillRect(x, y - 108, 92, 108);
  ctx.beginPath(); ctx.moveTo(x - 12, y - 108); ctx.lineTo(x + 46, y - 152); ctx.lineTo(x + 104, y - 108); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(x + 34, y - 82, 22, 26);
  ctx.strokeStyle = ph.pine; ctx.lineWidth = 7;
  const cx = x + 98, cy = y - 34, a = t * 0.25;
  ctx.beginPath(); ctx.arc(cx, cy, 34, 0, 7); ctx.stroke();
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a + i * 1.047) * 34, cy + Math.sin(a + i * 1.047) * 34); ctx.stroke();
  }
}

function drawBoat(ctx, ph, t) {
  const x = 1010 + Math.sin(t * 0.3) * 6, y = WATER_Y - 8 + Math.sin(t * 0.9) * 2;
  ctx.fillStyle = ph.pine;
  ctx.beginPath(); ctx.moveTo(x - 52, y); ctx.lineTo(x + 58, y); ctx.lineTo(x + 40, y + 17); ctx.lineTo(x - 36, y + 17); ctx.closePath(); ctx.fill();
  ctx.fillRect(x - 3, y - 74, 5, 74);
  ctx.fillStyle = 'rgba(255,250,238,0.92)';
  ctx.beginPath(); ctx.moveTo(x + 3, y - 72); ctx.lineTo(x + 3, y - 6); ctx.lineTo(x + 44, y - 6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 5, y - 64); ctx.lineTo(x - 5, y - 6); ctx.lineTo(x - 36, y - 6); ctx.closePath(); ctx.fill();
}

function drawReeds(ctx, ph, t) {
  for (const baseX of [398, 1150, 1216]) {
    for (let i = 0; i < 9; i++) {
      const x = baseX + hash(baseX + i) * 74, hgt = 74 + hash(i + baseX) * 76;
      const sway = Math.sin(t * 1.1 + i * 1.3 + baseX) * 5;
      ctx.strokeStyle = ph.pine; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(x, WATER_Y + 26);
      ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y + 26 - hgt * 0.6, x + sway, WATER_Y + 26 - hgt); ctx.stroke();
      if (i % 3 === 0) { ctx.fillStyle = '#6b4a2e'; rr(ctx, x + sway - 3.4, WATER_Y + 26 - hgt - 4, 7, 24, 3.4); ctx.fill(); }
    }
  }
  for (const [x, y, r] of [[520, WATER_Y + 66, 30], [598, WATER_Y + 92, 22], [1096, WATER_Y + 84, 26]]) {
    ctx.fillStyle = 'rgba(62,120,74,0.9)';
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.34, 0, 0.4, 6.6); ctx.fill();
  }
  ctx.fillStyle = '#f6b8c8';
  ctx.beginPath(); ctx.ellipse(528, WATER_Y + 58, 7, 5, 0, 0, 7); ctx.fill();
}

function drawBuoy(ctx, t) {
  const x = 880, y = WATER_Y + 54 + Math.sin(t * 1.4) * 4;
  ctx.fillStyle = '#d8543e';
  ctx.beginPath(); ctx.moveTo(x - 15, y + 12); ctx.lineTo(x + 15, y + 12); ctx.lineTo(x + 8, y - 16); ctx.lineTo(x - 8, y - 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff4e0'; ctx.fillRect(x - 11.5, y - 4, 23, 7);
  ctx.fillStyle = Math.sin(t * 2.4) > 0 ? '#ffe28a' : '#8a6c3a';
  ctx.beginPath(); ctx.arc(x, y - 22, 4.6, 0, 7); ctx.fill();
}

function drawDock(ctx, ph, t, S) {
  const deckY = WATER_Y + 66;
  // posts
  ctx.fillStyle = '#4c3826';
  for (const x of [36, 150, 264, 336]) ctx.fillRect(x, deckY, 15, H - deckY);
  // planks
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? '#7a5a3c' : '#86664a';
    ctx.fillRect(0, deckY + i * 3, 372, 3);
  }
  ctx.fillStyle = '#8a6a48'; ctx.fillRect(0, deckY - 4, 372, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let x = 44; x < 372; x += 46) ctx.fillRect(x, deckY - 4, 3, 8);
  // bucket + creel beside the angler
  ctx.fillStyle = '#5d7d94'; ctx.beginPath();
  ctx.moveTo(96, deckY - 30); ctx.lineTo(134, deckY - 30); ctx.lineTo(129, deckY - 2); ctx.lineTo(101, deckY - 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9fc6dc'; ctx.fillRect(96, deckY - 33, 38, 5);
  ctx.fillStyle = '#a87e4e'; rr(ctx, 148, deckY - 34, 52, 32, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(70,48,24,0.55)'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(148, deckY - 34 + i * 8); ctx.lineTo(200, deckY - 34 + i * 8); ctx.stroke(); }
  if (S.creel.length) { // a tail sticking out of the creel
    ctx.fillStyle = S.creel[S.creel.length - 1].sp.body[0];
    const wag = Math.sin(t * 6) * 4;
    ctx.beginPath(); ctx.moveTo(172, deckY - 32); ctx.lineTo(160 + wag, deckY - 52); ctx.lineTo(186 + wag, deckY - 50); ctx.closePath(); ctx.fill();
  }
  // lantern post, lit from dusk
  ctx.fillStyle = '#4c3826'; ctx.fillRect(332, deckY - 128, 8, 128); ctx.fillRect(332, deckY - 128, 34, 7);
  const lit = ph.id === 'dusk' || ph.id === 'night' || ph.id === 'dawn';
  if (lit) {
    const g = ctx.createRadialGradient(360, deckY - 104, 4, 360, deckY - 104, 84);
    g.addColorStop(0, 'rgba(255,205,110,0.75)'); g.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = g; ctx.fillRect(268, deckY - 196, 184, 184);
  }
  ctx.fillStyle = '#33302c'; rr(ctx, 349, deckY - 122, 22, 30, 4); ctx.fill();
  ctx.fillStyle = lit ? '#ffd98a' : '#8a94a0'; rr(ctx, 353, deckY - 118, 14, 20, 3); ctx.fill();
}

// The angler + rod. pose: {rodAngle, bend, lean} — returns the rod tip.
export function drawAngler(ctx, pose, t) {
  const x = 262, feetY = WATER_Y + 62;
  const lean = pose.lean || 0;
  ctx.save(); ctx.translate(x, feetY); ctx.rotate(lean);
  // legs + boots
  ctx.strokeStyle = '#3c4a5a'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -62); ctx.lineTo(-12, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -62); ctx.lineTo(18, -4); ctx.stroke();
  ctx.fillStyle = '#2c2620';
  ctx.fillRect(-24, -8, 22, 8); ctx.fillRect(10, -8, 24, 8);
  // coat
  const coat = ctx.createLinearGradient(0, -150, 0, -50);
  coat.addColorStop(0, '#c65f3e'); coat.addColorStop(1, '#9c452c');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-17, -58); ctx.quadraticCurveTo(-22, -118, -12, -140);
  ctx.lineTo(14, -142); ctx.quadraticCurveTo(24, -110, 18, -58);
  ctx.quadraticCurveTo(0, -50, -17, -58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c94c'; ctx.fillRect(-16, -92, 34, 7); // belt
  // head + hat
  ctx.fillStyle = '#e8b48c'; ctx.beginPath(); ctx.arc(3, -158, 15, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8c95e';
  ctx.beginPath(); ctx.ellipse(3, -168, 27, 7, -0.06, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(3, -170, 15, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#b8552e'; ctx.fillRect(-12, -174, 30, 6);
  // arms to the rod grip
  const gripX = 34, gripY = -104;
  ctx.strokeStyle = '#b8552e'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(8, -132); ctx.quadraticCurveTo(30, -122, gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -128); ctx.quadraticCurveTo(16, -108, gripX - 12, gripY + 9); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(gripX, gripY, 6.5, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(gripX - 12, gripY + 9, 6, 0, 7); ctx.fill();
  // rod: a quadratic curve whose bend follows line tension
  const ang = pose.rodAngle, len = 252;
  const tipX = gripX + Math.cos(ang) * len, tipY = gripY + Math.sin(ang) * len;
  const bend = pose.bend || 0;
  const midX = gripX + Math.cos(ang) * len * 0.55, midY = gripY + Math.sin(ang) * len * 0.55 + bend * 46;
  const endX = tipX, endY = tipY + bend * 88;
  ctx.strokeStyle = '#5a4230'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gripX - Math.cos(ang) * 26, gripY - Math.sin(ang) * 26 + 6);
  ctx.quadraticCurveTo(midX, midY, endX, endY); ctx.stroke();
  ctx.strokeStyle = 'rgba(240,230,210,0.85)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(gripX, gripY); ctx.quadraticCurveTo(midX, midY, endX, endY); ctx.stroke();
  // reel
  ctx.fillStyle = '#3a3f46'; ctx.beginPath(); ctx.arc(gripX + 4, gripY + 14, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#c8ccd2'; ctx.beginPath(); ctx.arc(gripX + 4, gripY + 14, 4, 0, 7); ctx.fill();
  ctx.restore();
  // rod tip in scene coordinates (lean is tiny; good enough for the line)
  return { x: x + endX, y: feetY + endY };
}

// One fish, drawn from its species recipe. len = body length in px.
export function drawFish(ctx, sp, x, y, len, flip = 1, t = 0, alpha = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(flip, 1); ctx.globalAlpha = alpha;
  const wig = Math.sin(t * 7) * len * 0.03;
  if (sp.shape === 'junk') { drawJunk(ctx, sp, len, t); ctx.restore(); return; }
  const depth = { slim: 0.30, deep: 0.46, round: 0.44, long: 0.24, eel: 0.17 }[sp.shape] * len;
  // tail
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.6, -depth * 0.5 + wig, -len * 0.63, -depth * 0.58 + wig);
  ctx.quadraticCurveTo(-len * 0.54, wig * 0.5, -len * 0.63, depth * 0.58 + wig);
  ctx.quadraticCurveTo(-len * 0.6, depth * 0.5 + wig, -len * 0.42, 0);
  ctx.closePath(); ctx.fill();
  // dorsal + pectoral fins
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -depth * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -depth * 0.78, len * 0.2, -depth * 0.4);
  ctx.quadraticCurveTo(0, -depth * 0.3, -len * 0.18, -depth * 0.42); ctx.fill();
  // body
  const g = ctx.createLinearGradient(0, -depth / 2, 0, depth / 2);
  g.addColorStop(0, sp.body[1]); g.addColorStop(0.45, sp.body[0]); g.addColorStop(1, sp.belly);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.1, -depth * 0.58, len * 0.3, -depth * 0.34);
  ctx.quadraticCurveTo(len * 0.52, -depth * 0.1, len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.52, depth * 0.14, len * 0.3, depth * 0.36);
  ctx.quadraticCurveTo(-len * 0.1, depth * 0.58, -len * 0.46, 0);
  ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();
  // pattern
  if (sp.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(60,32,18,0.5)';
    for (let i = 0; i < 5; i++) ctx.fillRect(-len * 0.3 + i * len * 0.15, -depth / 2, len * 0.055, depth);
  } else if (sp.pattern === 'spots') {
    ctx.fillStyle = 'rgba(40,44,40,0.3)';
    for (let i = 0; i < 18; i++) {
      const px = -len * 0.38 + hash(i * 3 + len) * len * 0.78;
      const py = -depth * 0.34 + hash(i * 7 + len) * depth * 0.5;
      ctx.beginPath(); ctx.arc(px, py, len * 0.013 + hash(i) * len * 0.013, 0, 7); ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(90,72,30,0.4)'; ctx.lineWidth = 1.6;
    for (let rI = 0; rI < 4; rI++) for (let cI = 0; cI < 7; cI++) {
      ctx.beginPath();
      ctx.arc(-len * 0.34 + cI * len * 0.12 + (rI % 2) * len * 0.06, -depth * 0.3 + rI * depth * 0.2, len * 0.055, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
  } else if (sp.pattern === 'patch') {
    ctx.fillStyle = 'rgba(240,120,40,0.75)';
    for (const [px, py, r] of [[-0.2, -0.12, 0.13], [0.12, 0.1, 0.1], [0.3, -0.16, 0.08]]) {
      ctx.beginPath(); ctx.ellipse(px * len, py * len, r * len, r * len * 0.62, 0.4, 0, 7); ctx.fill();
    }
  } else if (sp.pattern === 'glow') {
    ctx.fillStyle = '#aef2d8';
    for (let i = 0; i < 7; i++) {
      const px = -len * 0.38 + i * len * 0.13;
      ctx.globalAlpha = alpha * (0.55 + 0.45 * Math.sin(t * 3 + i * 1.4));
      ctx.beginPath(); ctx.arc(px, depth * 0.08, len * 0.028, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = alpha;
  }
  // sheen
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath(); ctx.ellipse(len * 0.05, -depth * 0.26, len * 0.34, depth * 0.14, -0.08, 0, 7); ctx.fill();
  ctx.restore();
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = Math.max(1.4, len * 0.012);
  ctx.beginPath(); ctx.arc(len * 0.3, 0, depth * 0.34, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = sp.silhouette ? '#2c465e' : '#fff'; ctx.beginPath(); ctx.arc(len * 0.4, -depth * 0.14, len * 0.04, 0, 7); ctx.fill();
  ctx.fillStyle = '#18242e'; ctx.beginPath(); ctx.arc(len * 0.415, -depth * 0.14, len * 0.023, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.arc(len * 0.5, depth * 0.08, len * 0.035, 0.4, 2.4); ctx.stroke();
  if (sp.whiskers) {
    ctx.strokeStyle = 'rgba(230,238,244,0.85)'; ctx.lineWidth = Math.max(1.2, len * 0.01);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(len * 0.5, depth * 0.1);
      ctx.quadraticCurveTo(len * 0.66, depth * 0.1 + s * depth * 0.3, len * 0.72, depth * 0.05 + s * depth * 0.52); ctx.stroke();
    }
  }
  // pectoral fin over the body
  ctx.fillStyle = sp.fin; ctx.globalAlpha = alpha * 0.9;
  ctx.beginPath();
  ctx.moveTo(len * 0.22, depth * 0.16);
  ctx.quadraticCurveTo(len * 0.08, depth * 0.52 + wig * 0.4, len * 0.02, depth * 0.3);
  ctx.quadraticCurveTo(len * 0.1, depth * 0.12, len * 0.22, depth * 0.16); ctx.fill();
  ctx.restore();
}

function drawJunk(ctx, sp, len, t) {
  ctx.rotate(Math.sin(t * 2) * 0.08);
  if (sp.id === 'boot') {
    ctx.fillStyle = sp.body[0];
    ctx.beginPath();
    ctx.moveTo(-len * 0.16, -len * 0.42); ctx.lineTo(len * 0.1, -len * 0.42);
    ctx.lineTo(len * 0.1, len * 0.08); ctx.quadraticCurveTo(len * 0.46, len * 0.14, len * 0.46, len * 0.3);
    ctx.lineTo(-len * 0.16, len * 0.3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = sp.body[1]; ctx.fillRect(-len * 0.18, len * 0.28, len * 0.66, len * 0.1);
    ctx.fillRect(-len * 0.16, -len * 0.46, len * 0.28, len * 0.08);
  } else if (sp.id === 'can') {
    ctx.fillStyle = sp.body[0]; rr(ctx, -len * 0.2, -len * 0.32, len * 0.4, len * 0.64, len * 0.05); ctx.fill();
    ctx.fillStyle = '#c65f3e'; ctx.fillRect(-len * 0.2, -len * 0.12, len * 0.4, len * 0.24);
    ctx.fillStyle = sp.body[1];
    ctx.beginPath(); ctx.ellipse(0, -len * 0.32, len * 0.2, len * 0.06, 0, 0, 7); ctx.fill();
  } else { // driftwood
    ctx.fillStyle = sp.body[0];
    ctx.beginPath();
    ctx.moveTo(-len * 0.5, len * 0.06); ctx.quadraticCurveTo(0, -len * 0.2, len * 0.5, -len * 0.04);
    ctx.quadraticCurveTo(len * 0.2, len * 0.16, -len * 0.5, len * 0.18); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = sp.body[1]; ctx.lineWidth = len * 0.03;
    ctx.beginPath(); ctx.moveTo(-len * 0.1, -len * 0.06); ctx.lineTo(len * 0.06, -len * 0.3); ctx.stroke();
  }
}

export function drawBobber(ctx, x, y, dip = 0) {
  ctx.save(); ctx.translate(x, y + dip);
  ctx.fillStyle = '#e8e2d4'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#d8402e'; ctx.beginPath(); ctx.arc(0, -1, 8, Math.PI, 0); ctx.fill();
  ctx.fillRect(-1.6, -17, 3.2, 10);
  ctx.fillStyle = '#ffd76e'; ctx.beginPath(); ctx.arc(0, -18, 3.4, 0, 7); ctx.fill();
  ctx.restore();
}

export function ripple(ctx, x, y, r, alpha) {
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.3, 0, 0, 7); ctx.stroke();
  ctx.restore();
}
