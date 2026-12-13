# Salt & Signal: Lighthouse Tactics

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/fynix39/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/fynix39/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A turn-based tactics game about six lighthouse keepers relighting a drowned
coast, one beacon at a time, against the wreck-raiders who profit from the dark.

## Play

Serve `game/` with any static HTTP server and open `game/index.html` in a
desktop browser. No build step, no network requests, all art and sound are
generated in code. Add `?seed=N` for a different run, `?auto=1` to watch the
autopilot play the campaign.

- **Click a keeper** — blue tiles are movement range, red corners are weapon
  range right now, pale red is where they could strike after moving.
- **Click a raider** — a damage forecast appears (hit %, damage, crit,
  counterattack, and *why*: kelp cover, high rocks, flooded footing, marks).
  Click **FIRE** or the raider again to commit.
- **1 / 2** arm abilities: Mend Light, Flare Mark, Broadside, Powder Keg,
  Harpoon Pull, Slipstream, Aegis Lamp, Reef Shove, Gull Mark, Gull Strike,
  Riptide, Calm Waters.
- **Tab** cycles keepers, **arrows/WASD + Enter** play by keyboard,
  **E** ends the turn, **M** mutes.

## The campaign

Eight named missions — Gullspit Light, the Kelp Toll, escorting the oil skiff
through Marrow Channel, holding Salt Abbey until the dawn bell, the Ashen
Ford, the Twin Sisters, the Sunken Choir, and Captain Vesskar at Widow's
Crown — with defeat, capture-the-beacon, escort and survive objectives.
The tide turns every round and floods the shallows at high tide; kelp gives
cover, high rocks give range and damage, reinforcements land from the fog.
Keepers earn XP, level up, gain feats, and spend salvage in the refit yard
between missions. The enemy AI hunts kills, uses cover, splashes clusters
and goes for your skiff — the same brain drives the autopilot, which wins
77 of 80 mission/seed combinations in `tools/verify.mjs`.

## Layout

- `game/` — the static game, one job per file under `game/src/`
  (`data`, `board`, `combat`, `ai`, `campaign`, `render`, `hud`, `input`,
  `audio`, `rng`, `main`).
- `main.ts` — Node 22 hand-in: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via the vendored make.fun library.
- `screenshots/` — four real renders staged by the autopilot (`?shot=1..4`).
- `tools/` — headless verification and the CDP screenshot runner.

MIT licensed; see `LICENSE`.
