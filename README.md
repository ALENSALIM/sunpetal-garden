# Sunpetal Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/ALENSALIM/sunpetal-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/ALENSALIM/sunpetal-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

An original 2D gardening game for the make.fun "Make the best gardening game" bounty.
You are **Pip**, a young gardener tending a walled garden through a 28-day growing year.
Plant seeds, keep the soil wet, shoo the Munchbugs, and harvest crops to sell before the
Harvest Festival on Day 28. Earn 500 coins by the festival to win the Gold Spade — then
keep growing endlessly for score.

## How to play

- **Pick a tool, then click a plot:** `1` Seeds, `2` Water, `3` Harvest, `4` Bug net.
- **Plant:** click a crop in the seed list (left) to buy one seed, then click an empty
  plot to plant it. Five original crops on different schedules: Sunpetal (2 days),
  Cloud Carrot (3), Starberry (4), Moonmelon (5), Ember Pumpkin (6).
- **Water:** crops grow overnight only when their plot's moisture is 30 or more.
  Rain waters everything for free; wind dries the soil faster.
- **Harvest:** ripe crops glow and sparkle. Harvest them into the basket — they sell
  automatically at dawn, or at once from the market stall's **Sell now** button.
  A harvested plot leaves rich soil, so the next crop there grows 25% faster.
- **Pests:** Munchbugs creep onto watered plots at night and eat a growth stage if
  left for 2 days. Click one with any tool to shoo it away.
- **Seasons:** Spring, Summer, Autumn and Winter change the garden's palette and
  which crop is loved (loved crops grow a day faster and sell for bonus coins).
- **Sleep:** press **Space** (or the Sleep button) to end the day and see the night
  summary — what grew, what sold, and tomorrow's weather.
- **Keyboard only:** arrow keys move the plot cursor, `Enter` uses the tool on it.
  `H` help, `M` mute.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no external assets: all art is drawn
procedurally on canvas and all sound is synthesized with WebAudio.

## Screenshots

Deterministic renders of the game's own code (`?shot=cover|watering|harvest|autumn&seed=7`):

- `screenshots/1-cover.jpg` — Spring Day 3, the full garden at several growth stages
- `screenshots/2-watering.jpg` — the watering can in hand, droplets on the beds
- `screenshots/3-harvest.jpg` — ripe crops glowing, one flying to the basket
- `screenshots/4-autumn.jpg` — Autumn Day 20, pumpkins ripe, a Munchbug to shoo

## Layout

- `main.ts` — entrypoint: copies `game/` and `screenshots/` to the output
  directory and writes `dossier.json` (Node 22, standard library only)
- `game/index.html` — the page; `game/src/` holds one clear job per file:
  `config.js`, `rng.js`, `state.js`, `crops.js`, `calendar.js`, `render.js`,
  `gardener.js`, `input.js`, `audio.js`, `shots.js`, `main.js`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

License: MIT. See `LICENSE`.
