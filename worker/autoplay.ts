import { chooseAction } from "../shared/bot.ts";
import { applyAction, viewFor, type GameState } from "../shared/game.ts";
import type { Action, GameView, PlayerId } from "../shared/types.ts";

/** Plays one action for `player`. Null only if the rules reject every action the view offers. */
export function autoplay(state: GameState, player: PlayerId): GameState | null {
  const view = viewFor(state, player);
  for (const next of candidates(view)) {
    try {
      const result = applyAction(state, player, next());
      if (result.ok) return result.state;
      console.error("autoplay: action rejected:", result.error);
    } catch (error) {
      console.error("autoplay: action threw", error);
    }
  }
  return null;
}

/** The bot's own choice first, then everything the view says is legal. */
function* candidates(view: GameView): Generator<() => Action> {
  yield () => chooseAction(view);
  if (view.offer) {
    const ids = view.offer.commissions.map((c) => c.id);
    const min = view.offer.min;
    yield () => ({ type: "keep", commissions: ids.slice(0, min) });
    yield () => ({ type: "keep", commissions: ids });
  }
  for (const { id } of view.legal.choices) yield () => ({ type: "choose", id });
  for (const [lane, options] of Object.entries(view.legal.light)) {
    for (const { cargo, with: variant } of options) yield () => ({ type: "light", lane, cargo, ...(variant !== undefined && { with: variant }) });
  }
  for (const card of view.legal.sweep) yield () => ({ type: "sweep", card });
  if (view.legal.blind) yield () => ({ type: "blind" });
  if (view.legal.commissions) yield () => ({ type: "commissions" });
  if (view.legal.pass) yield () => ({ type: "pass" });
}
