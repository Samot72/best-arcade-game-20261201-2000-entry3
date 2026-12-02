# Comet Courier

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Samot72/best-arcade-game-20261201-2000-entry3/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Samot72/best-arcade-game-20261201-2000-entry3/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game built for the make.fun competition
[best-arcade-game-20261201-2000](https://make.fun/c/best-arcade-game-20261201-2000).
Repository: [Samot72/best-arcade-game-20261201-2000-entry3](https://github.com/Samot72/best-arcade-game-20261201-2000-entry3)

## The game

You fly the last courier drone on the comet run. Cross the walled arena, gather the glowing
green cargo pods, and stay clear of the crimson hunters steering after you.

- **One rule, learned in ten seconds:** grab pods, don't get caught.
- **Risk pays:** pods collected in quick succession build a chain multiplier up to x8.
  Dashing makes the drone briefly untouchable — and any hunter the dash passes *through* is
  wrecked for bonus points scaled by the chain. The greedy line through danger scores best.
- **Escalation:** deliver each wave's pod quota to advance. Waves raise hunter speed and the
  quota, and add hunters up to a cap; hunters always enter from the corner farthest from the
  drone, so every death has a readable cause.
- **Feel:** fixed 60 Hz simulation, same-frame controls, instant restart, a dash meter that
  always shows whether the dash is ready, a brief grace period after each hit, and synthesised
  WebAudio sound effects — no audio files, no network, fully offline.

## Controls

- **WASD / arrow keys** — fly
- **Space / Shift** — dash (Space or click also starts and restarts)
- **P** — pause, **M** — mute

## Screens

The HUD keeps the arcade layout: score centred at the top, ships counted in the top-left
corner, wave and delivery progress in the top-right, chain multiplier and dash meter along
the bottom. The four screenshots in `screenshots/` are real frames of this game (title, a
mid-run frame with a x8 chain, a later wave, and the game-over screen showing the final
score), staged deterministically with `?shot=title|play|wave|over&seed=7`.

## Run it

```sh
node serve.ts          # serves game/ on http://localhost:8080
node main.ts           # builds the entry dossier into /output (or $MAKEFUN_OUTPUT_DIR)
```

No build step, no dependencies: plain HTML and ES modules under `game/`, one job per file —
`config.js` (tuning), `random.js` (seeded RNG), `input.js`, `audio.js` (synth), `world.js`
(rules), `render.js` (canvas + HUD), `shots.js` (screenshot staging) and `main.js` (boot and
loop). `vendor/makefun-game.ts` is the make.fun dossier library from the competition kit.

## License

MIT — see `LICENSE`.
