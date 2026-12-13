// Tideledger Cove world: the whole day simulation. Cast, nibble, bite, the
// tension fight, the ledger (coins, creel, catch log), the species journal,
// the three daily contracts, the dock shop and the day-end verdict.
// Rendering and input live elsewhere; this module only moves numbers and
// emits events (world.events) that main.js turns into sound.

import {
  DAY, SPOTS, SPECIES, BAITS, RODS, GEAR, WEATHERS, CONTRACTS, FIGHT, START_COINS, SURFACE_Y,
} from './config.js';
import { mulberry32, clamp, range } from './random.js';

export function daypart(minutes) {
  if (minutes < 540) return 'dawn';
  if (minutes >= 1020) return 'dusk';
  return 'day';
}

export function createWorld(seed = 1) {
  const rng = mulberry32(seed * 2654435761 >>> 0);
  const w = {
    seed, rng, t: 0, minutes: DAY.startMin, phase: 'title', overlay: null,
    spot: 0, weather: 0, weatherTimer: range(rng, 38, 60),
    coins: START_COINS, creel: [], log: [], catches: 0, escaped: 0,
    perfects: 0, streak: 0, bestStreak: 0, rod: 0, gear: {},
    bait: 0, baitStock: [Infinity, 4, 2],
    journal: {}, contracts: [], toast: null, message: '',
    charge: 0, aim: 0.55, cast: null, bobber: null, target: null,
    waitTimer: 0, nibbles: [], biteTimer: 0, fight: null, landed: null,
    particles: [], ambient: [], events: [], soldTotal: 0, contractCoins: 0,
    dayOver: false, bestWorth: 0,
  };
  for (const s of SPECIES) w.journal[s.id] = { count: 0, bestKg: 0 };
  // Deal three distinct contracts for the day.
  const pool = [...CONTRACTS];
  for (let i = 0; i < 3; i++) {
    const tpl = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    w.contracts.push({ ...tpl, progress: 0, done: false });
  }
  for (let i = 0; i < 14; i++) {
    w.ambient.push({
      sp: SPECIES[Math.floor(rng() * 12)], x: range(rng, 240, 920),
      y: SURFACE_Y + range(rng, 40, 400), dir: rng() < 0.5 ? -1 : 1,
      speed: range(rng, 8, 26), phase: range(rng, 0, 6.28), size: range(rng, 0.5, 0.95),
    });
  }
  try { w.bestWorth = Number(localStorage.getItem('tideledger-best') || 0) || 0; } catch { /* offline */ }
  return w;
}

export const spotOf = (w) => SPOTS[w.spot];
export const rodOf = (w) => RODS[w.rod];
export const baitOf = (w) => BAITS[w.bait];
export const creelCap = (w) => (w.gear.creel ? 14 : 8);
export const creelWorth = (w) => w.creel.reduce((s, f) => s + f.coins, 0);
export const dayWorth = (w) => w.coins + creelWorth(w);

function emit(w, name) { w.events.push(name); }
export function toast(w, text, secs = 3.2) { w.toast = { text, until: w.t + secs }; }

/** Weighted species roll: rarity falloff x depth match x time of day x bait/spot rare pull. */
export function pickSpecies(w, castDepth) {
  const spot = spotOf(w); const part = daypart(w.minutes); const bait = baitOf(w);
  let total = 0; const weights = SPECIES.map((s) => {
    if (s.id === 'boot') { total += 0.55; return 0.55; }
    const depthMatch = Math.exp(-Math.pow((s.depth - castDepth) / 0.34, 2));
    const timeMul = s.time === 'any' ? 1 : (s.time === part ? 2.1 : 0.35);
    const rarePull = Math.pow(bait.rare * spot.rare, s.rarity - 1);
    const wt = Math.pow(0.42, s.rarity - 1) * (0.25 + depthMatch) * timeMul * rarePull;
    total += wt; return wt;
  });
  let roll = w.rng() * total;
  for (let i = 0; i < SPECIES.length; i++) { roll -= weights[i]; if (roll <= 0) return SPECIES[i]; }
  return SPECIES[0];
}

export function rollFish(w, species) {
  const kg = range(w.rng, species.kg[0], species.kg[1]);
  const cm = Math.round(14 + Math.pow(kg, 0.42) * 26 + w.rng() * 4);
  return { sp: species, kg, cm, coins: Math.max(1, Math.round(kg * species.price)), perfect: false };
}

function splash(w, x, y, n = 16, colour = '#dff2f8') {
  for (let i = 0; i < n; i++) {
    w.particles.push({
      x, y, vx: range(w.rng, -70, 70), vy: range(w.rng, -150, -30),
      life: range(w.rng, 0.35, 0.8), max: 0.8, colour, r: range(w.rng, 1.5, 3.5),
    });
  }
}

function startCast(w) {
  if (w.creel.length >= creelCap(w)) {
    toast(w, 'Creel is full — sell at the shop (V) before casting again.');
    emit(w, 'denied'); w.phase = 'idle'; return;
  }
  const power = clamp(w.charge, 0.12, 1);
  const dist = 8 + power * 38;                       // metres from the dock
  const x = 238 + dist * 15.2;                        // scene px
  w.cast = { t: 0, dur: 0.55 + power * 0.45, x0: 238, y0: 196, x1: Math.min(x, 918), dist };
  w.phase = 'casting'; emit(w, 'cast');
  if (w.bait > 0) {
    w.baitStock[w.bait] -= 1;
    if (w.baitStock[w.bait] <= 0) { toast(w, `Out of ${baitOf(w).name} — back to Garden Worm.`); w.bait = 0; }
  }
}

function landBobber(w) {
  const spot = spotOf(w);
  const castDepth = clamp(spot.depth + (w.cast.dist - 24) / 90, 0.06, 0.96);
  const species = pickSpecies(w, castDepth);
  const fish = rollFish(w, species);
  w.bobber = { x: w.cast.x1, y: SURFACE_Y, dip: 0 };
  w.target = {
    fish, x: clamp(w.cast.x1 + range(w.rng, 130, 220), 300, 930),
    y: SURFACE_Y + 60 + castDepth * 330, depth: castDepth, state: 'approach',
  };
  const lanternMul = w.gear.lantern && daypart(w.minutes) === 'dusk' ? 1.4 : 1;
  const biteRate = spot.bite * baitOf(w).bite * WEATHERS[w.weather].bite * lanternMul;
  w.waitTimer = range(w.rng, 2.2, 5.2) / biteRate;
  const n = 1 + Math.floor(w.rng() * 3);
  w.nibbles = Array.from({ length: n }, (_, i) => (i + 1) / (n + 1) * w.waitTimer * range(w.rng, 0.8, 1.05));
  w.phase = 'waiting'; splash(w, w.bobber.x, SURFACE_Y, 18); emit(w, 'splash');
}

function scareFish(w, why) {
  w.message = why; w.streak = 0; w.escaped += 1;
  w.target = null; w.bobber = null; w.phase = 'idle'; emit(w, 'escape');
  toast(w, why);
}

function hook(w) {
  const reaction = FIGHT.hookWindow - w.biteTimer;
  const perfect = reaction <= FIGHT.perfectWindow;
  const fish = w.target.fish;
  fish.perfect = perfect;
  if (perfect) {
    w.perfects += 1; w.streak += 1; w.bestStreak = Math.max(w.bestStreak, w.streak);
    fish.coins = Math.round(fish.coins * (1 + 0.1 * w.streak));
    bumpContract(w, 'perfect', 1);
  } else w.streak = 0;
  const dist = clamp((w.bobber.x - 238) / 15.2, 8, 46);
  w.fight = {
    fish, dist, tension: 42, stamina: 55 + fish.sp.strength * 45 + fish.kg * 6,
    surgeIn: range(w.rng, 2.4, 4.2), surgeWarn: 0, surge: 0, slackFor: 0,
    x: w.bobber.x, y: SURFACE_Y + 26 + w.target.depth * 200, thrash: 0,
  };
  w.phase = 'fighting'; emit(w, perfect ? 'perfect' : 'hook');
  splash(w, w.bobber.x, SURFACE_Y, 22);
  toast(w, perfect ? `PERFECT HOOK! Streak x${w.streak} — value up.` : 'Hooked! Hold to reel, ease off on the surge.');
}

function bumpContract(w, kind, amount, fish = null) {
  for (const c of w.contracts) {
    if (c.done) continue;
    let hit = false;
    if (c.kind === kind && (kind !== 'species' || (fish && fish.sp.id === c.species))) hit = true;
    if (kind === 'species' && c.kind === 'big' && fish && fish.kg >= c.kg) { c.progress = c.goal; hit = true; }
    if (kind === 'species' && c.kind === 'rare' && fish && fish.sp.rarity >= 3) { c.progress += 1; hit = true; }
    if ((kind === 'catches' || kind === 'species') && c.kind === 'catches') { c.progress = w.catches; hit = true; }
    if ((kind === 'worth' || kind === 'species') && c.kind === 'worth') { c.progress = dayWorth(w); hit = true; }
    if (!hit) continue;
    if (c.kind === 'species' || c.kind === 'perfect') c.progress += amount;
    if (c.progress >= c.goal) {
      c.progress = c.goal; c.done = true; w.coins += c.reward; w.contractCoins += c.reward;
      toast(w, `Contract done: ${c.text}  +${c.reward} coins`, 4.5); emit(w, 'contract');
    }
  }
}

/** The one ledger entry point: every landed fish, staged or real, goes here. */
export function grantCatch(w, fish) {
  w.catches += 1; w.creel.push(fish);
  w.log.unshift(fish); if (w.log.length > 24) w.log.length = 24;
  const j = w.journal[fish.sp.id];
  j.count += 1; j.bestKg = Math.max(j.bestKg, fish.kg);
  bumpContract(w, 'species', 1, fish);
  bumpContract(w, 'catches', 0, fish);
  bumpContract(w, 'worth', 0, fish);
}

function landFish(w) {
  const fish = w.fight.fish;
  grantCatch(w, fish);
  w.landed = { fish, until: w.t + 2.6 };
  w.phase = 'landed'; w.fight = null; w.target = null; w.bobber = null;
  splash(w, 250, SURFACE_Y, 26, '#ffe9b8'); emit(w, 'caught');
}

export function sellCreel(w) {
  if (!w.creel.length) { toast(w, 'Creel is empty — nothing to sell.'); emit(w, 'denied'); return 0; }
  const sum = creelWorth(w);
  w.coins += sum; w.soldTotal += sum; w.creel = [];
  toast(w, `Sold the creel for ${sum} coins.`); emit(w, 'coin');
  bumpContract(w, 'worth', 0, null);
  return sum;
}

export function shopItems(w) {
  const items = [];
  if (w.rod < RODS.length - 1) {
    const r = RODS[w.rod + 1];
    items.push({ id: 'rod', name: r.name, cost: r.cost, blurb: `Reel power x${r.power}, line snaps at ${r.cap}.` });
  }
  for (const g of GEAR) if (!w.gear[g.id]) items.push({ id: g.id, name: g.name, cost: g.cost, blurb: g.blurb });
  for (const b of BAITS.slice(1)) {
    items.push({ id: `bait:${b.id}`, name: `${b.name} x5`, cost: b.cost * 5, blurb: `${b.blurb} Stock: ${w.baitStock[BAITS.indexOf(b)]}` });
  }
  return items;
}

export function buy(w, item) {
  if (w.coins < item.cost) { toast(w, `Not enough coins for ${item.name} (${item.cost}).`); emit(w, 'denied'); return false; }
  w.coins -= item.cost;
  if (item.id === 'rod') w.rod += 1;
  else if (item.id.startsWith('bait:')) {
    const idx = BAITS.findIndex((b) => b.id === item.id.slice(5));
    w.baitStock[idx] += 5; w.bait = idx;
  } else w.gear[item.id] = true;
  toast(w, `Bought ${item.name}.`); emit(w, 'buy');
  return true;
}

function endDay(w) {
  w.minutes = DAY.endMin; w.phase = 'dayend'; w.dayOver = true;
  const worth = dayWorth(w);
  if (worth > w.bestWorth) {
    w.bestWorth = worth;
    try { localStorage.setItem('tideledger-best', String(worth)); } catch { /* offline */ }
  }
  emit(w, 'dayEnd');
}

/** Player actions routed from input. hold = SPACE/mouse currently down. */
export function action(w, name, hold = false) {
  if (w.phase === 'title') { if (name === 'start') { w.phase = 'idle'; emit(w, 'start'); } return; }
  if (w.phase === 'dayend') { if (name === 'restart') Object.assign(w, createWorld(w.seed + 1)); return; }
  if (name === 'restart') { const seed = w.seed; Object.assign(w, createWorld(seed)); w.phase = 'idle'; return; }
  if (name === 'shop') { w.overlay = w.overlay === 'shop' ? null : 'shop'; return; }
  if (name === 'journal') { w.overlay = w.overlay === 'journal' ? null : 'journal'; return; }
  if (name === 'help') { w.overlay = w.overlay === 'help' ? null : 'help'; return; }
  if (name === 'pause') { w.overlay = w.overlay === 'pause' ? null : 'pause'; return; }
  if (name === 'close') { w.overlay = null; return; }
  if (w.overlay) { if (name === 'sell' && w.overlay === 'shop') sellCreel(w); return; }
  if (name === 'sell') { sellCreel(w); return; }
  if (name === 'bait') {
    for (let i = 1; i <= 3; i++) {
      const next = (w.bait + i) % 3;
      if (next === 0 || w.baitStock[next] > 0) { w.bait = next; break; }
    }
    toast(w, `Bait: ${baitOf(w).name}`); return;
  }
  if (name.startsWith('spot:')) {
    const idx = Number(name.slice(5));
    if (idx !== w.spot && (w.phase === 'idle')) {
      w.spot = idx; w.minutes = Math.min(DAY.endMin, w.minutes + 20);
      toast(w, `Walked to ${spotOf(w).name} (+20 min). ${spotOf(w).blurb}`);
      emit(w, 'walk');
      if (w.minutes >= DAY.endMin) endDay(w);
    } else if (idx !== w.spot) toast(w, 'Finish this cast before walking.');
    return;
  }
  if (name === 'press') {
    if (w.phase === 'idle') { w.phase = 'charging'; w.charge = 0; }
    else if (w.phase === 'waiting') scareFish(w, 'Too soon — that was only a nibble. The fish is gone.');
    else if (w.phase === 'bite') hook(w);
  }
  if (name === 'release' && w.phase === 'charging') startCast(w);
  w.holding = hold;
}

export function update(w, dt, holding) {
  w.t += dt;
  for (const p of w.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; }
  w.particles = w.particles.filter((p) => p.life > 0);
  for (const a of w.ambient) {
    a.x += a.dir * a.speed * dt; a.phase += dt * 3;
    if (a.x > 945) a.dir = -1; if (a.x < 225) a.dir = 1;
  }
  if (w.phase === 'title' || w.phase === 'dayend' || w.overlay) return;

  w.minutes += dt * (DAY.endMin - DAY.startMin) / DAY.seconds;
  if (w.minutes >= DAY.endMin) { endDay(w); return; }
  w.weatherTimer -= dt;
  if (w.weatherTimer <= 0) {
    w.weather = Math.floor(w.rng() * WEATHERS.length);
    w.weatherTimer = range(w.rng, 38, 60);
    toast(w, `Weather turns: ${WEATHERS[w.weather].name} (bite x${WEATHERS[w.weather].bite}).`);
  }

  if (w.phase === 'charging') w.charge = clamp(w.charge + dt / 1.15, 0, 1);
  else if (w.phase === 'casting') {
    w.cast.t += dt;
    if (w.cast.t >= w.cast.dur) landBobber(w);
  } else if (w.phase === 'waiting') {
    const tg = w.target;
    tg.x += (w.bobber.x - tg.x) * Math.min(1, dt * 0.9);
    tg.y += ((SURFACE_Y + 34) - tg.y) * Math.min(1, dt * 0.55);
    w.waitTimer -= dt;
    w.bobber.dip = Math.max(0, w.bobber.dip - dt * 3);
    if (w.nibbles.length && w.waitTimer <= w.nibbles[0]) {
      w.nibbles.shift(); w.bobber.dip = 1; emit(w, 'nibble');
    }
    if (w.waitTimer <= 0) {
      w.phase = 'bite'; w.biteTimer = FIGHT.hookWindow; w.bobber.dip = 2.2;
      emit(w, 'bite'); splash(w, w.bobber.x, SURFACE_Y, 12);
    }
  } else if (w.phase === 'bite') {
    w.biteTimer -= dt;
    if (w.biteTimer <= 0) scareFish(w, 'Too late — the bobber settles and the fish is gone.');
  } else if (w.phase === 'fighting') {
    const f = w.fight; const rod = rodOf(w);
    f.thrash += dt * (4 + f.fish.sp.strength * 3);
    // Surge cycle: telegraph, then the fish runs.
    if (f.surge > 0) { f.surge -= dt; if (f.surge <= 0) f.surgeIn = range(w.rng, 2.6, 4.6); }
    else if (f.surgeWarn > 0) {
      f.surgeWarn -= dt;
      if (f.surgeWarn <= 0) { f.surge = range(w.rng, 0.9, 1.5); emit(w, 'surge'); }
    } else {
      f.surgeIn -= dt;
      if (f.surgeIn <= 0) { f.surgeWarn = 0.75; emit(w, 'warn'); }
    }
    const lineMul = w.gear.line ? 0.75 : 1;
    if (holding) {
      const surgePush = f.surge > 0 ? 34 * f.fish.sp.strength : 0;
      f.tension += (26 + surgePush) * lineMul * dt;
      const sweet = f.tension >= FIGHT.sweetLo && f.tension <= FIGHT.sweetHi;
      f.dist -= (sweet ? 6.4 : 3.4) * rod.power * dt * (f.surge > 0 ? 0.35 : 1);
      f.stamina -= (sweet ? 9 : 4.5) * dt;
      if (Math.random() < dt * 6) emit(w, 'reel');
    } else {
      f.tension -= 34 * dt;
      f.dist += (f.surge > 0 ? 5.5 : 1.1) * f.fish.sp.strength * dt;
      f.stamina -= 1.2 * dt;
    }
    f.tension = clamp(f.tension, 0, rod.cap + 8);
    f.dist = clamp(f.dist, 0, 52);
    f.x = 238 + f.dist * 15.2;
    f.y += ((SURFACE_Y + 30 + Math.min(1, f.dist / 46) * 150) - f.y) * Math.min(1, dt * 2);
    if (f.tension >= rod.cap) {
      w.streak = 0; w.escaped += 1; w.fight = null; w.target = null; w.bobber = null;
      w.phase = 'idle'; emit(w, 'snap');
      toast(w, `SNAP! The line parts at tension ${rod.cap}. The fish keeps the hook.`);
    } else if (f.tension < FIGHT.slackLimit) {
      f.slackFor += dt;
      if (f.slackFor >= FIGHT.slackTime) {
        w.streak = 0; w.escaped += 1; w.fight = null; w.target = null; w.bobber = null;
        w.phase = 'idle'; emit(w, 'escape');
        toast(w, 'Slack line — the fish shakes the hook free.');
      }
    } else f.slackFor = 0;
    if (w.phase === 'fighting' && (f.dist <= 1.5 || (f.stamina <= 0 && f.dist < 30))) landFish(w);
  } else if (w.phase === 'landed') {
    if (w.t >= w.landed.until) { w.landed = null; w.phase = 'idle'; }
  }
}

// ---- deterministic staging for screenshots (real ledger code paths) ----

export function stageCatch(w, speciesId, kg, perfect = false) {
  const sp = SPECIES.find((s) => s.id === speciesId);
  const fish = {
    sp, kg, cm: Math.round(14 + Math.pow(kg, 0.42) * 26),
    coins: Math.round(kg * sp.price * (perfect ? 1.3 : 1)), perfect,
  };
  grantCatch(w, fish);
  return fish;
}

export function stageFight(w, speciesId, kg, dist, tension) {
  const sp = SPECIES.find((s) => s.id === speciesId);
  const fish = { sp, kg, cm: Math.round(14 + Math.pow(kg, 0.42) * 26), coins: Math.round(kg * sp.price), perfect: true };
  w.bobber = { x: 238 + dist * 15.2, y: SURFACE_Y, dip: 0 };
  w.target = { fish, x: w.bobber.x, y: SURFACE_Y + 60, depth: 0.4, state: 'hooked' };
  w.fight = {
    fish, dist, tension, stamina: 60, surgeIn: 99, surgeWarn: 0.75, surge: 0,
    slackFor: 0, x: w.bobber.x, y: SURFACE_Y + 44, thrash: 1.2,
  };
  w.phase = 'fighting';
  return fish;
}

export function stageBite(w, speciesId, kg) {
  const sp = SPECIES.find((s) => s.id === speciesId);
  const fish = { sp, kg, cm: 62, coins: Math.round(kg * sp.price), perfect: false };
  w.bobber = { x: 596, y: SURFACE_Y, dip: 2.2 };
  w.target = { fish, x: 604, y: SURFACE_Y + 40, depth: 0.6, state: 'bite' };
  w.biteTimer = 0.62; w.phase = 'bite';
  return fish;
}
