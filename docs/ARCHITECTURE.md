# Architecture

- `shared/chart.ts`: map data. `shared/types.ts`: the contract.
- `shared/game.ts`: the rules, a deep pure module. Its whole interface:
  - `createGame(players: {id,name}[], seed: number, voyage?: Voyage): GameState` (opaque, JSON-serialisable, holds its own RNG)
  - `applyAction(state, player, action): { ok: true; state } | { ok: false; error: string }` (never mutates; treats action as untrusted)
  - `viewFor(state, player): GameView`
  - `waitingOn(state): PlayerId[]` (who must act now)
- `shared/expansion.ts`: what an expansion may change (`Expansion`, `Twist` hooks, the `Table` they act on). `game.ts` calls the hooks and knows no expansion by name.
- `shared/expansions/`: one file per chart or add-on, and `index.ts`, the registry. A `Voyage` is one chart plus any add-ons. `shared/charting.ts` reads the short chart notation.
- `shared/bot.ts`: `chooseAction(view: GameView): Action`. Bots see only what a player sees.
- `worker/`: one Durable Object per room. Owns seats, tokens, persistence and bot pacing; knows no rules. Another one per visitor (`tableLimit.ts`) allows ten new tables a minute.
- `pages/`: the public site, https://railway-express.pages.dev, on Cloudflare Pages. It serves the built client and passes `/api/*` on to the Worker, which has no address of its own. A table is at `/<code>`.
- `web/`: React client. Renders `RoomView`, sends `ClientMessage`, never decides legality.
- `web/themes/`: one look per chart (`theme.ts` is the contract). During a game the page root carries `data-theme`.
- `web/expansions.ts`: downloads an expansion when a game on it starts, or when its rules are opened. The first load has only the home map and `shared/catalogue.ts`; nothing else in `web/` may import from `shared/expansions/` or `web/themes/` (types aside), or every visitor downloads it. `web/version.ts` reloads the page when a deploy has replaced the files.
- `scripts/maps/`: one file per chart background; run it to redraw the map (`web/homeMap.ts`) after moving or renaming a city.

## Expansions
`shared/withheld.ts` lists the maps, add-ons and pairs that players cannot choose yet. The lobby and the server both go by it.

To add an expansion: add its name and seats to `shared/catalogue.ts`, write its file, and list it in `shared/expansions/index.ts` and `web/expansions.ts`. The tests in `test/expansions` then check its chart and play whole games on it.

## Names in the code
The code keeps the names of the first version of the game: an island is a city, a lane is a route, a lantern is a train, cargo is a train card colour (`copper` is orange, `jet` is black), moon is a locomotive and a commission is a destination ticket. Players only ever see the second set.

## Saved games
`RULES_VERSION` in `shared/state.ts` is stored with every game. Raise it when a saved game could not go on under new rules: the room then returns to its lobby.
