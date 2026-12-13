# Tideledger Cove

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node.js 22](https://img.shields.io/badge/Node.js-22-339933.svg?logo=node.js&logoColor=white)](https://nodejs.org/)
[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/huydieu9296/best-fishing-game-20261213-1200/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/huydieu9296/best-fishing-game-20261213-1200/reward.svg)](https://make.fun)

A complete, original fishing game for the make.fun "best fishing game" bounty
(`best-fishing-game-20261213-1200`). One fishing day, dawn to dusk, played
offline in a desktop browser from static files. No build step, no network
request, no image or audio files: all art is drawn in code, all sound is
WebAudio synth.

## The game

You fish a cutaway cove from a wooden dock. The water is open to view, so you
watch which species cruise the shallows, the midwater and the deep. Reach
**750 coins of day worth** (coins in pocket + fish in the creel) before dusk
at 19:00, and the ledger panel on the right keeps every number in sight.

- **Water, a line, a fish on the end of it.** Hold to charge the cast, watch
  the target fish swim to your bobber. Nibbles dip it with a "…"; the real
  bite plunges it with a red **!** and a shrinking hook window. Strike on a
  nibble or too late and the fish is gone. Hook inside 0.38s for a perfect
  streak worth +10% value per link.
- **A catch that is counted.** Every fish is weighed, measured, priced and
  written into the catch log. The panel always shows CATCHES, COINS, CREEL
  and DAY WORTH against the target, plus three **day contracts** (land 2
  Ember Koi, a 4 kg+ fish, 3 perfect hooks…) that pay bonus coins as their
  progress ticks up in the ledger.
- **A species journal (J).** All 12 species plus the old boot: caught ones in
  colour with your record weight, the rest as silhouettes hinting at the spot
  and time of day where they hide.
- **A log and a shop that show what the day was worth.** Sell the creel at
  the dock shop and buy better rods, braided line, a big creel, a dock
  lantern and rarer bait, with a per-kg price guide on the shop wall.
- **Spots and times that matter.** Reed Shallows (fast, small), Lantern Deep
  (slow, rich), Gull Rocks (strong fighters). Dawn, day and dusk bring
  different species, rain makes them feed, cast power chooses your depth
  band, and bait pulls rarity. Twelve species plus the occasional old boot,
  each drawn as itself: stripes, spots, glow lures, a glass eel, whiskers.
- **A catch that needs reading.** Fighting is tension, not mashing: hold to
  reel in the green sweet spot, ease off when the fish telegraphs a surge
  with a ⚠, never let the line go slack or into the red where it snaps. The
  rod bends, the line changes colour, the fish thrashes at the surface.

## Controls

- **Hold SPACE / mouse** — charge the cast, release to throw; hold to reel
- **SPACE / click on the bite** — hook
- **1 / 2 / 3** — walk to a spot (20 minutes) · **Q** cycle bait
- **S** shop · **V** sell creel · **J** species journal · **H** help
- **P** pause · **M** mute · **R** restart the day · **Enter** start

Seeded days: `?seed=N` replays the same day.

## Run it

```sh
node serve.ts          # serves game/ on http://localhost:8080
```

Then open http://localhost:8080 in a desktop browser. Or serve `game/` with
any static file server and open `index.html`.

## Hand it in (make.fun)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts`, copied from the kit unchanged.

## Layout

- `main.ts` — entry point that hands the game in and writes the dossier
- `serve.ts` — tiny local static server for `game/` (development only)
- `vendor/makefun-game.ts` — make.fun dossier library, unchanged from the kit
- `game/index.html` — the page; loads `game/src/main.js`
- `game/src/config.js` — spots, twelve species, baits, rods, gear, weather, contracts
- `game/src/random.js` — seeded RNG (mulberry32) and math helpers
- `game/src/world.js` — the day: cast, nibble, bite, tension fight, ledger, journal, contracts, shop
- `game/src/render.js` — cutaway cove, species art, rod and line, ledger panel, overlays
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — WebAudio synth sounds
- `game/src/shots.js` — deterministic screenshot staging (`?shot=…&seed=1`)
- `game/src/main.js` — game loop, screens, clicks
- `screenshots/` — 4 real renders of the game (1280×800 JPEG)
- `shots.json` — the screenshot scenes

## License

MIT. See `LICENSE`.
