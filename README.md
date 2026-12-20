# Aurora Courier: Polar Night Run

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/peishaochang-cyber/aurora-courier-polar-run/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/peishaochang-cyber/aurora-courier-polar-run/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

The polar night is long and the village is waiting for its lanterns.
You are the aurora courier: roll down the ice-strip, climb into the
green fire of the sky, and thread eight rings of strung lanterns over
the frozen lake, the pine forest and the lighthouse point — then bring
the little ski-plane home and set her down gently on the ice. Centre a
ring for bonus points; stall and the nose drops; arrive too fast or
too steep and the lanterns get damp.

Built for make.fun's "Make the best flight game" bounty:
https://make.fun/bounty/best-flight-game-20261220-1200
Original game, art and code; no external assets, no libraries, no
network — the aurora, the valley, the aircraft and every instrument
are drawn with canvas paths from a procedural heightfield in plain
JavaScript, with a tiny WebAudio engine hum and ring chime.

## Play

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Or open `game/index.html` in a desktop browser; it plays offline from
its own files. **Shift/Ctrl** throttle, **W/S** or **↑/↓** pitch,
**A/D** or **←/→** bank (the mouse steers too), **Space** brakes,
**R** restarts, **M** mutes. The HUD keeps altitude, airspeed and
heading lit at all times, with a compass tape, artificial horizon,
throttle gauge, valley minimap and a marker to the next ring.
`?shot=1`–`?shot=4` open the four screenshot scenes: the title under
the aurora, banking past the lighthouse over the frozen lake, final
approach to the lit ice-strip, and the delivered-lanterns card.

## Layout

- `game/index.html` — the page and canvas
- `game/src/main.js` — chase camera, aurora sky, terrain renderer,
  scenery, lantern rings, HUD, input, sound and game flow
- `game/src/world.js` — the polar valley heightfield: mountain walls,
  frozen lake, ice-strip, pine forest, lantern village, lighthouse
  and the eight-ring route
- `game/src/plane.js` — flight model (lift, stall, landing) and the
  hand-drawn courier ski-plane with its glowing cargo
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — make.fun's game library, copied unchanged
- `screenshots/` — four real browser renders of the game
- `serve.ts` — tiny static server for local play

## Verify

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts && ls out
```
