[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/HeyRdzy/space-game-entry/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/HeyRdzy/space-game-entry/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

# EMBERLIGHT SURVEY — Chart the Kestrel Reach

You are Rook, pilot of the survey skiff **SSV Emberlight**, under contract to
the Meridian Chart Office. Three star systems, one long survey: fly, scan,
harvest, survive. Radio dispatcher **Ilya Voss** talks you through it;
stationmasters **Okafor** (Port Meridian) and **Sen** (Lantern Anchorage)
sell fuel and repairs. A discovery can change the whole route: scan the Pale
Anomaly and the Long Door wormhole opens, cutting the long burn to the Far
Beacon down to forty seconds — if you dare.

## How to play

Serve it locally and open it in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

Pick a mode on the title screen (keys 1–3, or click a mode card), then fly.

### Controls

- **W** thrust · **A / D** steer · **S** brake
- **E** scan the nearest site (hold position — a scan takes 3 seconds)
- **F** harvest a site, or dock at a station when close to one
- **G** cross the wormhole (only near its gate, once the Long Door is open)
- **P** pause · **M** mute · **Space** confirm / launch · **Esc** undock
- **Mouse:** click any site to lock the autopilot onto it

### The loop

Thrust burns fuel. Fuel is bought at stations for credits. Credits come from
selling cargo. A far system is a bet: burn 30 fuel to reach Vireo Deep, or
stay near Port Meridian and harvest safe Ferrum. The Sol clock runs — Survey
ends after 12 sols. Scanning a site reveals its true richness: a "poor" rock
can hide a relic bed, so the next move changes after every scan. Going
further pays: outer sites hold Relic shards and Data cores worth five times
inner cargo.

## What is in the game

1. **14 named sites in 3 star systems** — Kestrel Reach (5), Vireo Deep (5), Pale Belt (4)
2. **6 resources** — Helium-3, Ferrum, Ice, Xenoflora, Relic shards, Data cores, each with its own price
3. **24 named discoveries**, each with log text and a gameplay effect (richer yields, credits, fuel, the wormhole)
4. **6 contracts** — First Light, Ferrum Run, Pale Anomaly, Far Beacon, Relic Haul, Chart Complete — plus dispatch radio
5. **3 modes** — Survey (12-sol free chart), Contract Run (6 contracts in order), Rush (6-minute timed score run)
6. **9 hazard and event types** — 2 asteroid belts, solar flares, pirate cache, comet pass, fuel scarcity, hull breach, derelict rescue, wormhole, beacon race
7. **2 stations** with dock, sell, refuel and repair — Port Meridian and Lantern Anchorage
8. **1 wormhole shortcut** — the Long Door, gated behind scanning the Pale Anomaly
9. **Autosave + best score**, kept in the browser between runs
10. **Synthesized WebAudio sound** — thrust hum, scan ping, discovery chime; no audio files, no network
11. **Keyboard + mouse play** — click any site and the autopilot flies you there
12. **Scope strip minimap** — the whole Reach along the bottom of the screen, with your ship in amber

## Files

- `game/index.html` — page shell (canvas + status line)
- `game/src/main.js` — boot, loop, screens, shot staging
- `game/src/config.js` — tuning numbers + palette
- `game/src/random.js` — seeded RNG
- `game/src/galaxy.js` — systems, sites, discoveries, contracts, radio
- `game/src/ship.js` — thrust / drift / fuel physics
- `game/src/world.js` — state, step, scan / harvest / dock, contracts, events
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — WebAudio bleeps (no files)
- `game/src/render.js` — starfield, planets, ship, particles, banners
- `game/src/hud.js` — top bar, cargo panel, contracts panel, log, scope strip
- `game/src/shots.js` — staged screenshot scenes (autopilot plays real rules)
- `main.ts` — hand-in program (copies game + screenshots, writes dossier.json)
- `serve.ts` — local static server
- `test-world.mjs` — headless logic tests (27 checks)
- `test-browser.mjs` — real-Chrome playtests (6 checks)

## Verification

- `node test-world.mjs` — 27/27 PASS (thrust, scan, harvest, autopilot, dock, contracts, wormhole, save/load)
- `node test-browser.mjs` — 6/6 PASS in headless Chromium (title, launch, thrust, pause, zero JS errors)
- `MAKEFUN_OUTPUT_DIR=/tmp/out1 node main.ts` and a second run to `/tmp/out2` — byte-identical
- No network: the game loads only relative local files (plus a `data:` favicon)

## Screenshots

Real renders of the game's own code in headless Chromium, 1280×720:

1. `01-cover.jpg` — mid-map: ship near Thale, HUD full, cargo + contracts + log visible
2. `02-scan.jpg` — scan ring on Brume + discovery banner "STORM EYE OF BRUME"
3. `03-far.jpg` — Pale Belt: Far Beacon + Pale Anomaly + the open Long Door
4. `04-end.jpg` — contract-complete summary panel (all 6 contracts ticked)
