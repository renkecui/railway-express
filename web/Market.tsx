import type { Action, Card, GameView } from "../shared/types.ts";
import { chartExpansion } from "../shared/expansions/index.ts";
import { cardName, CardShape } from "./symbols.tsx";

export function Market({ game, live, act }: { game: GameView; live: boolean; act: (action: Action) => void }) {
  const { market, legal, drawn } = game;
  const plain = chartExpansion(game.voyage.chart)?.tuning?.moonPlain ?? false;
  const takeText = (card: Card) => (card === "moon" && !plain ? "Take this locomotive as your only card" : `Take this ${cardName(card)} card`);
  const hint = drawn
    ? `Draw your second card.${plain ? "" : " A face-up locomotive cannot be the second."}`
    : legal.take.length > 0 ? `Draw two cards.${plain ? "" : " A face-up locomotive counts as both."}` : "";

  return (
    <section className="market" aria-labelledby="market-title">
      <h2 id="market-title">Train cards</h2>
      <div className="market-cards">
        {market.map((card, i) => (
          <button key={i} type="button" className={`tag tag-${card}`} title={takeText(card)} aria-label={takeText(card)}
            disabled={!live || !legal.take.includes(card)} onClick={() => act({ type: "take", card })}>
            <CardShape card={card} size={30} />
            <span className="tag-name">{cardName(card)}</span>
          </button>
        ))}
        {market.length === 0 && <p className="hint">No cards are face up.</p>}
      </div>
      <p className="market-hint">{hint}</p>
      <div className="market-actions">
        <button type="button" className="btn" disabled={!live || !legal.blind} onClick={() => act({ type: "blind" })}>
          Draw from the deck <small>{game.deck} cards</small>
        </button>
        <button type="button" className="btn" disabled={!live || !legal.commissions} onClick={() => act({ type: "commissions" })}>
          Draw tickets <small>{game.commissionPile} left</small>
        </button>
        {legal.pass && <button type="button" className="btn btn-primary" disabled={!live} onClick={() => act({ type: "pass" })}>Pass</button>}
      </div>
    </section>
  );
}
