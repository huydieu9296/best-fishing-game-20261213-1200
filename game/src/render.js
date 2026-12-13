// Tideledger Cove rendering: cutaway cove scene (sky, water, dock, angler,
// bending rod, line, species art) plus the ledger panel that keeps every
// number out of the water. All art is drawn in code; no images.

import { VIEW, SURFACE_Y, DOCK, DAY, SPOTS, SPECIES, BAITS, RODS, WEATHERS, FIGHT } from './config.js';
import { clamp, lerp, mix, fmtClock } from './random.js';
import { daypart, spotOf, rodOf, baitOf, creelCap, creelWorth, dayWorth, shopItems } from './world.js';

const INK = '#f2ead8'; const DIM = '#b8c4c8'; const GOLD = '#e8b84b';
const PANEL_BG = '#16222e'; const CARD = '#1e2f3e';

function text(ctx, s, x, y, size = 16, colour = INK, align = 'left', weight = 600) {
  ctx.fillStyle = colour; ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
function bar(ctx, x, y, w, h, frac, colour, bg = 'rgba(255,255,255,0.14)') {
  rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = bg; ctx.fill();
  if (frac > 0) { rr(ctx, x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2); ctx.fillStyle = colour; ctx.fill(); }
}

// ---------- layout shared with click routing ----------
export function spotTabs() {
  return SPOTS.map((s, i) => ({ x: VIEW.panelX + 16 + i * 106, y: 112, w: 100, h: 38, spot: i }));
}
export function panelButtons() {
  const labels = [['SHOP', 'shop'], ['SELL', 'sell'], ['JOURNAL', 'journal'], ['HELP', 'help']];
  return labels.map(([label, act], i) => ({
    x: VIEW.panelX + 16 + i * 80, y: 542, w: 74, h: 42, label, act,
  }));
}
export function shopRows(w) {
  return shopItems(w).map((item, i) => ({ x: 120, y: 196 + i * 62, w: 696, h: 54, item }));
}

// ---------- sky / water mood ----------
const SKY_KEYS = [
  { min: 360, top: '#3a4a7a', mid: '#c87a5a', low: '#f2b880', water: '#2a5a72', deep: '#14303e' },
  { min: 600, top: '#4a90c8', mid: '#8ac4e0', low: '#d8ecf4', water: '#2e7a96', deep: '#16404e' },
  { min: 1020, top: '#4a7ab0', mid: '#a8a0b8', low: '#f0c898', water: '#2a6a84', deep: '#143848' },
  { min: 1140, top: '#2a2a52', mid: '#8a4a62', low: '#e88a5a', water: '#1e4a62', deep: '#0e2836' },
];
function skyAt(minutes) {
  let a = SKY_KEYS[0]; let b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    if (minutes >= SKY_KEYS[i].min && minutes <= SKY_KEYS[i + 1].min) { a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; break; }
  }
  const t = clamp((minutes - a.min) / Math.max(1, b.min - a.min), 0, 1);
  const out = {};
  for (const k of ['top', 'mid', 'low', 'water', 'deep']) out[k] = mix(a[k], b[k], t);
  return out;
}

// ---------- species art ----------
export function fishLength(kg) { return clamp(52 + Math.pow(kg, 0.42) * 42, 58, 168); }

export function drawFish(ctx, sp, x, y, len, dir = 1, opts = {}) {
  const { silhouette = false, thrash = 0, alpha = 1 } = opts;
  const body = silhouette ? '#26343e' : sp.body;
  const fin = silhouette ? '#1c2830' : sp.fin;
  const belly = silhouette ? '#2e3e48' : sp.belly;
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.scale(dir, 1);
  ctx.rotate(Math.sin(thrash) * 0.16);
  if (sp.pattern === 'boot') {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-len * 0.16, -len * 0.42); ctx.lineTo(len * 0.1, -len * 0.42);
    ctx.lineTo(len * 0.12, len * 0.08); ctx.lineTo(len * 0.46, len * 0.2);
    ctx.lineTo(len * 0.46, len * 0.36); ctx.lineTo(-len * 0.18, len * 0.36);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = fin; ctx.fillRect(-len * 0.2, len * 0.3, len * 0.68, len * 0.1);
    ctx.restore(); return;
  }
  if (sp.pattern === 'glow' && !silhouette) {
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, len * 0.85);
    g.addColorStop(0, 'rgba(255,230,160,0.4)'); g.addColorStop(1, 'rgba(255,230,160,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, len * 0.85, 0, 6.29); ctx.fill();
  }
  const h = sp.pattern === 'eel' ? len * 0.16 : len * 0.38;
  // tail
  ctx.fillStyle = fin;
  ctx.beginPath();
  const wag = Math.sin(thrash * 1.7) * len * 0.06;
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.66, -h * 0.85 + wag); ctx.lineTo(-len * 0.6, wag * 0.4);
  ctx.lineTo(-len * 0.66, h * 0.85 + wag); ctx.closePath(); ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, body); grad.addColorStop(0.72, body); grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  if (sp.pattern === 'eel') {
    for (let i = 0; i <= 20; i++) {
      const px = -len / 2 + (i / 20) * len;
      const py = Math.sin(i / 20 * 6.28 + thrash) * len * 0.05;
      if (i === 0) ctx.moveTo(px, py - h / 2); else ctx.lineTo(px, py - h / 2 * Math.sin(i / 20 * Math.PI));
    }
    for (let i = 20; i >= 0; i--) {
      const px = -len / 2 + (i / 20) * len;
      const py = Math.sin(i / 20 * 6.28 + thrash) * len * 0.05;
      ctx.lineTo(px, py + h / 2 * Math.sin(i / 20 * Math.PI));
    }
  } else {
    ctx.moveTo(-len * 0.48, 0);
    ctx.quadraticCurveTo(-len * 0.1, -h * 0.62, len * 0.28, -h * 0.34);
    ctx.quadraticCurveTo(len * 0.52, -h * 0.1, len * 0.5, 0);
    ctx.quadraticCurveTo(len * 0.52, h * 0.16, len * 0.26, h * 0.38);
    ctx.quadraticCurveTo(-len * 0.12, h * 0.6, -len * 0.48, 0);
  }
  ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();
  if (sp.pattern === 'stripes' && !silhouette) {
    ctx.fillStyle = fin;
    for (let i = 0; i < 4; i++) ctx.fillRect(-len * 0.3 + i * len * 0.17, -h / 2, len * 0.07, h);
  } else if ((sp.pattern === 'spots' || sp.pattern === 'glow') && !silhouette) {
    ctx.fillStyle = sp.pattern === 'glow' ? '#ffe9a8' : belly;
    const dots = [[-0.3, -0.12], [-0.12, 0.14], [0.02, -0.2], [0.16, 0.1], [0.3, -0.08], [-0.2, 0.22], [0.08, 0.26]];
    for (const [dx, dy] of dots) { ctx.beginPath(); ctx.arc(dx * len, dy * h, len * 0.045, 0, 6.29); ctx.fill(); }
  }
  ctx.restore();
  // dorsal + pectoral fins
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -h * 0.42); ctx.quadraticCurveTo(len * 0.05, -h * 0.85, len * 0.2, -h * 0.36);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len * 0.08, h * 0.18); ctx.lineTo(-len * 0.08, h * 0.55); ctx.lineTo(len * 0.24, h * 0.34);
  ctx.closePath(); ctx.fill();
  if (sp.id === 'catfish' && !silhouette) {   // whiskers
    ctx.strokeStyle = belly; ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(len * 0.46, s * h * 0.1);
      ctx.quadraticCurveTo(len * 0.66, s * h * 0.3, len * 0.6, s * h * 0.55); ctx.stroke();
    }
  }
  if (sp.pattern === 'glow' && !silhouette) {  // lantern lure
    ctx.strokeStyle = fin; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(len * 0.3, -h * 0.3);
    ctx.quadraticCurveTo(len * 0.55, -h * 0.8, len * 0.62, -h * 0.45); ctx.stroke();
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(len * 0.62, -h * 0.42, len * 0.06, 0, 6.29); ctx.fill();
  }
  // eye + mouth
  ctx.fillStyle = silhouette ? '#3a4a54' : '#fff';
  ctx.beginPath(); ctx.arc(len * 0.34, -h * 0.12, len * 0.055, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#14202a';
  ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.12, len * 0.028, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(20,32,42,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(len * 0.44, h * 0.08, len * 0.07, 0.4, 2.2); ctx.stroke();
  ctx.restore();
}

// ---------- scene ----------
function drawScene(ctx, w) {
  const sky = skyAt(w.minutes);
  const g = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  g.addColorStop(0, sky.top); g.addColorStop(0.62, sky.mid); g.addColorStop(1, sky.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.sceneW, SURFACE_Y);
  // sun on its arc
  const dayFrac = (w.minutes - DAY.startMin) / (DAY.endMin - DAY.startMin);
  const sunX = lerp(120, 840, dayFrac);
  const sunY = SURFACE_Y - 40 - Math.sin(dayFrac * Math.PI) * 210;
  const sg = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 90);
  sg.addColorStop(0, 'rgba(255,240,200,0.95)'); sg.addColorStop(0.25, 'rgba(255,220,150,0.55)');
  sg.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sunX, sunY, 90, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff3d0'; ctx.beginPath(); ctx.arc(sunX, sunY, 24, 0, 6.29); ctx.fill();
  // clouds
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 230 + w.t * (4 + i)) % 1050) - 60;
    const cy = 52 + (i % 3) * 44;
    for (const [dx, dy, r] of [[0, 0, 30], [34, 6, 22], [-34, 8, 20], [8, -14, 24]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, 6.29); ctx.fill();
    }
  }
  // headlands + lighthouse
  ctx.fillStyle = 'rgba(38,58,74,0.75)';
  ctx.beginPath(); ctx.moveTo(560, SURFACE_Y); ctx.quadraticCurveTo(720, 210, 936, 268);
  ctx.lineTo(936, SURFACE_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(30,48,64,0.9)';
  ctx.beginPath(); ctx.moveTo(0, SURFACE_Y); ctx.quadraticCurveTo(90, 252, 210, SURFACE_Y);
  ctx.closePath(); ctx.fill();
  const lhX = 862; const lhY = 238;
  ctx.fillStyle = '#e8e0d0'; ctx.fillRect(lhX - 9, lhY - 58, 18, 58);
  ctx.fillStyle = '#c84a3a'; ctx.fillRect(lhX - 9, lhY - 44, 18, 12); ctx.fillRect(lhX - 9, lhY - 20, 18, 12);
  ctx.fillStyle = '#2a3540'; ctx.fillRect(lhX - 11, lhY - 68, 22, 10);
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(lhX, lhY - 63, 5, 0, 6.29); ctx.fill();
  if (daypart(w.minutes) !== 'day') {
    ctx.fillStyle = 'rgba(255,233,168,0.16)';
    ctx.beginPath(); ctx.moveTo(lhX, lhY - 63); ctx.lineTo(lhX - 300, lhY + 30); ctx.lineTo(lhX - 300, lhY + 90);
    ctx.closePath(); ctx.fill();
  }
  // gulls
  ctx.strokeStyle = 'rgba(30,44,56,0.8)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    const gx = 300 + i * 150 + Math.sin(w.t * 0.4 + i * 2) * 26;
    const gy = 96 + (i % 2) * 38 + Math.cos(w.t * 0.7 + i) * 8;
    const flap = Math.sin(w.t * 6 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap); ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap); ctx.stroke();
  }
  // water body
  const wg = ctx.createLinearGradient(0, SURFACE_Y, 0, VIEW.h);
  wg.addColorStop(0, sky.water); wg.addColorStop(1, sky.deep);
  ctx.fillStyle = wg; ctx.fillRect(0, SURFACE_Y, VIEW.sceneW, VIEW.h - SURFACE_Y);
  // light rays
  ctx.fillStyle = 'rgba(255,244,200,0.07)';
  for (let i = 0; i < 4; i++) {
    const rx = sunX - 160 + i * 110;
    ctx.beginPath(); ctx.moveTo(rx, SURFACE_Y); ctx.lineTo(rx + 44, SURFACE_Y);
    ctx.lineTo(rx + 130, VIEW.h); ctx.lineTo(rx + 30, VIEW.h); ctx.closePath(); ctx.fill();
  }
  // depth bands
  ctx.strokeStyle = 'rgba(255,255,255,0.13)'; ctx.lineWidth = 1; ctx.setLineDash([6, 8]);
  for (const y of [SURFACE_Y + 150, SURFACE_Y + 310]) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW.sceneW, y); ctx.stroke();
  }
  ctx.setLineDash([]);
  text(ctx, 'SHALLOWS', 906, SURFACE_Y + 74, 13, 'rgba(255,255,255,0.55)', 'right', 700);
  text(ctx, 'MIDWATER', 906, SURFACE_Y + 232, 13, 'rgba(255,255,255,0.55)', 'right', 700);
  text(ctx, 'THE DEEP', 906, SURFACE_Y + 392, 13, 'rgba(255,255,255,0.55)', 'right', 700);
  // seabed, seaweed, bubbles
  ctx.fillStyle = 'rgba(16,34,40,0.85)';
  ctx.beginPath(); ctx.moveTo(0, VIEW.h);
  for (let x = 0; x <= VIEW.sceneW; x += 60) ctx.lineTo(x, VIEW.h - 26 - Math.sin(x * 0.02) * 12);
  ctx.lineTo(VIEW.sceneW, VIEW.h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,150,110,0.8)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const sx = 250 + i * 44 + (i % 3) * 9;
    const sway = Math.sin(w.t * 1.3 + i * 1.4) * 9;
    ctx.beginPath(); ctx.moveTo(sx, VIEW.h - 22);
    ctx.quadraticCurveTo(sx + sway, VIEW.h - 74, sx + sway * 1.7, VIEW.h - 118 - (i % 4) * 16);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(220,244,250,0.5)';
  for (let i = 0; i < 22; i++) {
    const bx = 260 + ((i * 97) % 640);
    const by = VIEW.h - 40 - ((w.t * (14 + i % 5 * 4) + i * 53) % 380);
    ctx.beginPath(); ctx.arc(bx + Math.sin(w.t * 2 + i) * 4, by, 2 + (i % 3), 0, 6.29); ctx.fill();
  }
  drawSpotDressing(ctx, w);
  // ambient fish
  for (const a of w.ambient) {
    drawFish(ctx, a.sp, a.x, a.y + Math.sin(a.phase) * 6, 64 * a.size, a.dir,
      { alpha: 0.5, thrash: a.phase });
  }
  // surface shimmer
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.sceneW; x += 14) {
    const y = SURFACE_Y + Math.sin(x * 0.045 + w.t * 2.6) * 2.6;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  if (WEATHERS[w.weather].id === 'rain') {
    ctx.strokeStyle = 'rgba(210,230,245,0.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const rx = (i * 61 + w.t * 260) % VIEW.sceneW;
      const ry = (i * 113 + w.t * 620) % SURFACE_Y;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 15);
    }
    ctx.stroke();
  }
}

function drawSpotDressing(ctx, w) {
  const id = spotOf(w).id;
  if (id === 'reed') {
    ctx.strokeStyle = '#4d7a38'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const rx = 700 + i * 19;
      const sway = Math.sin(w.t * 1.6 + i) * 7;
      ctx.beginPath(); ctx.moveTo(rx, SURFACE_Y + 46);
      ctx.quadraticCurveTo(rx + sway, SURFACE_Y - 60, rx + sway * 1.8, SURFACE_Y - 128 - (i % 4) * 18);
      ctx.stroke();
      ctx.fillStyle = '#8a6a42';
      ctx.beginPath(); ctx.ellipse(rx + sway * 1.8, SURFACE_Y - 118 - (i % 4) * 18, 5, 15, 0.2, 0, 6.29); ctx.fill();
    }
  } else if (id === 'deep') {
    for (const bx of [560, 760]) {
      const bob = Math.sin(w.t * 1.8 + bx) * 4;
      ctx.fillStyle = '#c84a3a';
      ctx.beginPath(); ctx.ellipse(bx, SURFACE_Y + bob, 26, 12, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#5a4632'; ctx.fillRect(bx - 3, SURFACE_Y - 44 + bob, 6, 44);
      const g = ctx.createRadialGradient(bx, SURFACE_Y - 52 + bob, 2, bx, SURFACE_Y - 52 + bob, 52);
      g.addColorStop(0, 'rgba(255,220,140,0.9)'); g.addColorStop(1, 'rgba(255,220,140,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, SURFACE_Y - 52 + bob, 52, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(bx, SURFACE_Y - 52 + bob, 8, 0, 6.29); ctx.fill();
    }
  } else {
    ctx.fillStyle = '#5a6672';
    for (const [rx, rw, rh] of [[640, 130, 66], [770, 170, 92], [540, 90, 44]]) {
      ctx.beginPath();
      ctx.moveTo(rx, SURFACE_Y + 30); ctx.lineTo(rx + rw * 0.3, SURFACE_Y - rh);
      ctx.lineTo(rx + rw * 0.72, SURFACE_Y - rh * 0.8); ctx.lineTo(rx + rw, SURFACE_Y + 30);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.moveTo(rx + rw * 0.3, SURFACE_Y - rh);
      ctx.lineTo(rx + rw * 0.5, SURFACE_Y - rh * 0.55); ctx.lineTo(rx + rw * 0.2, SURFACE_Y - rh * 0.5);
      ctx.closePath(); ctx.fill(); ctx.fillStyle = '#5a6672';
    }
    // a gull standing on the tall rock
    const gx = 830; const gy = SURFACE_Y - 96;
    ctx.fillStyle = '#f4f2ec';
    ctx.beginPath(); ctx.ellipse(gx, gy, 17, 10, -0.2, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(gx + 15, gy - 9, 7, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e8a83a';
    ctx.beginPath(); ctx.moveTo(gx + 21, gy - 10); ctx.lineTo(gx + 32, gy - 7); ctx.lineTo(gx + 21, gy - 5);
    ctx.closePath(); ctx.fill();
  }
}

function rodTip(w) {
  let bend = 0;
  if (w.phase === 'charging') bend = -w.charge * 34;
  else if (w.phase === 'fighting') bend = (w.fight.tension / rodOf(w).cap) * 52;
  else if (w.phase === 'bite') bend = 20;
  return { x: DOCK.tipX + bend * 0.55, y: DOCK.tipY + Math.abs(bend) * 0.62, bend };
}

function drawDockAngler(ctx, w) {
  // posts + deck
  ctx.fillStyle = '#4a3826';
  for (const px of [36, 108, 180]) ctx.fillRect(px, DOCK.deckY, 14, 190);
  ctx.fillStyle = '#7a5c3a';
  ctx.fillRect(8, DOCK.deckY - 12, 226, 14);
  ctx.strokeStyle = 'rgba(40,26,14,0.6)'; ctx.lineWidth = 2;
  for (let x = 30; x < 230; x += 28) { ctx.beginPath(); ctx.moveTo(x, DOCK.deckY - 12); ctx.lineTo(x, DOCK.deckY + 2); ctx.stroke(); }
  // creel basket + lantern post
  ctx.fillStyle = '#9a7648';
  ctx.beginPath(); ctx.moveTo(30, DOCK.deckY - 12); ctx.lineTo(78, DOCK.deckY - 12);
  ctx.lineTo(70, DOCK.deckY - 44); ctx.lineTo(38, DOCK.deckY - 44); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6e5433'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(54, DOCK.deckY - 44, 16, Math.PI, 0); ctx.stroke();
  if (w.creel.length) {
    const top = w.creel[w.creel.length - 1];
    drawFish(ctx, top.sp, 54, DOCK.deckY - 46, 36, 1, { thrash: w.t * 5 });
  }
  ctx.fillStyle = '#4a3826'; ctx.fillRect(196, DOCK.deckY - 104, 7, 92);
  const lg = ctx.createRadialGradient(200, DOCK.deckY - 112, 2, 200, DOCK.deckY - 112, 46);
  lg.addColorStop(0, 'rgba(255,220,140,0.85)'); lg.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(200, DOCK.deckY - 112, 46, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(200, DOCK.deckY - 112, 7, 0, 6.29); ctx.fill();

  // angler
  const ax = 138; const ay = DOCK.deckY - 12;
  const lean = w.phase === 'fighting' ? -6 : w.phase === 'charging' ? 4 : 0;
  ctx.strokeStyle = '#33414e'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax - 12, ay); ctx.stroke();       // legs
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax + 14, ay); ctx.stroke();
  ctx.strokeStyle = '#b5442e'; ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(ax, ay - 50); ctx.lineTo(ax + lean, ay - 96); ctx.stroke(); // torso
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(ax + lean + 2, ay - 112, 13, 0, 6.29); ctx.fill();              // head
  ctx.fillStyle = '#e8c84b';                                                                // hat
  ctx.beginPath(); ctx.ellipse(ax + lean + 2, ay - 120, 21, 6, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(ax + lean + 2, ay - 121, 12, Math.PI, 0); ctx.fill();
  const hand = { x: ax + 30 + lean, y: ay - 82 };
  ctx.strokeStyle = '#b5442e'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(ax + lean, ay - 92); ctx.lineTo(hand.x, hand.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + lean, ay - 88); ctx.lineTo(hand.x - 14, hand.y + 14); ctx.stroke();
  ctx.fillStyle = '#e8b48c'; ctx.beginPath(); ctx.arc(hand.x, hand.y, 6, 0, 6.29); ctx.fill();
  // rod, bent by charge / tension
  const tip = rodTip(w);
  ctx.strokeStyle = w.rod === 2 ? '#8a6a2e' : '#5a4632'; ctx.lineWidth = 4.4;
  ctx.beginPath(); ctx.moveTo(hand.x - 16, hand.y + 16);
  ctx.quadraticCurveTo(lerp(hand.x, tip.x, 0.55), lerp(hand.y, tip.y, 0.55) - 14 - tip.bend * 0.3, tip.x, tip.y);
  ctx.stroke();
  return { tip, hand };
}

function drawLineAndFish(ctx, w, tip) {
  const lineColour = w.phase === 'fighting'
    ? (w.fight.tension > FIGHT.sweetHi ? '#ff7a5c' : w.fight.tension >= FIGHT.sweetLo ? '#ffe9a8' : 'rgba(240,248,252,0.85)')
    : 'rgba(240,248,252,0.9)';
  ctx.strokeStyle = lineColour; ctx.lineWidth = w.phase === 'fighting' ? 2.6 : 1.8;
  if (w.phase === 'casting' && w.cast) {
    const t = clamp(w.cast.t / w.cast.dur, 0, 1);
    const bx = lerp(tip.x, w.cast.x1, t);
    const by = lerp(tip.y, SURFACE_Y, t) - Math.sin(t * Math.PI) * 130;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + bx) / 2, Math.min(tip.y, by) - 30, bx, by); ctx.stroke();
    drawBobber(ctx, bx, by, 0);
  } else if (w.bobber && w.phase !== 'fighting') {
    const dipY = w.bobber.dip * 13;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + w.bobber.x) / 2, tip.y + 46, w.bobber.x, SURFACE_Y + dipY - 8);
    ctx.stroke();
    // ripple rings
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const r = 12 + ((w.t * 26 + i * 16) % 32);
      ctx.beginPath(); ctx.ellipse(w.bobber.x, SURFACE_Y + 3, r, r * 0.26, 0, 0, 6.29); ctx.stroke();
    }
    drawBobber(ctx, w.bobber.x, SURFACE_Y + dipY, w.bobber.dip);
    if (w.target) {
      const f = w.target.fish;
      drawFish(ctx, f.sp, w.target.x, w.target.y, fishLength(f.kg) * 0.92,
        w.target.x > w.bobber.x ? -1 : 1, { thrash: w.t * 4, alpha: 0.96 });
    }
    if (w.phase === 'waiting' && w.bobber.dip > 0.4) {
      text(ctx, '…', w.bobber.x + 26, SURFACE_Y - 44, 30, '#fff', 'center', 800);
    }
    if (w.phase === 'bite') {
      const pulse = 1 + Math.sin(w.t * 18) * 0.14;
      ctx.save(); ctx.translate(w.bobber.x + 34, SURFACE_Y - 66); ctx.scale(pulse, pulse);
      text(ctx, '!', 0, 0, 54, '#ff5340', 'center', 900);
      ctx.restore();
      // shrinking hook window
      bar(ctx, w.bobber.x - 52, SURFACE_Y - 104, 104, 12, w.biteTimer / FIGHT.hookWindow, '#ff5340');
      text(ctx, 'HOOK! SPACE', w.bobber.x, SURFACE_Y - 126, 19, '#fff', 'center', 800);
    }
  } else if (w.phase === 'fighting' && w.fight) {
    const f = w.fight;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(f.x, f.y - 8); ctx.stroke();
    drawFish(ctx, f.fish.sp, f.x, f.y, fishLength(f.fish.kg), -1, { thrash: f.thrash });
    if (f.y < SURFACE_Y + 70) {   // surface thrash foam
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 7; i++) {
        const fx = f.x - 46 + i * 15 + Math.sin(w.t * 11 + i * 2.4) * 5;
        ctx.beginPath(); ctx.ellipse(fx, SURFACE_Y + 2, 11, 4, 0, 0, 6.29); ctx.fill();
      }
    }
  }
  // particles
  for (const p of w.particles) {
    ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBobber(ctx, x, y, dip) {
  ctx.fillStyle = '#f4f2ec'; ctx.beginPath(); ctx.arc(x, y - 6, 9, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e04a38'; ctx.beginPath(); ctx.arc(x, y - 9, 9, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = '#2a3540'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x, y - 26 - dip * 2); ctx.stroke();
  ctx.fillStyle = '#e04a38'; ctx.beginPath(); ctx.arc(x, y - 28 - dip * 2, 4, 0, 6.29); ctx.fill();
}

// ---------- scene HUD ----------
function drawHud(ctx, w) {
  if (w.toast && w.t < w.toast.until && !w.overlay) {
    ctx.font = '700 19px system-ui, sans-serif';
    const tw = ctx.measureText(w.toast.text).width + 36;
    rr(ctx, (VIEW.sceneW - tw) / 2, 16, tw, 40, 20);
    ctx.fillStyle = 'rgba(14,26,36,0.88)'; ctx.fill();
    text(ctx, w.toast.text, VIEW.sceneW / 2, 37, 19, '#ffe9b8', 'center', 700);
  }
  if (w.phase === 'idle' && !w.overlay) {
    rr(ctx, 268, VIEW.h - 64, 400, 44, 22); ctx.fillStyle = 'rgba(14,26,36,0.82)'; ctx.fill();
    text(ctx, 'HOLD SPACE / MOUSE — charge the cast', VIEW.sceneW / 2, VIEW.h - 41, 19, INK, 'center', 700);
  }
  if (w.phase === 'charging') {
    const dist = Math.round(8 + w.charge * 38);
    rr(ctx, 268, VIEW.h - 92, 400, 66, 14); ctx.fillStyle = 'rgba(14,26,36,0.88)'; ctx.fill();
    text(ctx, `CAST POWER — lands ~${dist} m`, VIEW.sceneW / 2, VIEW.h - 72, 18, INK, 'center', 700);
    bar(ctx, 292, VIEW.h - 54, 352, 16, w.charge, w.charge > 0.85 ? '#ff7a5c' : GOLD);
    // landing marker on the water
    const mx = Math.min(918, 238 + (8 + w.charge * 38) * 15.2);
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(mx, SURFACE_Y + 4, 26, 8, 0, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx, SURFACE_Y - 34); ctx.lineTo(mx, SURFACE_Y - 8); ctx.stroke();
  }
  if (w.phase === 'fighting' && w.fight) {
    const f = w.fight; const cap = rodOf(w).cap;
    const bx = 238; const bw = 460;
    rr(ctx, bx - 18, 64, bw + 36, 104, 16); ctx.fillStyle = 'rgba(14,26,36,0.9)'; ctx.fill();
    text(ctx, `${f.fish.sp.name}  ${f.fish.kg.toFixed(1)} kg`, bx, 88, 23, '#fff', 'left', 800);
    text(ctx, `${Math.max(0, f.dist).toFixed(0)} m out`, bx + bw, 88, 21, GOLD, 'right', 800);
    // tension track with slack / sweet / danger zones
    const ty = 112;
    rr(ctx, bx, ty, bw, 20, 10); ctx.fillStyle = '#3a4a56'; ctx.fill();
    ctx.fillStyle = '#4a90c8'; ctx.fillRect(bx, ty, bw * FIGHT.sweetLo / cap, 20);
    ctx.fillStyle = '#57b96a';
    ctx.fillRect(bx + bw * FIGHT.sweetLo / cap, ty, bw * (FIGHT.sweetHi - FIGHT.sweetLo) / cap, 20);
    ctx.fillStyle = '#c84a3a';
    ctx.fillRect(bx + bw * FIGHT.sweetHi / cap, ty, bw * (cap - FIGHT.sweetHi) / cap, 20);
    const tx = bx + bw * clamp(f.tension / cap, 0, 1);
    ctx.fillStyle = '#fff'; ctx.fillRect(tx - 3, ty - 5, 6, 30);
    text(ctx, 'SLACK', bx + 6, ty + 34, 13, '#9ac4e0', 'left', 700);
    text(ctx, 'SWEET SPOT — HOLD TO REEL', bx + bw / 2, ty + 34, 14, '#a8e0b0', 'center', 800);
    text(ctx, `SNAP ${cap}`, bx + bw - 6, ty + 34, 13, '#ff9a86', 'right', 700);
    if (f.surgeWarn > 0) {
      rr(ctx, VIEW.sceneW / 2 - 252, 178, 504, 46, 23);
      ctx.fillStyle = 'rgba(90,18,10,0.88)'; ctx.fill();
      text(ctx, '⚠ SURGE COMING — EASE OFF!', VIEW.sceneW / 2, 202, 29, '#ffd9d0', 'center', 900);
    } else if (f.surge > 0) {
      text(ctx, 'IT RUNS! LET IT GO…', VIEW.sceneW / 2, 196, 28, '#ffb03a', 'center', 900);
    }
  }
  if (w.phase === 'landed' && w.landed) {
    const f = w.landed.fish;
    rr(ctx, 268, 150, 400, 196, 18); ctx.fillStyle = 'rgba(14,26,36,0.93)'; ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; rr(ctx, 268, 150, 400, 196, 18); ctx.stroke();
    text(ctx, '★'.repeat(f.sp.rarity) + '☆'.repeat(5 - f.sp.rarity), VIEW.sceneW / 2, 180, 24, GOLD, 'center', 800);
    drawFish(ctx, f.sp, VIEW.sceneW / 2, 232, fishLength(f.kg), 1, { thrash: w.t * 6 });
    text(ctx, f.sp.name, VIEW.sceneW / 2, 282, 28, '#fff', 'center', 800);
    text(ctx, `${f.kg.toFixed(2)} kg · ${f.cm} cm · ${f.coins} coins${f.perfect ? ' · PERFECT ★' : ''}`,
      VIEW.sceneW / 2, 316, 20, '#ffe9b8', 'center', 700);
  }
}

// ---------- ledger panel ----------
function drawPanel(ctx, w) {
  ctx.fillStyle = PANEL_BG; ctx.fillRect(VIEW.panelX, 0, VIEW.panelW, VIEW.h);
  ctx.fillStyle = 'rgba(232,184,75,0.9)'; ctx.fillRect(VIEW.panelX, 0, 3, VIEW.h);
  const x = VIEW.panelX + 16; const inner = VIEW.panelW - 32;
  text(ctx, 'TIDELEDGER COVE', x, 34, 27, GOLD, 'left', 900);
  const part = daypart(w.minutes);
  text(ctx, `${fmtClock(w.minutes)} · ${part.toUpperCase()} · ${WEATHERS[w.weather].name.toUpperCase()} (bite x${WEATHERS[w.weather].bite})`,
    x, 64, 16, DIM, 'left', 700);
  bar(ctx, x, 80, inner, 10, (w.minutes - DAY.startMin) / (DAY.endMin - DAY.startMin), GOLD);
  text(ctx, '06:00', x, 100, 12, DIM, 'left', 600);
  text(ctx, 'dusk 19:00', x + inner, 100, 12, DIM, 'right', 600);
  for (const tab of spotTabs()) {
    const active = tab.spot === w.spot;
    rr(ctx, tab.x, tab.y, tab.w, tab.h, 9);
    ctx.fillStyle = active ? '#2e5a72' : CARD; ctx.fill();
    if (active) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2; rr(ctx, tab.x, tab.y, tab.w, tab.h, 9); ctx.stroke(); }
    text(ctx, `${tab.spot + 1} ${['SHALLOWS','DEEP','ROCKS'][tab.spot]}`, tab.x + tab.w / 2, tab.y + 20, 14,
      active ? '#fff' : DIM, 'center', 800);
  }
  // headline numbers
  const stats = [['CATCHES', String(w.catches)], ['COINS', String(w.coins)],
    ['CREEL', `${w.creel.length}/${creelCap(w)} · ${creelWorth(w)}c`]];
  stats.forEach(([label, value], i) => {
    const sx = x + i * 104;
    text(ctx, label, sx, 172, 13, DIM, 'left', 800);
    text(ctx, value, sx, 196, i === 2 ? 20 : 25, '#fff', 'left', 900);
  });
  const worth = dayWorth(w);
  text(ctx, 'DAY WORTH', x, 228, 14, DIM, 'left', 800);
  text(ctx, `${worth} / ${DAY.target}`, x + inner, 228, 22, worth >= DAY.target ? '#7ae08a' : GOLD, 'right', 900);
  bar(ctx, x, 242, inner, 13, worth / DAY.target, worth >= DAY.target ? '#57b96a' : GOLD);
  // contracts
  text(ctx, 'DAY CONTRACTS', x, 274, 14, DIM, 'left', 800);
  w.contracts.forEach((c, i) => {
    const cy = 296 + i * 27;
    const shown = c.kind === 'worth' ? Math.min(c.progress, c.goal) : c.progress;
    text(ctx, c.done ? '✓' : '•', x + 2, cy, 17, c.done ? '#7ae08a' : GOLD, 'left', 900);
    text(ctx, c.text, x + 22, cy, 15.5, c.done ? '#7ae08a' : INK, 'left', 650);
    text(ctx, `${shown}/${c.goal} · +${c.reward}c`, x + inner, cy, 15, c.done ? '#7ae08a' : GOLD, 'right', 800);
  });
  // catch log
  text(ctx, 'CATCH LOG', x, 382, 14, DIM, 'left', 800);
  if (!w.log.length) text(ctx, 'No catches yet — the ledger waits.', x, 416, 15, DIM, 'left', 600);
  w.log.slice(0, 4).forEach((f, i) => {
    const ly = 406 + i * 24;
    ctx.fillStyle = f.sp.body; ctx.beginPath(); ctx.arc(x + 8, ly, 7, 0, 6.29); ctx.fill();
    text(ctx, `${f.sp.name}${f.perfect ? ' ★' : ''}`, x + 24, ly, 16, INK, 'left', 650);
    text(ctx, `${f.kg.toFixed(1)} kg · ${f.coins}c`, x + inner, ly, 16, GOLD, 'right', 750);
  });
  const bait = baitOf(w);
  const stock = w.bait === 0 ? '∞' : String(w.baitStock[w.bait]);
  text(ctx, `${rodOf(w).name} · ${bait.name} (${stock})`, x, 502, 16, INK, 'left', 700);
  text(ctx, `Perfect hooks ${w.perfects} · streak x${w.streak} · escaped ${w.escaped}`,
    x, 524, 14.5, DIM, 'left', 650);
  for (const b of panelButtons()) {
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fillStyle = '#2e5a72'; ctx.fill();
    text(ctx, b.label, b.x + b.w / 2, b.y + 22, 13, '#fff', 'center', 850);
  }
  const hints = [
    'HOLD SPACE charge · release cast',
    'SPACE hook · reel in green, ease on ⚠',
    '1/2/3 spots · Q bait · S shop · V sell',
    'J journal · H help · P pause · M mute · R restart',
  ];
  hints.forEach((h, i) => text(ctx, h, x, 612 + i * 26, 14.5, DIM, 'left', 600));
  const known = SPECIES.filter((s) => w.journal[s.id].count > 0).length;
  text(ctx, `Journal: ${known}/13 species recorded (J)`, x, 716, 15, GOLD, 'left', 750);
  if (w.bestWorth > 0) text(ctx, `Best day worth: ${w.bestWorth}`, x, 744, 14, DIM, 'left', 600);
}

// ---------- overlays ----------
function dimScene(ctx, alpha = 0.62) {
  ctx.fillStyle = `rgba(8,16,24,${alpha})`; ctx.fillRect(0, 0, VIEW.sceneW, VIEW.h);
}
function drawTitle(ctx, w) {
  dimScene(ctx, 0.45);
  text(ctx, 'TIDELEDGER COVE', VIEW.sceneW / 2, 190, 58, '#fff', 'center', 900);
  text(ctx, 'One fishing day, dawn to dusk. Every catch goes in the ledger.', VIEW.sceneW / 2, 240, 21, '#ffe9b8', 'center', 650);
  const lines = [
    'Reach 750 coins of day worth (pocket + creel) by 19:00.',
    'HOLD SPACE to charge, release to cast. Nibbles dip the bobber —',
    'the real bite plunges it with a !. Hook fast for a perfect streak.',
    'Fight on tension: hold to reel in the green, ease off when it surges.',
    'Three spots, dawn/day/dusk species, weather, bait, rods — and',
    'three day contracts plus a 13-species journal to fill (J).',
  ];
  lines.forEach((l, i) => text(ctx, l, VIEW.sceneW / 2, 300 + i * 32, 19, INK, 'center', 600));
  rr(ctx, VIEW.sceneW / 2 - 170, 516, 340, 58, 29); ctx.fillStyle = GOLD; ctx.fill();
  text(ctx, 'PRESS ENTER — START THE DAY', VIEW.sceneW / 2, 546, 20, '#24303a', 'center', 900);
  if (w.bestWorth > 0) text(ctx, `Best day worth so far: ${w.bestWorth}`, VIEW.sceneW / 2, 612, 17, DIM, 'center', 650);
}
function drawHelp(ctx) {
  dimScene(ctx, 0.78);
  text(ctx, 'HOW TO FISH THE COVE', VIEW.sceneW / 2, 96, 34, '#fff', 'center', 900);
  const lines = [
    'HOLD SPACE / mouse — charge the cast (longer = deeper water)',
    'Release — throw. The target fish swims to your bobber.',
    'Nibbles dip the bobber with … — do NOT strike yet.',
    'Bite: bobber plunges, red ! — SPACE/click inside 0.95s to hook.',
    'Under 0.38s is a PERFECT hook: streak adds +10% value each.',
    'Fighting: HOLD to reel. Green 35–78 is the sweet spot.',
    '⚠ means a surge is coming — release or tension spikes to SNAP.',
    'Slack line under 9 for long and the fish shakes free.',
    '1/2/3 walk spots (+20 min) · Q cycle bait · V sell creel',
    'S shop · J species journal · P pause · M mute · R restart',
    'Dawn favours Ember Koi, dusk the Moonfin, rain makes them feed.',
    'Glow Moth at Lantern Deep is how legends get caught.',
  ];
  lines.forEach((l, i) => text(ctx, l, 118, 158 + i * 40, 20, INK, 'left', 600));
  text(ctx, 'H or ESC to close', VIEW.sceneW / 2, 700, 17, DIM, 'center', 650);
}
function drawShop(ctx, w) {
  dimScene(ctx, 0.72);
  text(ctx, 'DOCK SHOP', VIEW.sceneW / 2, 84, 38, '#fff', 'center', 900);
  text(ctx, `Coins ${w.coins} · Creel ${w.creel.length}/${creelCap(w)} worth ${creelWorth(w)}c — V or SELL to cash in`,
    VIEW.sceneW / 2, 126, 19, '#ffe9b8', 'center', 700);
  for (const row of shopRows(w)) {
    const afford = w.coins >= row.item.cost;
    rr(ctx, row.x, row.y, row.w, row.h, 12);
    ctx.fillStyle = afford ? 'rgba(30,52,68,0.95)' : 'rgba(24,34,44,0.9)'; ctx.fill();
    if (afford) { ctx.strokeStyle = 'rgba(232,184,75,0.55)'; ctx.lineWidth = 1.6; rr(ctx, row.x, row.y, row.w, row.h, 12); ctx.stroke(); }
    text(ctx, row.item.name, row.x + 20, row.y + 20, 20, afford ? '#fff' : DIM, 'left', 800);
    text(ctx, row.item.blurb, row.x + 20, row.y + 42, 15, DIM, 'left', 600);
    text(ctx, `${row.item.cost}c`, row.x + row.w - 20, row.y + 28, 24, afford ? GOLD : '#8a6a4a', 'right', 900);
  }
  const guide = SPECIES.slice(0, 12).map((s) => `${s.name} ${s.price}c/kg`).join(' · ');
  text(ctx, 'Price guide (coins per kg):', VIEW.sceneW / 2, 716, 15, DIM, 'center', 700);
  ctx.font = '600 13.5px system-ui, sans-serif'; ctx.fillStyle = DIM; ctx.textAlign = 'center';
  // wrap the guide by hand into two lines
  const half = Math.ceil(guide.length / 2); const cut = guide.lastIndexOf('·', half);
  ctx.fillText(guide.slice(0, cut).trim(), VIEW.sceneW / 2, 742);
  ctx.fillText(guide.slice(cut + 1).trim(), VIEW.sceneW / 2, 764);
  text(ctx, 'Click to buy · S or ESC to close', VIEW.sceneW / 2, 164, 16, DIM, 'center', 650);
}
function drawJournal(ctx, w) {
  dimScene(ctx, 0.8);
  const known = SPECIES.filter((s) => w.journal[s.id].count > 0).length;
  text(ctx, `SPECIES JOURNAL — ${known}/13 RECORDED`, VIEW.sceneW / 2, 62, 32, '#fff', 'center', 900);
  SPECIES.forEach((sp, i) => {
    const col = i % 4; const rowI = Math.floor(i / 4);
    const cx = 36 + col * 222; const cy = 96 + rowI * 164;
    const j = w.journal[sp.id]; const seen = j.count > 0;
    rr(ctx, cx, cy, 208, 150, 14);
    ctx.fillStyle = seen ? 'rgba(30,52,68,0.96)' : 'rgba(20,30,40,0.92)'; ctx.fill();
    ctx.strokeStyle = seen ? 'rgba(232,184,75,0.5)' : 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1.6; rr(ctx, cx, cy, 208, 150, 14); ctx.stroke();
    drawFish(ctx, sp, cx + 104, cy + 52, sp.pattern === 'boot' ? 76 : 118, 1, { silhouette: !seen, thrash: w.t * 3 + i });
    text(ctx, seen ? sp.name : '???', cx + 104, cy + 102, 17, seen ? '#fff' : DIM, 'center', 800);
    text(ctx, '★'.repeat(sp.rarity), cx + 104, cy + 122, 14, GOLD, 'center', 700);
    const spotName = sp.spot === 'any' ? 'anywhere' : SPOTS.find((s) => s.id === sp.spot).name;
    text(ctx, seen ? `caught ${j.count} · best ${j.bestKg.toFixed(2)} kg` : `${spotName} · ${sp.time}`,
      cx + 104, cy + 140, 13.5, DIM, 'center', 600);
  });
  text(ctx, 'J or ESC to close — silhouettes hint where and when to look', VIEW.sceneW / 2, 772, 16, DIM, 'center', 650);
}
function drawDayEnd(ctx, w) {
  dimScene(ctx, 0.66);
  const worth = dayWorth(w); const met = worth >= DAY.target;
  text(ctx, 'DUSK — THE LEDGER CLOSES', VIEW.sceneW / 2, 120, 40, '#fff', 'center', 900);
  text(ctx, met ? `Target met: ${worth} / ${DAY.target} day worth. The cove pays out.`
    : `${worth} / ${DAY.target} day worth — short of the target. Tomorrow, deeper water.`,
  VIEW.sceneW / 2, 168, 21, met ? '#7ae08a' : '#ffb03a', 'center', 750);
  const best = [...w.log].sort((a, b) => b.coins - a.coins)[0];
  if (best) {
    drawFish(ctx, best.sp, VIEW.sceneW / 2, 262, fishLength(best.kg) * 1.25, 1, { thrash: w.t * 4 });
    text(ctx, `Best catch: ${best.sp.name} — ${best.kg.toFixed(2)} kg · ${best.coins} coins`,
      VIEW.sceneW / 2, 336, 22, '#ffe9b8', 'center', 800);
  }
  const known = SPECIES.filter((s) => w.journal[s.id].count > 0).length;
  const doneContracts = w.contracts.filter((c) => c.done).length;
  const rows = [
    ['Catches counted', String(w.catches)],
    ['Coins in pocket', `${w.coins}c`],
    ['Creel unsold', `${w.creel.length} fish · ${creelWorth(w)}c`],
    ['Sold during the day', `${w.soldTotal}c`],
    ['Perfect hooks / best streak', `${w.perfects} / x${w.bestStreak}`],
    ['Escaped', String(w.escaped)],
    ['Contracts done', `${doneContracts}/3 · +${w.contractCoins}c`],
    ['Journal species', `${known}/13`],
    ['Best day worth ever', String(Math.max(w.bestWorth, worth))],
  ];
  rows.forEach(([k, v], i) => {
    const y = 392 + i * 34;
    text(ctx, k, 268, y, 19, DIM, 'left', 650);
    text(ctx, v, 668, y, 19, '#fff', 'right', 800);
  });
  rr(ctx, VIEW.sceneW / 2 - 170, 706, 340, 52, 26); ctx.fillStyle = GOLD; ctx.fill();
  text(ctx, 'R — FISH ANOTHER DAY', VIEW.sceneW / 2, 733, 19, '#24303a', 'center', 900);
}

export function render(ctx, w) {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  drawScene(ctx, w);
  const { tip } = drawDockAngler(ctx, w);
  drawLineAndFish(ctx, w, tip);
  drawHud(ctx, w);
  drawPanel(ctx, w);
  if (w.phase === 'title') drawTitle(ctx, w);
  else if (w.phase === 'dayend') drawDayEnd(ctx, w);
  else if (w.overlay === 'shop') drawShop(ctx, w);
  else if (w.overlay === 'journal') drawJournal(ctx, w);
  else if (w.overlay === 'help') drawHelp(ctx);
  else if (w.overlay === 'pause') {
    dimScene(ctx, 0.6);
    text(ctx, 'PAUSED', VIEW.sceneW / 2, 360, 44, '#fff', 'center', 900);
    text(ctx, 'P to resume — the tide waits for no one else', VIEW.sceneW / 2, 408, 18, DIM, 'center', 650);
  }
}
