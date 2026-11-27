# Gobble Run — A Thanksgiving Escape

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/memelljk/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/memelljk/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

A turkey escapes Thanksgiving dinner in a 2D canvas runner — no
libraries, no network, no external assets. Everything is drawn and
sounded in code.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and
visit http://localhost:8080). Run from the farmyard through the barn
to the kitchen and reach the forest gate at 1000 m to escape.

- **← → / A D** — move, **↑ / Space / W** — jump, **Shift** — sprint,
  **H** — hide in a haystack, **R** — restart, **M** — mute.
- The farmer chases from behind: he patrols, searches the haystacks
  when you hide, chases when he spots you, and lunges when he is
  close. Stumble on a fence, bale, crate, oven, trap or carving knife
  and he closes in — three lives.
- Grab corn (+25) and feathers (speed boost). Stage bonuses at the
  barn and the kitchen; +500 for escaping.

## Shots

Deterministic scenes for screenshots: `?shot=start|play|end|caught&seed=N`
renders that moment with no input. See `shots.json`. The `end` scene
is the escape (YOU ESCAPED!) and `caught` is the farmer catching the
turkey — both end screens are real game states, not mock-ups.

## Build

`MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and
`screenshots/` to `out/` and writes `out/dossier.json`. Run it twice:
the output is byte-identical.

## Files

- `game/src/config.js` — canvas, stages, tuning, palette
- `game/src/random.js` — seeded RNG
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesised WebAudio effects
- `game/src/turkey.js` — the turkey (move, jump, lives)
- `game/src/farmer.js` — the farmer AI (patrol/search/chase/corner)
- `game/src/world.js` — the scrolling world, spawning, collisions
- `game/src/render.js` — all canvas drawing + screens
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — loop, screen state machine, `?shot=` mode
- `playtest.mjs` — headless playtest (Chrome for Testing + CDP)

## License

MIT — see `LICENSE`.
