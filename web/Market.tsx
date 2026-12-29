import { HOME } from "../shared/catalogue.ts";
import type { Action, Card, GameView } from "../shared/types.ts";
import { definitionOf } from "./expansions.ts";
import { cardName, CardShape } from "./symbols.tsx";
import { count } from "./words.ts";

export function Market({ game, live, act }: { game: GameView; live: boolean; act: (action: Action) => void }) {
  const { market, legal, drawn } = game;
  const plain = game.voyage.chart !== HOME && (definitionOf(game.voyage.chart).tuning?.moonPlain ?? false);
  const takeText = (card: Card) => (card === "moon" && !plain ? "Take this locomotive as your only card" : `Take this ${cardName(card)} card`);
  const hint = drawn
    ? `Draw your second card.${plain ? "" : " A face-up locomotive cannot be the second."}`
    : legal.take.length > 0 ? `Draw two cards.${plain ? "" : " A face-up locomotive counts as both."}` : "";

  /** Unavailable buttons stay focusable, so that the keyboard keeps its place while a draw is answered. */
  const button = (allowed: boolean, action: Action) => ({
    type: "button" as const, "aria-disabled": !live || !allowed, onClick: () => { if (live && allowed) act(action); },
  });

  return (
    <section className="market" aria-labelledby="market-title">
      <h2 id="market-title">Train cards</h2>
      <div className="market-cards">
        {market.map((card, i) => (
          <button key={i} className={`tag tag-${card}`} title={takeText(card)} aria-label={takeText(card)}
            {...button(legal.take.includes(card), { type: "take", card })}>
            <CardShape card={card} size={30} />
            <span className="tag-name">{cardName(card)}</span>
          </button>
        ))}
        {market.length === 0 && <p className="hint">No cards are face up.</p>}
      </div>
      <p className="market-hint">{hint}</p>
      <div className="market-actions">
        <button className="btn" {...button(legal.blind, { type: "blind" })}>
          Draw from the deck <small>{count(game.deck, "card")}</small>
        </button>
        <button className="btn" {...button(legal.commissions, { type: "commissions" })}>
          Draw tickets <small>{game.commissionPile} left</small>
        </button>
        {legal.pass && <button className="btn btn-primary" {...button(true, { type: "pass" })}>Pass</button>}
      </div>
    </section>
  );
}
