# Architecture

- `shared/chart.ts`: map data. `shared/types.ts`: the contract.
- `shared/game.ts`: the rules, a deep pure module. Its whole interface:
  - `createGame(players: {id,name}[], seed: number): GameState` (opaque, JSON-serialisable, holds its own RNG)
  - `applyAction(state, player, action): { ok: true; state } | { ok: false; error: string }` (never mutates; treats action as untrusted)
  - `viewFor(state, player): GameView`
  - `waitingOn(state): PlayerId[]` (who must act now)
- `shared/bot.ts`: `chooseAction(view: GameView): Action`. Bots see only what a player sees.
- `worker/`: one Durable Object per room. Owns seats, tokens, persistence and bot pacing; knows no rules.
- `web/`: React client. Renders `RoomView`, sends `ClientMessage`, never decides legality.
- `scripts/maps/`: one file per chart background; run it to redraw the map (`web/homeMap.ts`) after moving or renaming a city.
