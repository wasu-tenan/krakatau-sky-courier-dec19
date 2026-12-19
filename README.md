# Krakatau Sky Courier — 18 rings · 12 named isles · 6 airfields · 4 sorties

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/wasu-tenan/krakatau-sky-courier-dec19/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/wasu-tenan/krakatau-sky-courier-dec19/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

Sinta Prameswari flies the Kencana K-9 courier **PK-KSC** over the Sunda Strait:
thread **18 glowing rings** between **12 named isles** — Anak Krakatau (813 m,
ash plume and lava-lit crater), Pulau Sebesi (844 m), Pulau Rakata, Pulau
Sertung, Pulau Panjang, Pulau Sebuku, Pulau Tempurung, Pulau Umang, Pulau Deli,
Pulau Tinjil, Pulau Legundi and Pulau Panjurit — then grease the landing at one
of **6 lit airfields** (Anyer Strip 09 · 920 m, Labuan Field 18 · 840 m, Sebesi
Grass 27 · 610 m, Kalianda Port 04 · 1050 m, Tanjung Lesung 31 · 780 m, Merak
Harbour 22 · 990 m).

## The 4 sorties

1. **Dawn Courier** — all 18 rings at sunrise, land at Anyer Strip 09. Wind 6 kt, 210 L fuel, par 7:00.
2. **Volcano Survey** — photograph Anak Krakatau inside 900 m above 700 m, clear 10 rings, land anywhere. Wind 11 kt, 170 L.
3. **Storm Mail Run** — 12 rings in rain with a 24 kt crosswind and the mail sacks aboard. 190 L, par 6:30.
4. **Night Landing** — 6 lit rings after dark, then the runway lights of Labuan Field 18. 150 L, par 5:30.

## Flying the K-9

- **Mouse or WASD / arrow keys** — bank and pitch (turn rate follows bank and airspeed)
- **Shift / Ctrl** (or `+` / `-`) — throttle; full throttle burns about 0.55 L/s of the 210 L tank
- **Space** — wheel brakes / speed brake · **F** — flaps 0°/10°/20° (stall drops from 52 kt)
- **G** — landing gear (belly landings bend the aeroplane) · **C** — chase / cockpit camera
- **P** pause · **R** restart sortie · **M** mute the synthesised engine and slipstream

The panel carries **6 lit instruments** — airspeed, altimeter, heading,
vertical speed, fuel and RPM — and the HUD always shows altitude (ft), speed
(kt) and heading (°), rings cleared, fuel, score and time, plus a Sunda Strait
chart minimap with every isle, airfield and ring. Stall warning, wind drift,
terrain collision, ditching, hard-arrival and landing-score judgement
(alignment, touchdown speed and sink rate) are all modelled.

## Layout

- `game/index.html` + `game/src/` — the playable game, static files, no network, no build step
  - `config.js` — the named world: 12 isles, 6 airfields, 18 rings, 4 sorties
  - `flight-model.js` — throttle, bank, stall, fuel, wind, rings, landing judgement
  - `render-world.js` — sky, strait, named isles, runways, ring course
  - `render-aircraft.js` — chase-view K-9, 6 instruments, HUD, chart minimap
  - `audio.js` — WebAudio engine, slipstream and chimes, synthesised
  - `main.js` — game loop, controls, sortie board, finish screen, screenshot poses
- `screenshots/` — 4 real renders of the game's own code (cover, ring course, night finals, sortie board)
- `main.ts` — Node 22 hand-in: copies `game/` + `screenshots/` to the output and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit library, copied unchanged

Serve `game/` with any static server and open `index.html` in desktop Chrome.
Hand in locally with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

Density: 18 rings · 12 named isles · 6 airfields · 4 sorties · 6 lit instruments · 210 L fuel.
