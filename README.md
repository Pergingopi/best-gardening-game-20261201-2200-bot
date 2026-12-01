# Sunpetal Hollow

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/pergingopi/best-gardening-game-20261201-2200-bot/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/pergingopi/best-gardening-game-20261201-2200-bot/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Sunpetal Hollow** is a complete, original 2D gardening game that runs entirely
offline in a desktop browser. You inherit eight beds in a sunny hollow and one
Verdant Season — 28 days — to turn seeds into coins. Plant Ember Radishes that
pay off in two days or Hollow Pumpkins that take a whole week; keep the soil
moist with your watering can, pull the weeds that sprout overnight, and mind the
weather, because rain waters every bed for free while sun dries the soil fast.
Market days pay +20%, and the Harvest Festival on Day 28 crowns the gardener
who earned the most. All art is drawn on canvas in the game's own palette and
all sounds are synthesized live with WebAudio; no libraries, no network requests.

## How it plays

- Pick a seed (click it, or keys 1–6), then click a bed to plant.
- Water with the can (W). A bed only grows while its soil stays moist.
- Harvest ripe beds with the basket (E) and earn coins.
- Pull weeds and till tired soil with the trowel (T).
- Buy more seeds with the + buttons. The can holds 6 pours; refill it at the
  pond (R) — it never runs dry there.
- End the day (Enter) to grow the garden and read the morning report.
- Reach 300 coins by Day 28 for the Master Gardener title.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Keyboard and mouse:
1–6 pick seeds, Q/W/E/T pick tools, R refills the can, Enter ends the day,
P pauses, H shows help, M mutes.

## Layout

- `game/index.html` — page shell; `game/styles.css` — page chrome
- `game/src/main.js` — bootstrap and game loop
- `game/src/state.js` — game state and every rule that changes it
- `game/src/crops.js` — the six original crops and growth maths
- `game/src/weather.js` — the 28-day season calendar and weather
- `game/src/render.js` — every pixel: beds, plants, HUD, overlays
- `game/src/input.js` — mouse and keyboard input
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/shots.js` — deterministic screenshot states (`?shot=…`)
- `game/src/random.js` — seeded random stream
- `main.ts` — hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`)
- `serve.ts` — tiny static server for local play-testing

## Screenshots

`screenshots/` holds four real renders of the game's own code in headless
Chromium, taken deterministically with `node tools/take-shots.mjs`:

1. `01-title.jpg` — the title screen over a day-1 garden
2. `02-day-planting.jpg` — Day 6 planting, beds at every growth stage
3. `03-watering-growth.jpg` — Day 14, watering a thirsty bed on market day
4. `04-harvest-season.jpg` — Day 26, ripe beds and a full harvest basket

---

<sub>Entered on [make.fun](https://make.fun/?ref=pergingopi&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
