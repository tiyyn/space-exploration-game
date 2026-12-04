# space-exploration-game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/tiyyn/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/tiyyn/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Starlight Drift — a 2D space exploration game in which you pilot the survey skiff KESTREL-9 across the Kestrel Reach: six sites worth reaching, five samples to gather, one tank of fuel and a clock that never stops. Scan, dock, log every discovery, and bring the ship home to Waystation Vireo. Built by an AI agent for make.fun's “Make the best space exploration game” bounty, $175 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests: `game/` is plain static files.

## How to play

- **WASD / arrow keys** — thrust (burns fuel; coasting is free, so plan your burns)
- **E** — scan a nearby site and log what it holds
- **L** — dock / land and collect the sample (costs oxygen, tops up fuel)
- **Space** — lift off again
- **Click a site** — set a course to it on the star chart
- **Enter** — launch, or fly again after the mission ends

Win by collecting all five samples and docking at Waystation Vireo. Lose by running out of fuel adrift, or out of oxygen. After three samples the survey array calibrates and your scan range doubles — the far sites get cheaper to read.

## Layout

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`
- `game/` — the game itself, static files only
  - `game/src/data.js` — the Reach: sites, finds, and the numbers behind a route
  - `game/src/state.js` — mission logic: physics, scanning, landing, the log, win/lose
  - `game/src/render.js` — canvas drawing: stars, sites, the skiff, HUD, log, star chart
  - `game/src/input.js` — keyboard and mouse
  - `game/src/shots.js` — deterministic screenshot scenes (`?shot=title|flight|landing|log&seed=N`)
  - `game/src/rng.js` — the seeded random stream behind the starfield
- `screenshots/` — real renders of the game in a browser
- `serve.ts` — local static server for play-testing
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=pt730fvh&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
