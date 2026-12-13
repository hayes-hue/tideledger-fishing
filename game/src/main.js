// Tideledger — one quiet day of fishing, kept in a ledger.
// Cast with a power meter, read the bobber, hook on the bite, then reel
// against a fish that surges: hold to gain line, let go or the line
// snaps. Spots and the turning day change what bites; the creel sells
// at the shop for better rods, lines, lures and bait. The logbook
// remembers every species, your best of each, and what the day was worth.

import { PHASES, phaseAt, SPOTS, SPECIES, RARITY_COLOR, BAITS, GEAR, CREEL_CAP, LINE_CAP, ROD_CAST } from './data.js';
import { W, H, WATER_Y, drawScene, drawAngler, drawFish, drawBobber, ripple, rr } from './art.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
let seed = (parseInt(params.get('seed') || '7', 10) || 7) >>> 0;
function rng() { // mulberry32, seeded so ?seed= replays a day
  seed = (seed + 0x6D2B79F5) >>> 0;
  let z = seed;
  z = Math.imul(z ^ (z >>> 15), z | 1);
  z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
  return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
}
const rand = (a, b) => a + rng() * (b - a);
const pick = (arr) => arr[(rng() * arr.length) | 0];

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const S = {
  state: 'idle', panel: null, t: 0,
  day: 1, clock: 5 * 60 + 40, phase: PHASES[0], spot: SPOTS[0], sunX: 300,
  coins: 30, bait: 'worm', baitStock: { corn: 3, grub: 1, fly: 0 },
  gear: { rod: 1, line: 1, lure: 1, creel: 1 },
  creel: [], ledger: [], // ledger: today's catches {name, kg, value, kept}
  discovered: {}, best: {}, totalCaught: 0, totalKg: 0, totalEarned: 0,
  todayCaught: 0, todayKg: 0, todayEarned: 0,
  power: 0, powerDir: 1, bobber: null, castX: 0, waitT: 0, biteAt: 0, nibbles: [],
  fish: null, holding: false, message: '', messageT: 0,
  shadows: [], particles: [], floaters: [], ripples: [],
  buttons: [], shake: 0, dayBest: null,
};
for (let i = 0; i < 6; i++) {
  S.shadows.push({ x: rand(420, 1220), y: WATER_Y + rand(46, 190), len: rand(46, 110), dir: rng() < 0.5 ? -1 : 1, sp: rand(14, 34) });
}

const creelCap = () => CREEL_CAP[S.gear.creel - 1];
const lineCap = () => LINE_CAP[S.gear.line - 1];
const creelValue = () => S.creel.reduce((a, c) => a + c.value, 0);
const fmtClock = () => {
  const h = Math.floor(S.clock / 60), m = Math.floor(S.clock % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};
function say(msg, dur = 3.2) { S.message = msg; S.messageT = dur; }
function floater(x, y, text, color = '#ffe9a8') { S.floaters.push({ x, y, text, color, t: 0 }); }
function splash(x, y, n = 16, power = 1) {
  for (let i = 0; i < n; i++) {
    S.particles.push({ x, y, vx: rand(-70, 70) * power, vy: rand(-190, -60) * power, t: 0, life: rand(0.4, 0.8) });
  }
  S.ripples.push({ x, y: y + 4, r: 8, t: 0 });
  S.ripples.push({ x, y: y + 4, r: 2, t: -0.22 });
}

// ---------- choosing what bites ----------
function zoneOf(x) { return x < 650 ? 'shallows' : x < 920 ? 'drop-off' : 'deep water'; }
function chooseFish() {
  const bait = BAITS.find(b => b.id === S.bait);
  const lureRare = 1 + (S.gear.lure - 1) * 0.35;
  const zone = zoneOf(S.castX);
  let total = 0; const table = [];
  for (const sp of SPECIES) {
    let w = S.spot.weights[sp.id] || 0;
    if (!w) continue;
    const active = sp.phases.includes(S.phase.id);
    w *= sp.rarity === 'junk' ? 0.75 : active ? 1 : 0.1;
    if (bait.likes && bait.likes.includes(sp.id)) w *= 3.2;
    if (sp.rarity === 'rare' || sp.rarity === 'legendary') w *= bait.rare * lureRare;
    if (zone === 'deep water' && (sp.rarity === 'rare' || sp.rarity === 'legendary' || sp.fight > 2)) w *= 1.7;
    if (zone === 'shallows' && sp.rarity === 'junk') w *= 1.6;
    if (zone === 'shallows' && sp.fight > 2.4) w *= 0.35;
    table.push([sp, w]); total += w;
  }
  let roll = rng() * total;
  for (const [sp, w] of table) { roll -= w; if (roll <= 0) return sp; }
  return table[0][0];
}
function rollCatch(sp) {
  const kg = sp.kg[0] + (sp.kg[1] - sp.kg[0]) * Math.pow(rng(), 1.55);
  const cm = Math.round(14 + Math.cbrt(kg) * 26 + rng() * 4);
  const value = Math.max(1, Math.round(kg * sp.price));
  return { sp, kg: Math.round(kg * 100) / 100, cm, value };
}

// ---------- the loop ----------
function startCharge() {
  if (S.state !== 'idle' || S.panel) return;
  if (S.bait !== 'worm' && (S.baitStock[S.bait] || 0) <= 0) {
    say(`No ${BAITS.find(b => b.id === S.bait).name} left — buy more in the shop (B).`);
    sfx.deny(); return;
  }
  S.state = 'charging'; S.power = 0; S.powerDir = 1;
}
function releaseCast() {
  if (S.state !== 'charging') return;
  if (S.bait !== 'worm') S.baitStock[S.bait]--;
  S.castX = 440 + S.power * ROD_CAST[S.gear.rod - 1] * 700;
  S.bobber = { x: 470, y: WATER_Y - 196, t: 0, fromX: 470, fromY: WATER_Y - 196 };
  S.state = 'casting'; sfx.cast();
  S.clock += 18;
}
function landBobber() {
  S.bobber.y = WATER_Y + 6;
  splash(S.castX, WATER_Y + 4, 14, 0.8); sfx.splash();
  const bait = BAITS.find(b => b.id === S.bait);
  const lureSpeed = 1 + (S.gear.lure - 1) * 0.16;
  S.biteAt = rand(2.4, 6.8) / (bait.bite * lureSpeed);
  S.waitT = 0;
  S.nibbles = [S.biteAt * rand(0.35, 0.55), S.biteAt * rand(0.68, 0.85)];
  S.state = 'waiting';
  say(`Cast into the ${zoneOf(S.castX)}… watch the bobber.`, 2.4);
}
function biteNow() {
  S.state = 'bite'; S.biteT = 0;
  S.pendingFish = chooseFish();
  S.biteWindow = S.pendingFish.rarity === 'legendary' || S.pendingFish.rarity === 'rare' ? 0.8 : 1.0;
  splash(S.castX, WATER_Y + 2, 10, 0.7); sfx.bite();
}
function hookFish() {
  const sp = S.pendingFish;
  const caught = rollCatch(sp);
  S.fish = {
    ...caught, dist: Math.max(190, S.castX - 372), tension: 22,
    stamina: 0.55 + sp.fight * 0.34 + caught.kg * 0.05, maxStamina: 0,
    mode: 'calm', modeT: rand(1.4, 2.6), snapT: 0, x: S.castX, thrash: 0,
  };
  S.fish.maxStamina = S.fish.stamina;
  S.state = 'reeling'; S.shake = 5;
  splash(S.castX, WATER_Y + 2, 26, 1.25); sfx.hook(); sfx.splash(true);
  say(sp.rarity === 'junk' ? 'Something heavy and un-fishlike…' : 'Hooked! Hold to reel — ease off when it surges!', 3);
}
function loseFish(why) {
  S.state = 'idle'; S.bobber = null;
  if (why === 'snap') { sfx.snap(); say('The line snapped! A stronger line (shop, B) holds more tension.', 3.6); }
  if (why === 'spool') { sfx.escape(); say('It ran the spool empty and was gone…', 3.2); }
  if (why === 'miss') { sfx.escape(); say('Too slow — it took the bait and left.', 2.8); }
  if (why === 'early') { sfx.plip(); say('You struck at a nibble. Wait for the bobber to plunge!', 2.8); }
  S.fish = null;
  checkDayEnd();
}
function landFish() {
  const f = S.fish;
  S.state = 'caught'; S.bobber = null;
  S.clock += 6;
  S.totalCaught++; S.todayCaught++;
  S.totalKg += f.kg; S.todayKg += f.kg;
  const isNew = !S.discovered[f.sp.id];
  const isRecord = !S.best[f.sp.id] || f.kg > S.best[f.sp.id];
  if (isNew) S.discovered[f.sp.id] = 0;
  S.discovered[f.sp.id]++;
  if (isRecord) S.best[f.sp.id] = f.kg;
  if (!S.dayBest || f.kg > S.dayBest.kg) S.dayBest = { name: f.sp.name, kg: f.kg };
  f.isNew = isNew; f.isRecord = isRecord && !isNew;
  splash(430, WATER_Y + 6, 34, 1.4);
  sfx.catchFish(f.sp.rarity === 'rare' || f.sp.rarity === 'legendary');
  for (let i = 0; i < 22; i++) {
    S.particles.push({ x: 640 + rand(-190, 190), y: 300 + rand(-90, 60), vx: rand(-24, 24), vy: rand(-46, -8), t: 0, life: rand(0.7, 1.4), spark: true });
  }
}
function keepFish() {
  const f = S.fish; if (!f) return;
  if (S.creel.length >= creelCap()) { sfx.deny(); say('Creel is full — sell at the shop (B) or release this one.'); return; }
  S.creel.push(f);
  S.ledger.push({ name: f.sp.name, kg: f.kg, value: f.value, kept: true });
  floater(430, WATER_Y - 60, `+1 in the creel (${S.creel.length}/${creelCap()})`);
  S.fish = null; S.state = 'idle'; checkDayEnd();
}
function releaseFish() {
  const f = S.fish; if (!f) return;
  const goodwill = f.sp.rarity === 'junk' ? 0 : Math.max(1, Math.ceil(f.value * 0.18));
  if (goodwill) { S.coins += goodwill; S.todayEarned += goodwill; S.totalEarned += goodwill; floater(640, 250, `released · +${goodwill} coins goodwill`, '#a8e6b8'); sfx.coin(); }
  S.ledger.push({ name: f.sp.name, kg: f.kg, value: f.value, kept: false });
  splash(470, WATER_Y + 8, 18, 1); sfx.splash();
  S.fish = null; S.state = 'idle'; checkDayEnd();
}
function checkDayEnd() {
  if (S.clock >= 21 * 60 && S.state === 'idle') {
    S.state = 'dayend'; S.panel = null; sfx.dayEnd();
  }
}
function nextDay() {
  S.day++; S.clock = 5 * 60 + 40;
  S.todayCaught = 0; S.todayKg = 0; S.todayEarned = 0; S.ledger = []; S.dayBest = null;
  S.state = 'idle';
  say(`Day ${S.day} — dawn on the water. The ledger turns a page.`, 3.4);
}
function sellCreel() {
  if (!S.creel.length) { sfx.deny(); return; }
  const sum = creelValue();
  S.coins += sum; S.todayEarned += sum; S.totalEarned += sum;
  floater(640, 190, `sold the creel · +${sum} coins`, '#ffe9a8');
  S.creel = []; sfx.coin();
}

function update(dt) {
  S.t += dt;
  S.phase = phaseAt(S.clock / 60);
  if (S.messageT > 0) S.messageT -= dt;
  S.shake = Math.max(0, S.shake - dt * 14);
  for (const sh of S.shadows) {
    sh.x += sh.dir * sh.sp * dt;
    if (sh.x > 1260) sh.dir = -1;
    if (sh.x < 390) sh.dir = 1;
  }
  // a shadow investigates the bobber while waiting
  if ((S.state === 'waiting' || S.state === 'bite') && S.bobber) {
    const sh = S.shadows[0];
    sh.x += (S.castX - 40 - sh.x) * Math.min(1, dt * 0.55);
    sh.y += (WATER_Y + 52 - sh.y) * Math.min(1, dt * 0.8);
    sh.dir = sh.x < S.castX ? 1 : -1;
  }
  S.particles = S.particles.filter(p => (p.t += dt) < p.life);
  for (const p of S.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.spark ? 30 : 520) * dt; }
  S.floaters = S.floaters.filter(f => (f.t += dt) < 2.2);
  S.ripples = S.ripples.filter(r => (r.t += dt) < 1.6);
  if (SHOT) return; // staged scenes hold their pose; only the art breathes

  if (S.state === 'charging') {
    const speed = 0.92 - (S.gear.rod - 1) * 0.05;
    S.power += S.powerDir * speed * dt;
    if (S.power > 1) { S.power = 1; S.powerDir = -1; }
    if (S.power < 0) { S.power = 0; S.powerDir = 1; }
  } else if (S.state === 'casting' && S.bobber) {
    S.bobber.t += dt / 0.78;
    const k = Math.min(1, S.bobber.t);
    S.bobber.x = S.bobber.fromX + (S.castX - S.bobber.fromX) * k;
    S.bobber.y = S.bobber.fromY + (WATER_Y + 6 - S.bobber.fromY) * k - Math.sin(k * Math.PI) * 150;
    if (k >= 1) landBobber();
  } else if (S.state === 'waiting') {
    S.waitT += dt;
    while (S.nibbles.length && S.waitT >= S.nibbles[0]) {
      S.nibbles.shift(); S.nibbleT = 0.32; sfx.nibble();
      S.ripples.push({ x: S.castX, y: WATER_Y + 10, r: 6, t: 0 });
    }
    if (S.nibbleT > 0) S.nibbleT -= dt;
    if (S.waitT >= S.biteAt) biteNow();
  } else if (S.state === 'bite') {
    S.biteT += dt;
    if (S.biteT > S.biteWindow) loseFish('miss');
  } else if (S.state === 'reeling' && S.fish) {
    updateReel(dt);
  }
}

function updateReel(dt) {
  const f = S.fish, cap = lineCap();
  f.modeT -= dt;
  if (f.mode === 'calm' && f.modeT <= 0) { f.mode = 'warn'; f.modeT = 0.5; }
  else if (f.mode === 'warn' && f.modeT <= 0) {
    f.mode = 'surge'; f.modeT = rand(0.75, 1.25) * (0.7 + f.sp.fight * 0.16);
    sfx.surge(); splash(f.x, WATER_Y + 2, 12, 1);
  } else if (f.mode === 'surge' && f.modeT <= 0) {
    f.mode = 'calm'; f.modeT = rand(1.5, 2.9) - Math.min(0.7, f.sp.fight * 0.14);
  }
  const tired = f.stamina <= 0.05;
  const pull = (f.mode === 'surge' ? 62 : 15) * (0.55 + f.sp.fight * 0.3) * (tired ? 0.4 : 1);
  if (S.holding) {
    const reelRate = (88 + S.gear.rod * 9) * (tired ? 1.45 : 1) * (f.mode === 'surge' ? 0.35 : 1);
    f.dist -= reelRate * dt;
    f.tension += (24 + f.sp.fight * 6.5 + (f.mode === 'surge' ? 58 : 0)) * dt;
    f.stamina -= dt * (f.tension > cap * 0.45 && f.tension < cap * 0.92 ? 0.24 : 0.13);
    if (rng() < dt * 9) sfx.reelTick();
  } else {
    f.dist += pull * dt;
    f.tension -= 64 * dt;
    if (f.mode === 'calm') f.stamina = Math.min(f.maxStamina, f.stamina + dt * 0.035);
  }
  f.tension = Math.max(4, Math.min(cap + 26, f.tension));
  if (f.tension >= cap) { f.snapT += dt; S.shake = Math.max(S.shake, 3); }
  else f.snapT = Math.max(0, f.snapT - dt * 2);
  f.x = 372 + f.dist;
  f.thrash = f.mode === 'surge' ? 1 : f.mode === 'warn' ? 0.55 : 0.22;
  if (rng() < dt * (f.mode === 'surge' ? 7 : 1.6)) splash(f.x, WATER_Y + 2, 7, 0.9);
  if (f.snapT > 0.55) return loseFish('snap');
  if (f.dist > 800) return loseFish('spool');
  if (f.dist <= 52) return landFish();
}

// ---------- drawing ----------
function text(str, x, y, size = 17, color = '#f4ecd8', align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(10,24,36,0.55)';
  ctx.fillText(str, x + 1.5, y + 1.5);
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function panel(x, y, w, h, alpha = 0.86) {
  ctx.fillStyle = `rgba(13,30,44,${alpha})`; rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,225,170,0.35)'; ctx.lineWidth = 1.6; rr(ctx, x, y, w, h, 14); ctx.stroke();
}
function button(x, y, w, h, label, fn, opts = {}) {
  const hot = S.mouse && S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + h;
  ctx.fillStyle = opts.active ? 'rgba(240,168,60,0.92)' : hot && !opts.disabled ? 'rgba(52,92,120,0.95)' : 'rgba(24,48,68,0.9)';
  rr(ctx, x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = opts.active ? '#ffe1aa' : 'rgba(255,225,170,0.4)'; ctx.lineWidth = 1.4;
  rr(ctx, x, y, w, h, 9); ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 15.5, opts.disabled ? '#8aa0b0' : opts.active ? '#2c1e08' : '#f4ecd8', 'center', 700);
  if (!opts.disabled) S.buttons.push({ x, y, w, h, fn });
}

function drawHUD() {
  // day + clock + the counted catch, top-left
  panel(14, 12, 296, 76);
  text(`Day ${S.day} · ${fmtClock()}`, 28, 34, 21, '#ffe9a8', 'left', 800);
  text(S.phase.name, 196, 34, 16, '#a8d4ea', 'left', 700);
  text(`🐟 Caught: ${S.totalCaught} total · ${S.todayCaught} today (${S.todayKg.toFixed(1)} kg)`, 28, 64, 15.5, '#e8f2e2');
  // spot tabs, top-center
  SPOTS.forEach((sp, i) => {
    button(392 + i * 168, 14, 158, 40, `${i + 1} · ${sp.name}`, () => {
      if (S.state === 'idle' && !S.panel) { S.spot = sp; say(`${sp.name} — ${sp.blurb}`, 3); sfx.plip(); }
    }, { active: S.spot === sp, size: 14.5 });
  });
  text(`${S.spot.depth} — ${S.spot.blurb}`, 644, 70, 13.5, 'rgba(244,236,216,0.92)', 'center', 600);
  // coins / creel / panel buttons, top-right
  panel(1006, 12, 260, 76);
  text(`🪙 ${S.coins}`, 1020, 34, 20, '#ffd76e', 'left', 800);
  text(`🧺 ${S.creel.length}/${creelCap()} · ${creelValue()}c`, 1120, 34, 16.5, '#e8f2e2', 'left', 700);
  button(1020, 50, 74, 30, '📖 Log', () => togglePanel('log'), { active: S.panel === 'log', size: 14 });
  button(1102, 50, 80, 30, '🏪 Shop', () => togglePanel('shop'), { active: S.panel === 'shop', size: 14 });
  button(1190, 50, 60, 30, isMuted() ? '🔇' : '🔊', () => setMuted(!isMuted()), { size: 15 });
  // bait chips, bottom-left
  panel(14, H - 62, 392, 50);
  BAITS.forEach((b, i) => {
    const stock = b.id === 'worm' ? '∞' : (S.baitStock[b.id] || 0);
    button(24 + i * 96, H - 54, 88, 34, `${b.name.split(' ').pop()} ×${stock}`, () => {
      if (S.state === 'idle') { S.bait = b.id; say(`${b.name}: ${b.blurb}.`, 2.2); }
    }, { active: S.bait === b.id, size: 13.5 });
  });
  // day's worth, bottom-right
  panel(952, H - 62, 314, 50);
  text(`Ledger today: ${S.todayEarned}c earned · creel ${creelValue()}c`, 1109, H - 37, 14.5, '#ffe9a8', 'center', 700);
  // context prompt, bottom-center
  const prompt = promptText();
  if (prompt) {
    const w = Math.max(360, prompt.length * 9.4);
    panel(640 - w / 2, H - 64, w, 52, 0.82);
    text(prompt, 640, H - 38, 17.5, '#fff6e0', 'center', 700);
  }
  if (S.messageT > 0 && S.message) {
    const w = Math.max(340, S.message.length * 8.6);
    panel(640 - w / 2, 96, w, 40, 0.8);
    text(S.message, 640, 117, 16, '#ffe9a8', 'center', 700);
  }
}
function promptText() {
  if (S.panel) return 'Esc / click outside to close · back to the water';
  switch (S.state) {
    case 'idle': return 'Hold SPACE or mouse to charge the cast · 1–3 spots · L log · B shop';
    case 'charging': return 'Release to cast — farther water, bigger fish';
    case 'casting': return '…';
    case 'waiting': return 'Wait for the bobber to plunge… nibbles are liars';
    case 'bite': return '❗ BITE — press SPACE / click NOW!';
    case 'reeling': return S.fish && S.fish.mode === 'surge' ? '⚠ IT SURGES — LET GO or the line snaps!' : 'Hold to reel · ease off on the surge · watch the tension';
    case 'caught': return 'Keep it in the creel, or release for goodwill';
    case 'dayend': return 'The light is gone. The ledger closes for today.';
    default: return '';
  }
}
function togglePanel(name) {
  if (S.state !== 'idle' && S.panel !== name) { say('Finish this cast first — panels open on the dock.'); return; }
  S.panel = S.panel === name ? null : name;
  sfx.plip();
}

function drawPowerMeter() {
  const x = 640 - 210, y = H - 128, w = 420;
  panel(x - 16, y - 34, w + 32, 76, 0.85);
  text('CAST POWER', 640, y - 18, 13.5, '#a8d4ea', 'center', 800);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7cc47c'); grad.addColorStop(0.62, '#f2c94c'); grad.addColorStop(1, '#e05a3e');
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; rr(ctx, x, y, w, 20, 10); ctx.fill();
  ctx.fillStyle = grad; rr(ctx, x, y, Math.max(20, w * S.power), 20, 10); ctx.fill();
  // landing marker on the water
  const tx = 440 + S.power * ROD_CAST[S.gear.rod - 1] * 700;
  ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.4; ctx.setLineDash([5, 6]);
  ctx.beginPath(); ctx.moveTo(500, WATER_Y - 210); ctx.quadraticCurveTo((500 + tx) / 2, WATER_Y - 330, tx, WATER_Y + 6); ctx.stroke();
  ctx.setLineDash([]);
  ripple(ctx, tx, WATER_Y + 8, 26 + Math.sin(S.t * 5) * 4, 0.9);
  text(zoneOf(tx), tx, WATER_Y + 34, 15, '#ffe9a8', 'center', 800);
}

function drawReelMeters() {
  const f = S.fish, cap = lineCap();
  const x = 640 - 250, y = H - 146, w = 500;
  panel(x - 18, y - 40, w + 36, 104, 0.88);
  const frac = Math.min(1, f.tension / cap);
  text('LINE TENSION', x, y - 22, 13.5, '#a8d4ea', 'left', 800);
  text(f.mode === 'surge' ? '⚠ SURGE — LET GO!' : f.mode === 'warn' ? 'it gathers itself…' : f.stamina <= 0.05 ? 'it is tiring — reel!' : 'steady…', x + w, y - 22, 15, f.mode === 'surge' ? '#ff9a7a' : '#ffe9a8', 'right', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; rr(ctx, x, y - 10, w, 20, 10); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7cc47c'); grad.addColorStop(0.62, '#f2c94c'); grad.addColorStop(0.88, '#e05a3e'); grad.addColorStop(1, '#ff3b2e');
  ctx.fillStyle = grad; rr(ctx, x, y - 10, Math.max(20, w * frac), 20, 10); ctx.fill();
  if (f.tension >= cap) {
    ctx.strokeStyle = `rgba(255,60,40,${0.6 + 0.4 * Math.sin(S.t * 18)})`; ctx.lineWidth = 3;
    rr(ctx, x - 3, y - 13, w + 6, 26, 12); ctx.stroke();
    text('ABOUT TO SNAP!', 640, y, 16, '#ffffff', 'center', 900);
  }
  // fish stamina + distance
  text('Fish stamina', x, y + 30, 13, '#a8d4ea', 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; rr(ctx, x + 104, y + 22, 180, 13, 6); ctx.fill();
  ctx.fillStyle = '#7cc4ff'; rr(ctx, x + 104, y + 22, Math.max(8, 180 * Math.max(0, f.stamina / f.maxStamina)), 13, 6); ctx.fill();
  text(`Distance ${Math.max(0, (f.dist / 26)).toFixed(1)} m`, x + w, y + 30, 14.5, '#e8f2e2', 'right', 700);
  text(S.holding ? 'REELING…' : 'line slack — it recovers', x + w / 2, y + 52, 13.5, S.holding ? '#a8e6b8' : '#f2c94c', 'center', 700);
}

function drawCatchCard() {
  const f = S.fish;
  panel(390, 150, 500, 330, 0.93);
  text(f.sp.rarity === 'junk' ? 'You fished up…' : '🎉 Caught!', 640, 186, 26, '#ffe9a8', 'center', 900);
  if (f.isNew) text('★ NEW SPECIES for the logbook ★', 640, 218, 16, '#ffd76e', 'center', 800);
  else if (f.isRecord) text('★ PERSONAL RECORD ★', 640, 218, 16, '#ffd76e', 'center', 800);
  // the fish, big, in a pool of light
  const g = ctx.createRadialGradient(640, 300, 10, 640, 300, 190);
  g.addColorStop(0, 'rgba(150,210,240,0.35)'); g.addColorStop(1, 'rgba(150,210,240,0)');
  ctx.fillStyle = g; ctx.fillRect(450, 220, 380, 170);
  drawFish(ctx, f.sp, 640, 302 + Math.sin(S.t * 2.2) * 5, 250, 1, S.t);
  text(f.sp.name, 640, 392, 27, RARITY_COLOR[f.sp.rarity], 'center', 900);
  text(`${f.kg.toFixed(2)} kg · ${f.cm} cm · worth ${f.value} coins · ${f.sp.rarity}`, 640, 424, 17, '#e8f2e2', 'center', 700);
  const full = S.creel.length >= creelCap();
  button(440, 502 - 58, 190, 46, full ? `🧺 Creel full ${S.creel.length}/${creelCap()}` : `🧺 Keep (${S.creel.length}/${creelCap()})`, keepFish, { size: 16 });
  button(650, 502 - 58, 190, 46, '🌊 Release', releaseFish, { size: 16 });
}

function drawLogPanel() {
  panel(120, 104, 1040, 512, 0.95);
  text('📖 The Logbook', 152, 140, 27, '#ffe9a8', 'left', 900);
  text(`${Object.keys(S.discovered).length}/${SPECIES.length} species · ${S.totalCaught} caught all-time · ${S.totalKg.toFixed(1)} kg · ${S.totalEarned}c earned`, 1128, 140, 15.5, '#a8d4ea', 'right', 700);
  // species grid
  SPECIES.forEach((sp, i) => {
    const col = i % 5, row = (i / 5) | 0;
    const x = 152 + col * 150, y = 176 + row * 104;
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; rr(ctx, x, y, 140, 94, 10); ctx.fill();
    const known = S.discovered[sp.id];
    if (known) {
      drawFish(ctx, sp, x + 70, y + 34, sp.shape === 'junk' ? 58 : 104, 1, S.t * 0.6 + i);
      text(sp.name, x + 70, y + 66, 13.5, RARITY_COLOR[sp.rarity], 'center', 800);
      text(`×${known} · best ${S.best[sp.id].toFixed(2)} kg`, x + 70, y + 84, 12, '#cfe0ea', 'center', 600);
    } else {
      ctx.save(); ctx.globalAlpha = 0.85;
      drawFish(ctx, { ...sp, body: ['#22384c', '#1a2c3e'], belly: '#22384c', fin: '#1a2c3e', pattern: 'plain', whiskers: false, silhouette: true }, x + 70, y + 34, sp.shape === 'junk' ? 58 : 104, 1, 0);
      ctx.restore();
      text('???', x + 70, y + 66, 14, '#7d94a8', 'center', 800);
      text(sp.hint, x + 70, y + 84, 10.5, '#7d94a8', 'center', 600);
    }
  });
  // today's ledger
  const lx = 916;
  ctx.strokeStyle = 'rgba(255,225,170,0.3)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(lx - 18, 170); ctx.lineTo(lx - 18, 580); ctx.stroke();
  text(`Day ${S.day} ledger`, lx, 186, 18, '#ffe9a8', 'left', 800);
  const rows = S.ledger.slice(-11);
  if (!rows.length) text('nothing yet — cast!', lx, 220, 14.5, '#a8c4d4');
  rows.forEach((r, i) => {
    text(`${r.kept ? '🧺' : '🌊'} ${r.name}`, lx, 218 + i * 26, 14, '#e8f2e2');
    text(`${r.kg.toFixed(2)}kg · ${r.value}c`, 1128, 218 + i * 26, 13.5, '#cfe0ea', 'right', 600);
  });
  const ly = 218 + Math.max(rows.length, 1) * 26 + 14;
  text(`Today: ${S.todayCaught} fish · ${S.todayKg.toFixed(1)} kg`, lx, ly, 14.5, '#ffe9a8', 'left', 700);
  text(`Earned ${S.todayEarned}c · creel ${creelValue()}c`, lx, ly + 26, 14.5, '#ffe9a8', 'left', 700);
  if (S.dayBest) text(`Best today: ${S.dayBest.name} ${S.dayBest.kg.toFixed(2)} kg`, lx, ly + 52, 13.5, '#a8d4ea');
  button(1052, 556, 76, 38, 'Close', () => { S.panel = null; }, { size: 15 });
}

function drawShopPanel() {
  panel(210, 96, 860, 528, 0.95);
  text('🏪 Tackle Shop', 244, 134, 27, '#ffe9a8', 'left', 900);
  text(`🪙 ${S.coins} coins`, 1036, 134, 19, '#ffd76e', 'right', 800);
  // sell row
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; rr(ctx, 244, 160, 792, 58, 11); ctx.fill();
  text(`🧺 Creel: ${S.creel.length}/${creelCap()} fish`, 264, 182, 17, '#e8f2e2', 'left', 700);
  text(S.creel.length ? S.creel.map(c => c.sp.name).join(', ').slice(0, 62) : 'empty — the water is waiting', 264, 204, 13, '#a8c4d4');
  button(862, 170, 158, 40, `Sell all · ${creelValue()}c`, sellCreel, { disabled: !S.creel.length, size: 15.5 });
  // gear rows
  GEAR.forEach((g, i) => {
    const y = 234 + i * 74, lvl = S.gear[g.id];
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; rr(ctx, 244, y, 792, 64, 11); ctx.fill();
    text(`${g.icon} ${g.name}`, 264, y + 20, 17, '#f4ecd8', 'left', 800);
    text(`${g.levels[lvl - 1]} — ${g.blurb}`, 264, y + 44, 13.5, '#a8c4d4');
    for (let p = 0; p < 5; p++) {
      ctx.fillStyle = p < lvl ? '#f2c94c' : 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.arc(668 + p * 22, y + 32, 7, 0, 7); ctx.fill();
    }
    if (lvl < 5) {
      const cost = g.costs[lvl];
      button(862, y + 12, 158, 40, `⬆ ${g.levels[lvl]} · ${cost}c`, () => {
        if (S.coins < cost) { sfx.deny(); say(`Need ${cost} coins for the ${g.levels[lvl]}.`); return; }
        S.coins -= cost; S.gear[g.id]++; sfx.buy();
        floater(640, 150, `${g.name}: ${g.levels[lvl]}!`, '#a8e6b8');
      }, { disabled: S.coins < cost, size: 13.5 });
    } else text('★ best there is', 941, y + 32, 14.5, '#ffd76e', 'center', 700);
  });
  // bait row
  const by = 234 + 4 * 74 + 6;
  text('Bait (spent per cast):', 244, by + 8, 15, '#a8d4ea', 'left', 700);
  BAITS.slice(1).forEach((b, i) => {
    const x = 420 + i * 208;
    button(x, by - 12, 196, 42, `${b.name} ×${S.baitStock[b.id] || 0} · buy ${b.cost}c`, () => {
      if (S.coins < b.cost) { sfx.deny(); return; }
      S.coins -= b.cost; S.baitStock[b.id] = (S.baitStock[b.id] || 0) + 1; sfx.buy();
    }, { disabled: S.coins < b.cost, size: 13.5 });
  });
  button(960, 574, 76, 38, 'Close', () => { S.panel = null; }, { size: 15 });
}

function drawDayEnd() {
  panel(340, 150, 600, 380, 0.95);
  text('🌙 Day ' + S.day + ', closed', 640, 196, 30, '#ffe9a8', 'center', 900);
  text('The lantern comes on. The water keeps its secrets till dawn.', 640, 232, 15.5, '#a8c4d4', 'center');
  const lines = [
    [`Fish caught today`, `${S.todayCaught} (${S.todayKg.toFixed(1)} kg)`],
    [`Best of the day`, S.dayBest ? `${S.dayBest.name} · ${S.dayBest.kg.toFixed(2)} kg` : '—'],
    [`Coins earned today`, `${S.todayEarned}c`],
    [`Creel still holding`, `${S.creel.length} fish · ${creelValue()}c (sell tomorrow)`],
    [`Logbook`, `${Object.keys(S.discovered).length}/${SPECIES.length} species · ${S.totalCaught} all-time`],
    [`Purse`, `🪙 ${S.coins}`],
  ];
  lines.forEach(([k, v], i) => {
    text(k, 420, 282 + i * 34, 16.5, '#cfe0ea');
    text(v, 860, 282 + i * 34, 16.5, '#ffe9a8', 'right', 800);
  });
  button(520, 492 - 34, 240, 48, `☀ Begin day ${S.day + 1}`, nextDay, { size: 17 });
}

function draw() {
  S.buttons = [];
  ctx.save();
  if (S.shake > 0) ctx.translate(rand(-S.shake, S.shake) * 0.6, rand(-S.shake, S.shake) * 0.6);
  drawScene(ctx, S, S.t);
  for (const r of S.ripples) if (r.t > 0) ripple(ctx, r.x, r.y, r.r + r.t * 46, Math.max(0, 0.75 - r.t * 0.5));

  // rod pose by state
  let pose = { rodAngle: -0.62 + Math.sin(S.t * 0.9) * 0.02, bend: 0.04, lean: 0 };
  if (S.state === 'charging') pose = { rodAngle: -0.62 - S.power * 0.85, bend: 0.1 + S.power * 0.25, lean: -S.power * 0.05 };
  if (S.state === 'casting') pose = { rodAngle: -0.35, bend: 0.05, lean: 0.06 };
  if (S.state === 'waiting' || S.state === 'bite') pose = { rodAngle: -0.58, bend: 0.07, lean: 0.01 };
  if (S.state === 'reeling' && S.fish) {
    pose = { rodAngle: -0.78, bend: Math.min(1, S.fish.tension / lineCap()) * 0.95, lean: -0.045 };
  }
  if (S.state === 'caught') pose = { rodAngle: -1.15, bend: 0.3, lean: 0.03 };
  const tip = drawAngler(ctx, pose, S.t);

  // the line
  const lineTo = (x, y, sag, color = 'rgba(250,246,230,0.9)', width = 1.8) => {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + x) / 2, (tip.y + y) / 2 + sag, x, y); ctx.stroke();
  };
  if (S.state === 'idle' || S.state === 'charging') {
    lineTo(tip.x + 26, tip.y + 88 + Math.sin(S.t * 2) * 4, 10);
    drawBobber(ctx, tip.x + 26, tip.y + 92 + Math.sin(S.t * 2) * 4);
  } else if (S.state === 'casting' && S.bobber) {
    lineTo(S.bobber.x, S.bobber.y, 26);
    drawBobber(ctx, S.bobber.x, S.bobber.y);
  } else if ((S.state === 'waiting' || S.state === 'bite') && S.bobber) {
    const dip = S.state === 'bite' ? 13 + Math.sin(S.t * 22) * 3 : (S.nibbleT > 0 ? 6 : Math.sin(S.t * 2.4) * 2.4);
    lineTo(S.castX, WATER_Y + 2 + dip, 42);
    drawBobber(ctx, S.castX, WATER_Y + 6, dip);
    if (S.state === 'waiting') ripple(ctx, S.castX, WATER_Y + 10, 20 + Math.sin(S.t * 2.4) * 5, 0.5);
    if (S.state === 'bite') {
      const bounce = Math.abs(Math.sin(S.t * 9)) * 12;
      text('❗', S.castX, WATER_Y - 56 - bounce, 44, '#ffd76e', 'center', 900);
      splashHint(S.castX);
    }
  } else if (S.state === 'reeling' && S.fish) {
    const f = S.fish;
    const fy = WATER_Y + 34 - f.thrash * 16 + Math.sin(S.t * 9) * 5 * f.thrash;
    const taut = f.tension / lineCap();
    lineTo(f.x, fy - 8, Math.max(2, 34 - taut * 40), taut > 0.85 ? 'rgba(255,150,120,0.95)' : 'rgba(250,246,230,0.92)', 1.8 + taut * 1.4);
    drawFish(ctx, f.sp, f.x, fy, 92 + Math.min(90, f.kg * 16), -1, S.t * (1 + f.thrash));
    ripple(ctx, f.x, WATER_Y + 12, 44 + Math.sin(S.t * 6) * 9, 0.65);
    if (f.mode === 'warn') text('!', f.x, fy - 66, 34, '#f2c94c', 'center', 900);
    if (f.mode === 'surge') text('💢', f.x, fy - 70, 30, '#ff9a7a', 'center', 900);
  } else if (S.state === 'caught' && S.fish) {
    lineTo(470, WATER_Y - 30, 14);
  }

  // particles + floaters
  for (const p of S.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.spark ? '#ffd76e' : '#eaf6ff';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.spark ? 3 : 2.6, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of S.floaters) text(f.text, f.x, f.y - f.t * 34, 18, f.color, 'center', 800);

  drawHUD();
  if (S.state === 'charging') drawPowerMeter();
  if (S.state === 'reeling') drawReelMeters();
  if (S.state === 'caught' && S.fish) drawCatchCard();
  if (S.panel === 'log') drawLogPanel();
  if (S.panel === 'shop') drawShopPanel();
  if (S.state === 'dayend') drawDayEnd();
  ctx.restore();
}
function splashHint(x) { ripple(ctx, x, WATER_Y + 10, 34 + Math.sin(S.t * 10) * 8, 0.85); }

// ---------- input ----------
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener('pointermove', (e) => { S.mouse = canvasPos(e); });
canvas.addEventListener('pointerdown', (e) => {
  const p = canvasPos(e); S.mouse = p;
  for (const b of [...S.buttons].reverse()) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.fn(); return; }
  }
  pressDown();
});
canvas.addEventListener('pointerup', () => pressUp());
function pressDown() {
  if (S.panel || S.state === 'dayend' || S.state === 'caught') return;
  if (S.state === 'idle') startCharge();
  else if (S.state === 'bite') hookFish();
  else if (S.state === 'waiting') { S.bobber = null; loseFish('early'); }
  else if (S.state === 'reeling') S.holding = true;
}
function pressUp() {
  if (S.state === 'charging') releaseCast();
  S.holding = false;
}
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); pressDown(); }
  else if (k === 'l') togglePanel('log');
  else if (k === 'b') togglePanel('shop');
  else if (k === 'm') setMuted(!isMuted());
  else if (k === 'escape') S.panel = null;
  else if (k === 'k' && S.state === 'caught') keepFish();
  else if (k === 'r' && S.state === 'caught') releaseFish();
  else if (['1', '2', '3'].includes(k) && S.state === 'idle' && !S.panel) {
    S.spot = SPOTS[+k - 1]; say(`${S.spot.name} — ${S.spot.blurb}`, 3);
  }
});
window.addEventListener('keyup', (e) => { if (e.key === ' ') pressUp(); });

// ---------- staged screenshot scenes (?shot=…) ----------
function stageShot(name) {
  const byId = (id) => SPECIES.find(s => s.id === id);
  const seedLedger = () => {
    S.discovered = { perch: 4, dace: 3, bass: 2, carp: 1, pike: 1 };
    S.best = { perch: 0.72, dace: 0.31, bass: 1.64, carp: 2.9, pike: 3.4 };
    S.totalCaught = 14; S.todayCaught = 5; S.todayKg = 6.8; S.todayEarned = 96;
    S.ledger = [
      { name: 'Ember Perch', kg: 0.72, value: 13, kept: true },
      { name: 'Bramble Bass', kg: 1.64, value: 36, kept: true },
      { name: 'Silver Dace', kg: 0.31, value: 4, kept: false },
      { name: 'Reed Pike', kg: 3.4, value: 88, kept: true },
      { name: 'Mossback Carp', kg: 2.9, value: 46, kept: true },
    ];
    S.dayBest = { name: 'Reed Pike', kg: 3.4 };
  };
  if (name === 'reel') {
    S.spot = SPOTS[1]; S.clock = 18 * 60 + 42; S.coins = 184; seedLedger();
    S.gear = { rod: 3, line: 3, lure: 2, creel: 2 };
    S.creel = [{ sp: byId('bass'), kg: 1.64, cm: 41, value: 36 }, { sp: byId('pike'), kg: 3.4, cm: 68, value: 88 }];
    S.state = 'reeling'; S.holding = true; S.castX = 900;
    S.fish = { sp: byId('salmon'), kg: 5.8, cm: 84, value: 278, dist: 430, tension: 96, stamina: 0.9, maxStamina: 2.1, mode: 'surge', modeT: 9, snapT: 0, x: 802, thrash: 1 };
    say('A Crown Salmon on the line — ease off, it surges!', 99);
  } else if (name === 'cast') {
    S.spot = SPOTS[0]; S.clock = 6 * 60 + 18; S.coins = 64; seedLedger();
    S.state = 'charging'; S.power = 0.66;
    S.creel = [{ sp: byId('perch'), kg: 0.72, cm: 28, value: 13 }];
    say('Dawn in the Reed Shallows — ember perch are rising.', 99);
  } else if (name === 'catch') {
    S.spot = SPOTS[2]; S.clock = 6 * 60 + 4; S.coins = 212; seedLedger();
    S.gear = { rod: 2, line: 2, lure: 3, creel: 2 };
    S.creel = [{ sp: byId('carp'), kg: 2.9, cm: 55, value: 46 }, { sp: byId('perch'), kg: 0.72, cm: 28, value: 13 }];
    S.state = 'caught';
    S.fish = { sp: byId('koi'), kg: 2.64, cm: 58, value: 422, isNew: true, isRecord: false };
    S.discovered.koi = 1; S.best.koi = 2.64; S.totalCaught = 15; S.todayCaught = 6;
  } else if (name === 'shop') {
    S.spot = SPOTS[1]; S.clock = 16 * 60 + 30; S.coins = 386; seedLedger();
    S.gear = { rod: 3, line: 2, lure: 2, creel: 3 };
    S.baitStock = { corn: 5, grub: 3, fly: 1 };
    S.creel = [
      { sp: byId('pike'), kg: 3.4, cm: 68, value: 88 },
      { sp: byId('carp'), kg: 2.9, cm: 55, value: 46 },
      { sp: byId('bass'), kg: 1.64, cm: 41, value: 36 },
      { sp: byId('perch'), kg: 0.72, cm: 28, value: 13 },
    ];
    S.state = 'idle'; S.panel = 'shop';
  }
  S.phase = phaseAt(S.clock / 60);
}
if (SHOT) stageShot(SHOT);
else say('Dawn, day 1. Hold SPACE to charge your first cast.', 4.5);

// expose a little state for automated playtests
window.__tideledger = S;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
