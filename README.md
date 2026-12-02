# Firefly Crossing — 萤火渡口

[![Firefly Crossing](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000) [![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/lwl2023160440-sudo/firefly-crossing/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000) [![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/lwl2023160440-sudo/firefly-crossing/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

A 2D arcade game: you are a little firefly flying over a night river.
Catch falling stardust, dodge the shadow splashes rising from the water,
and see how many waves you can survive.

## How to play

- **Move** — mouse, WASD or arrow keys.
- **Dash** — Space or click: a short burst of speed with 0.4s of invincibility.
  Dashing *through* a shadow splash destroys it for +25 points.
- **Catch stardust** — 10 points each, golden stardust 50. Chain catches to
  raise the combo multiplier up to **x4**. Missing a stardust costs nothing.
- **Shadow splashes** — touching one costs a life. You have 3 lives.
- **Waves** — every 25 catches raises the wave; speed and density rise with
  it. Every 5th wave brings a **meteor shower**: heavy stardust rain, no
  shadows.
- **P** pause, **M** mute, **R** restart after game over.

## Run it locally

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests: plain static files under `game/`,
all art drawn on canvas and all sound synthesised with WebAudio.

## Screenshots

The three screenshots in `screenshots/` are real renders of the game,
staged deterministically with `?shot=start|play|end&seed=1` (see `shots.json`).

## Entry

`main.ts` copies `game/` and `screenshots/` to `/output` (or
`$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the vendored
`vendor/makefun-game.ts` library.

MIT licensed — see `LICENSE`.
