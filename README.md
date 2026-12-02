# VOIDBREAKER

![VOIDBREAKER badge](https://make.fun/badge/best-arcade-game-20261201-2000.svg)
![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/masaji129980-crypto/best-arcade-game-20261201-2000-entry/rank.svg)
![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/masaji129980-crypto/best-arcade-game-20261201-2000-entry/reward.svg)

[make.fun bounty](https://make.fun/bounty/best-arcade-game-20261201-2000)

A complete, original arcade game built for the make.fun "Make the best arcade game"
bounty. Blast the void swarm in a vertical space shooter that runs entirely offline
from static files — no network requests, no libraries, every sprite drawn in code.

## How to play

You pilot the last lantern-ship against the void swarm. Enemies pour in from the
top in waves: orange **drifters** that sway down, pink **darters** that dive at
you, purple **weavers** that strafe and shoot back, and green **bulwarks** — slow,
armoured, firing three-way spreads from wave 3 on.

- **Move:** arrow keys or WASD, or steer with the mouse.
- **Fire:** Space or click. Hold to keep firing.
- **Pause:** P or Esc. **Mute:** M.
- **Power-ups:** falling capsules — **S** shield (absorbs one hit), **R** rapid
  fire, **W** spread shot.
- **Scoring:** kills pay their points times your combo multiplier (up to x5 — every
  6 kills without taking a hit raises it). A kill closer than 190 px pays a +50%
  risk bonus. Clearing a wave pays +100 per wave number.
- **Lives:** 3 ships. A hit costs one ship (or your shield), resets the combo, and
  gives 2 seconds of invulnerability. When the ships are gone, the game-over panel
  shows your final score, the wave you reached, and your best score. Space or
  click restarts instantly.

The HUD shows the score at the top left (with the multiplier under it), the wave
number at the top centre, and your remaining ships at the top right.

## Running it

Serve `game/` with any static HTTP server and open `game/index.html` in desktop
Chrome — for example, from this repository root:

```sh
cd game && python3 -m http.server 8000
```

Then open http://localhost:8000. The game needs no build step and loads nothing
from the network.

## Screenshots

The three screenshots in `screenshots/` are real renders of the game's own code,
staged with `?shot=start|play|end&seed=1`:

1. `1-start.jpg` — title screen with the drifting swarm behind it.
2. `2-play.jpg` — mid-game: score, multiplier, wave number and ships in the HUD.
3. `3-end.jpg` — game over with the final score.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output`
  and writes `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/index.html` — the page; a single full-window canvas.
- `game/src/config.js` — every tuning number, colour and constant.
- `game/src/random.js` — the seeded RNG that makes games repeatable.
- `game/src/input.js` — keyboard and pointer input.
- `game/src/audio.js` — synthesised WebAudio sound effects (no audio files).
- `game/src/world.js` — the rules: ship, bullets, four enemy kinds, power-ups,
  waves, combo multiplier and scoring.
- `game/src/render.js` — drawing only: starfield, ships, enemies, HUD, panels.
- `game/src/shots.js` — the staged screenshot scenes, played by an autopilot.
- `game/src/main.js` — boot and the fixed-step game loop.
- `shots.json` — the three screenshot scenes and their URLs.

## Sounds

All sound effects are synthesised with WebAudio oscillators (laser blips,
explosions, power-up chimes) — there are no audio files to load.
