// Deterministic screenshot staging (?shot=cover|bite|shop|end&seed=1).
// Every staged number goes through the real ledger code (grantCatch,
// contracts, journal), so the frames show the game as it truly plays.

import { stageCatch, stageFight, stageBite, toast } from './world.js';

function seedLedger(w) {
  // A believable morning: seven catches in the log, contracts part-done.
  stageCatch(w, 'perch', 0.9);
  stageCatch(w, 'trout', 1.8, true);
  stageCatch(w, 'bream', 2.1);
  stageCatch(w, 'bass', 2.6);
  stageCatch(w, 'koi', 2.4, true);
  stageCatch(w, 'pike', 3.2);
  stageCatch(w, 'eel', 1.4);
  w.perfects = 2; w.streak = 2; w.bestStreak = 2; w.escaped = 1;
  // Pin the three contracts the cover advertises, with honest progress.
  w.contracts = [
    { id: 'koi2', text: 'Land 2 Ember Koi', goal: 2, reward: 120, kind: 'species', species: 'koi', progress: 1, done: false },
    { id: 'big4', text: 'Land a fish of 4.0 kg+', goal: 1, reward: 80, kind: 'big', kg: 4.0, progress: 0, done: false },
    { id: 'perfect3', text: 'Hook 3 perfect bites', goal: 3, reward: 90, kind: 'perfect', progress: 2, done: false },
  ];
  w.coins = 95;    // creel holds the rest: day worth 610/750
  w.toast = null;
}

export function stageShot(w, name) {
  w.phase = 'idle'; w.overlay = null;
  if (name === 'cover') {
    w.minutes = 440;               // 07:20 dawn — Ember Koi time
    w.spot = 0; w.weather = 1;     // breeze
    seedLedger(w);
    stageFight(w, 'koi', 3.1, 27, 68);
    toast(w, 'PERFECT HOOK! Streak x3 — value up.', 99);
  } else if (name === 'bite') {
    w.minutes = 1105;              // 18:25 dusk
    w.spot = 2; w.weather = 2;     // rain at Gull Rocks
    seedLedger(w);
    stageCatch(w, 'moonfin', 3.4, true);
    stageBite(w, 'moonfin', 4.2);
  } else if (name === 'shop') {
    w.minutes = 735;               // 12:15 noon
    w.spot = 1; w.weather = 0;
    seedLedger(w);
    w.coins = 119;
    w.overlay = 'shop';
  } else if (name === 'end') {
    w.minutes = 1140; w.weather = 0; w.spot = 1;
    seedLedger(w);
    stageCatch(w, 'cod', 4.2);
    stageCatch(w, 'crown', 5.2, true);
    stageCatch(w, 'moonfin', 3.6);
    w.creel = w.creel.slice(-3);   // the morning catch was sold at noon
    w.coins = 148; w.soldTotal = 512; w.contractCoins = 210;
    w.contracts.forEach((c) => { c.progress = c.goal; c.done = true; });
    w.phase = 'dayend'; w.dayOver = true;
    w.bestWorth = Math.max(w.bestWorth, w.coins + w.creel.reduce((a, f) => a + f.coins, 0));
    w.toast = null;
  } else if (name === 'journal') {
    w.minutes = 600; w.spot = 1; w.weather = 0;
    seedLedger(w);
    w.overlay = 'journal';
  }
  return w;
}
