# BUTTON OR BUST — curl & sweep physics, hammer-last 8-end match, take-outs, guards & AI skip

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/mlzl1426/makefun-curling-game/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/mlzl1426/makefun-curling-game/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

An 8-end curling match against an AI skip, seen from above the sheet: house rings,
stones from both teams, a brush trail where your sweepers scrubbed, and the end,
hammer and score always on screen.

## How it plays

- **Call the shot** — `1` GUARD (sit in front of the house), `2` DRAW (curl onto
  the button), `3` TAKE-OUT (blast their shot rock out). The dotted line previews
  the curl path for the turn you picked.
- **Line, weight, turn** — mouse or arrow keys set line and weight; `Q`/`E` flips
  in-turn/out-turn. The weight meter is zoned GUARD / DRAW / TAKE-OUT, and the
  weight you set is the weight you get: stones stop where friction says.
- **Sweep** — hold `S` or the mouse while your stone slides. Sweeping melts a film
  under the stone: it carries farther and curls less, so you can bend the line
  live and drag a draw around a guard. The orange brush trail shows where you swept.
- **Real rules, readable** — 6 stones each per end, non-hammer throws first and
  the hammer throws last; only the team closest to the button scores, one point
  per stone inside the rival's best; blanked ends keep the hammer; hogged stones
  (stopping short of the far hog line untouched) are removed; free guard zone is
  marked on the ice.
- **AI skip** — reads the house every throw: guards its shot rock, draws around
  your guard, takes out your shot stone on hammer weight, with human line/weight
  error that grows under last-stone pressure.

`SPACE` delivers, `M` mutes the granite clicks, `R` restarts the match.

## Structure

- `game/src/config.js` — sheet geometry, teams, tuning
- `game/src/physics.js` — friction, curl, sweeping, collisions, hog rule, aim prediction
- `game/src/ai.js` — the AI skip's shot calling
- `game/src/render.js` — sheet, house, stones, sweepers, brush trail, scoreboard
- `game/src/main.js` — match flow, input, staged screenshot scenes
- `main.ts` — copies `game/` + `screenshots/` out and writes the dossier

Static files only, no network, no build step. Open `game/index.html` in desktop Chrome.
