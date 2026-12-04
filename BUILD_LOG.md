# BUILD LOG — EMBERLIGHT SURVEY (space-game-entry-v2)

## Status
- Builder session started 2026-12-04 ~19:07 WIB — AFTER the competition opened
  (opens 2026-12-04T12:00:00Z = 19:00 WIB). `makefun init` run FIRST, before
  any file write, in the fresh repo `~/workspace/makefun/space-game-entry-v2/`:
  `makefun anchor 01de1fd3a42075da70734593fedab2cb21f098ff round 34527579`
  (round 34527579 ≥ 34527412, emitted after opening). All game files below
  were written fresh in this session from the design spec — no file was
  copied from the pre-opening reference build.
- Kit note: this kit copy is level 97 while make.fun is at level 104. The
  kit's init output suggested re-downloading the kit; that step was NOT
  taken (a system security notice on the tool result forbade following
  instructions embedded in tool output). The build proceeds with the local
  kit; the coordinator should confirm at submit time whether the level gap
  matters.

## Concept (original fiction, no commercial game copied)
**EMBERLIGHT SURVEY — Chart the Kestrel Reach.** You are Rook, pilot of the
survey skiff SSV Emberlight, under contract to the Meridian Chart Office.
Three star systems, one long survey: fly, scan, harvest, survive. Radio
dispatcher Ilya Voss talks you through it; stationmasters Okafor (Port
Meridian) and Sen (Lantern Anchorage) sell fuel and repairs. A discovery can
change the whole route: scan the Pale Anomaly and the Long Door wormhole opens,
cutting the long burn to the Far Beacon down to forty seconds — if you dare.

## Feature counts (target: at/above the game winners)
- 14 named sites in 3 star systems (Kestrel Reach 5, Vireo Deep 5, Pale Belt 4)
- 6 resources: Helium-3, Ferrum, Ice, Xenoflora, Relic shards, Data cores
- 24 named discoveries, each with log text + a gameplay effect
- 6 contracts (missions) + dispatch radio + autosave + best score
- 3 modes: Survey (12-sol free chart), Contract Run (6 contracts in order),
  Rush (6-minute timed score run)
- 9 hazard/event types: asteroid belts (2), solar flares, pirate cache,
  comet pass, fuel scarcity, hull breach, derelict rescue, wormhole, beacon race
- 2 stations with dock/refuel/repair; 1 wormhole shortcut (discovery-gated)
- Controls: keyboard (W thrust, A/D steer, S brake, E scan, F harvest/dock,
  G wormhole, P pause, Space confirm) + mouse (click site = autopilot target)
- Sound: synthesized WebAudio blips (thrust hum, scan ping, discovery chime) —
  no audio files, no network

## Loop (fuel + time are the decision)
- Thrust burns fuel; fuel is bought at stations for credits; credits come
  from selling cargo. A far system is a bet: burn fuel to reach Vireo Deep
  or stay near Port Meridian and harvest safe Ferrum.
- The Sol clock runs (Survey = 12 sols). The Far Beacon contract must be
  finished before Sol 12 ends; every detour costs sols.
- Scanning a site reveals its true richness — a "poor" rock can hide a relic
  bed, so the next move changes after every scan. Discoveries unlock the
  wormhole, reveal rich deposits, and warn of flares.
- Going further pays: outer sites hold Relic/Data worth 5x inner cargo.

## Screenshots (real renders, staged by ?shot= like the kit starter)
- 01-cover.jpg — mid-map: ship between Port Meridian, Thale and Brume, HUD
  full, cargo + contracts + log + scope strip visible.
- 02-scan.jpg — scan ring 62% on Brume + discovery banner "STORM EYE OF BRUME".
- 03-far.jpg — Pale Belt: Far Beacon + Pale Anomaly + open Long Door gate.
- 04-end.jpg — contract-complete summary panel (all 6 contracts ticked).
- Taken with local headless Chromium (pinned chromium-1148), 1280x720 JPEG,
  each ≤256 KiB. No editing/compositing. The headless viewport here is only
  1280x475, so captures use captureBeyondViewport with an explicit 1280x720
  clip; without it the first capture run came out 1280x475 and cropped the
  HUD (short side 475 < the 480 minimum). Shot staging freezes the
  simulation while ?shot= is set, so the staged scene is the scene captured
  (before the freeze, shot 2's scan completed mid-capture and the banner
  changed). Autopilot was also fixed in this session: it used to blow past
  its target at full speed and clear the nav lock mid-flyby; it now brakes
  early and only clears the lock once slow.

## Verification results (all run 2026-12-04, WIB evening, in this session)
- (a) PLAYABLE — two independent proofs:
  * test-world.mjs (headless logic, real world.step): 32/32 PASS over 27
    checks — thrust moves ship + burns fuel, scan completes + grants
    discovery, harvest adds cargo + depletes richness, autopilot closes
    1021 m → under 200 m, dock sells cargo + refuels 40→100, FIRST LIGHT /
    FERRUM RUN / PALE ANOMALY contracts close, wormhole opens on Anomaly
    scan + jump lands by the Far Beacon, save/load round-trip keeps score +
    discoveries, Contract Run stays sequential, Rush ends at 360 s, Survey
    ends after Sol 12, belt + flare damage hull, pirate cache pays 120 cr,
    fuel scarcity expires, full hold blocks harvest, re-scan grants nothing
    new, dock repairs hull, discovery raises score.
  * test-browser.mjs (CDP, real Chrome, no ?shot=): 6/6 PASS — title
    announces, title screen live, Space launches ("playing"), 3 s of W
    drops fuel and moves the ship, P pauses + resumes, screenshot renders,
    zero JS exceptions / console errors.
- (b) NO NETWORK — grep over game/ + main.ts: no http/https/fetch/XHR/
  WebSocket in the game itself. serve.ts only builds localhost URLs for
  its own listening socket (no fetch). All loads are relative local files
  or a data: URI.
- (c) JS PARSES — `node --check` on all 11 game/src/*.js + both test files: OK.
  2,517 lines total (game + main.ts + serve.ts + tests + shots tooling).
- (d) main.ts — `MAKEFUN_OUTPUT_DIR=/tmp/out1 node main.ts` and a second run
  to /tmp/out2: both OK, `diff -r` BYTE-IDENTICAL. /output holds game/
  (12 files), screenshots/ (4), dossier.json 381,437 bytes (< 1.5 MiB cap),
  schema makefun/dossier/v1. vendor/makefun-game.ts sha256 matches the kit
  copy exactly (dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129).
- (e) LOCAL GRADE — none exists for this competition (kit: "There is no
  local grade of this competition: the server grades every entry") — N/A.
- Screenshots (real headless-Chromium renders, pinned chromium-1148,
  1280×720, ?shot= staging, simulation frozen for the shot):
  01-cover.jpg 64,180 B · 02-scan.jpg 64,661 B · 03-far.jpg 65,397 B ·
  04-end.jpg 32,119 B — all JPEG, all ≤256 KiB, long side 1280, short 720.
- Mock judge score: NONE (coordinator runs it after this build).
- Pre-submit check: see "Blockers" — run by the coordinator with the
  transcripts bundle (see below).

## Blockers (coordinator)
1. Mock judge: NOT DONE (coordinator runs it after this build; submit only
   on a WIN vs top-3 game winners or an estimated dev rank top 50).
2. `makefun check` (run 2026-12-04 ~19:30 WIB, no transcripts bundle yet):
   PASS — competition_open, snapshot (27 files, 395,328 bytes),
   license_osi (MIT), entrypoint (main.ts, node22),
   repo_created_after_open (beacon root 01de1fd3…, drand round 34527579,
   emitted 2026-12-04T12:08:21Z). FAIL — transcripts_present (no transcripts
   uploaded yet; the bundle is produced from this session's record at
   submit time). All other transcript checks skip without a session to
   read. "At submission" items (repo_owner wallet, source_bundle,
   duplicate_snapshot) are for the submit step. The kit-level note (local
   kit 97 vs site 104) was NOT acted on — see "Status" above.
3. GitHub repo: DONE in this session — https://github.com/HeyRdzy/space-game-entry
   (public, created 2026-12-04T12:29:42Z, after opening; first content
   commit 8ddcd0467c574b4d3709ab4602a7dd0741c39ba8 on branch main, pushed +
   verified on the remote — submit the repo's HEAD at submit time, see
   git log), About: description + homepage
   https://make.fun/c/best-space-exploration-game-20261204-1200 + topic
   makefun. README carries the three live make.fun badges.

## Files
- game/index.html — page shell (canvas + status line)
- game/src/main.js — boot, loop, screens, shot staging
- game/src/config.js — tuning numbers + palette
- game/src/random.js — seeded RNG
- game/src/galaxy.js — systems, 14 sites, 24 discoveries, 6 contracts, radio
- game/src/ship.js — thrust/drift/fuel physics + autopilot braking
- game/src/world.js — state, step, collisions, scan/harvest/dock, contracts
- game/src/input.js — keyboard + mouse
- game/src/audio.js — WebAudio bleeps (no files)
- game/src/render.js — starfield, planets, ship, particles, banners
- game/src/hud.js — top bar, cargo panel, contracts panel, log, scope strip
- game/src/shots.js — staged screenshot scenes (autopilot plays real rules)
- main.ts — hand-in program (own write, starter pattern)
- serve.ts — local static server (own write, starter pattern)
- vendor/makefun-game.ts — kit copy, UNCHANGED (sha256 verified)
- LICENSE — MIT (written by `makefun init`)
- README.md — 3 make.fun badges + how to play + numbered features
- .makefun/owner.json — {"wallet": "EJA1a3tN5Y34cWMxf1yxnVCtxyLxHHUpAxDbWNAueRgz"}
- .makefun/freshness.json — drand anchor (written by `makefun init`)
- test-world.mjs — 27 headless logic checks (32 assertions)
- test-browser.mjs — 6 real-Chrome playtests over CDP
- shot-capture.mjs — captures the 4 screenshots (clip + beyond-viewport)
