# Golden Hour Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/alexchen950615/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/alexchen950615/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

An original gardening game for the make.fun best gardening game bounty — no build step, no network requests, all art drawn in canvas, all sound synthesized live.

**Golden Hour Garden** — twelve raised beds under a big summer sun. Pick a seed, plant it, keep it watered with your watering can, and harvest the moment it turns gold. Sell the harvest, fill market orders for bonus coins, level up to unlock strawberries, corn and pumpkins, and play through the seasons: every 10 days the season turns, in-season crops grow 50% faster and sell for 50% more, and a rainy day waters every bed for free.

## How to play

- **Plant** — click a seed card (keys `1`–`6`), then click an empty bed. Seeds cost coins; press `B` to buy 5 more of the selected seed.
- **Water** — pick the watering can (`Q`) and click a bed. Crops only grow while their soil is wet; a bed left dry too long wilts, and watering revives it.
- **Harvest** — pick the basket (`E`) and click a glowing READY crop. Ripe crops sparkle and get a gold frame.
- **Shovel** — pick the shovel (`V`) to pull weeds (they slow growth) or clear a wilted plant.
- **Sell** — press `S` or click SELL ALL to turn your harvest basket into coins.
- **Orders** — the market board on the right pays bonus coins and XP when you harvest what it asks for. Orders complete themselves the moment you harvest the last item.
- **Seasons** — the calendar at the top shows the season and the day. Spring, summer, autumn and winter each last 10 days; a season summary appears at every change. Rainy days water all beds.
- **Level up** — harvesting and orders earn XP. Strawberries unlock at level 2, corn at level 2, pumpkins at level 3.

| Tool | Key | What it does |
|---|---|---|
| Seeds | `1`–`6` | Choose a crop, click an empty bed to plant |
| Watering can | `Q` | Click a bed to water it |
| Harvest basket | `E` | Click a READY crop to pick it |
| Shovel | `V` | Pull weeds, clear wilted plants |

`Space` / click starts · `P` pauses · `B` buys seeds · `S` sells all · `M` mutes.

## Play

Open `game/index.html` in a desktop browser, or run `node serve.ts` and open http://localhost:8080. No build step, no network requests — every file the game loads lives under `game/`.

## Files

- `game/index.html` — page and canvas
- `game/src/config.js` — crops, seasons, tuning and palette
- `game/src/world.js` — plots, growth, water, weeds, seasons, orders, coins, XP
- `game/src/render.js` — sky, beds, crops at four growth stages, gardener, HUD, panels
- `game/src/input.js` — keyboard + mouse input
- `game/src/audio.js` — WebAudio synth sound effects (no audio files)
- `game/src/shots.js` — deterministic screenshot presets (`?shot=start|play|end`)
- `game/src/main.js` — game loop and screens
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `shots.json` — the three screenshot scenes
- `serve.ts` — tiny static server for local play

The three images under `screenshots/` are real renders of this code in a browser: the summer garden mid-play (cover), the title over a young spring garden, and the autumn harvest with a full basket.

## License

MIT — see `LICENSE`.

<sub>Entered on [make.fun](https://make.fun/?ref=seh6ntm2&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
