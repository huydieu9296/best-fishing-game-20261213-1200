// Tideledger Cove entry: fixed-step loop, click routing for the ledger
// panel / shop rows, sound from world events, ?seed= and ?shot= staging.

import { VIEW } from './config.js';
import { createWorld, update, action, buy } from './world.js';
import { render, panelButtons, spotTabs, shopRows } from './render.js';
import { attachInput } from './input.js';
import { play, setMuted, isMuted } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1) || 1;
const world = createWorld(seed);
const shot = params.get('shot');
if (shot) stageShot(world, shot);

function resize() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  canvas.width = Math.round(VIEW.w * scale * (window.devicePixelRatio || 1));
  canvas.height = Math.round(VIEW.h * scale * (window.devicePixelRatio || 1));
}
window.addEventListener('resize', resize);
resize();

let holding = false;
function announce() {
  status.textContent = `Catches ${world.catches}, coins ${world.coins}, phase ${world.phase}`;
}

const input = attachInput(canvas, VIEW, {
  press() {
    holding = true;
    if (world.phase === 'title') action(world, 'start');
    else action(world, 'press', true);
  },
  release() { holding = false; action(world, 'release', false); },
  action(name) { action(world, name, holding); },
  mute() { setMuted(!isMuted()); },
  aim() { /* cast depth follows power; aim is the landing marker */ },
  click(x, y) {
    if (world.overlay === 'shop') {
      for (const row of shopRows(world)) {
        if (x >= row.x && x <= row.x + row.w && y >= row.y && y <= row.y + row.h) {
          buy(world, row.item); return true;
        }
      }
      if (x < VIEW.sceneW) { action(world, 'close'); return true; }
    }
    for (const tab of spotTabs()) {
      if (x >= tab.x && x <= tab.x + tab.w && y >= tab.y && y <= tab.y + tab.h) {
        action(world, `spot:${tab.spot}`); return true;
      }
    }
    for (const b of panelButtons()) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        action(world, b.act); return true;
      }
    }
    if (world.phase === 'title' && x < VIEW.sceneW) { action(world, 'start'); return true; }
    if (world.phase === 'dayend' && x < VIEW.sceneW) { action(world, 'restart'); return true; }
    return false;
  },
});

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;
let frames = 0;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  acc += dt;
  while (acc >= STEP) {
    // Screenshot staging holds its pose: world time still animates the
    // water, but the staged phase (fight/bite/shop/day-end) must not decay.
    if (shot) world.t += STEP;
    else update(world, STEP, holding || input.isHolding());
    acc -= STEP;
  }
  for (const ev of world.events.splice(0)) play(ev);
  const scale = canvas.width / VIEW.w;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  render(ctx, world);
  frames += 1;
  if (frames % 30 === 0) announce();
  if (shot && frames >= 12) window.__shotReady = true;
}
requestAnimationFrame(frame);

// Test hooks (also handy in devtools): read-only view of the day.
window.__tideledger = { world, action: (name) => action(world, name, holding) };
