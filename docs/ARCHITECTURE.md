# Architecture

- `shared/chart.ts`: map data. `shared/types.ts`: the contract.
- `shared/game.ts`: the rules, a deep pure module. Its whole interface:
  - `createGame(players: {id,name}[], seed: number): GameState` (opaque, JSON-serialisable, holds its own RNG)
  - `applyAction(state, player, action): { ok: true; state } | { ok: false; error: string }` (never mutates; treats action as untrusted)
  - `viewFor(state, player): GameView`
  - `waitingOn(state): PlayerId[]` (who must act now)
- `shared/expansion.ts`: what an expansion may change (`Expansion`, `Twist` hooks, the `Table` they act on). `game.ts` calls the hooks and knows no expansion by name.
- `shared/expansions/`: one file per chart or add-on, and `index.ts`, the registry. A `Voyage` is one chart plus any add-ons. `shared/charting.ts` reads the short chart notation.
- `shared/bot.ts`: `chooseAction(view: GameView): Action`. Bots see only what a player sees.
- `worker/`: one Durable Object per room. Owns seats, tokens, persistence and bot pacing; knows no rules.
- `web/`: React client. Renders `RoomView`, sends `ClientMessage`, never decides legality.
- `web/themes/`: one look per chart (`theme.ts` is the contract). The page root carries `data-theme`.

To add an expansion: write its file, list it in `expansions/index.ts` (and `themes/index.ts` for a chart). The tests in `test/expansions` then check its chart and play whole games on it.
