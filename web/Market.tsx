import { HOME } from "../shared/catalogue.ts";
import type { Action, Card, GameView } from "../shared/types.ts";
import { definitionOf } from "./expansions.ts";
import { CardShape, cardName } from "./symbols.tsx";
import { count } from "./words.ts";

export function Market({ game, live, act }: { game: GameView; live: boolean; act: (action: Action) => void }) {
  const { market, legal, drawn } = game;
  const deckCount = game.deck;
  const ticketCount = game.commissionPile;
  const plain = game.voyage.chart !== HOME && (definitionOf(game.voyage.chart).tuning?.moonPlain ?? false);
  const takeText = (card: Card) => (card === "moon" && !plain ? "Take this locomotive as your only card" : `Take this ${cardName(card)} card`);
  const noCards = deckCount === 0 && market.length === 0;
  const hint = drawn && !legal.blind && legal.take.length === 0
    ? "No second card is available to draw."
    : noCards && ticketCount === 0
    ? "No train cards or tickets remain to draw."
    : noCards
    ? "No train cards remain to draw."
    : drawn
    ? `Draw your second card.${plain ? "" : " A face-up locomotive cannot be the second."}`
    : legal.take.length > 0 ? `Draw two cards.${plain ? "" : " A face-up locomotive counts as both."}` : "";

  /** Unavailable buttons stay focusable, so that the keyboard keeps its place while a draw is answered. */
  const button = (allowed: boolean, action: Action) => ({
    type: "button" as const, "aria-disabled": !live || !allowed, onClick: () => { if (live && allowed) act(action); },
  });

  return (
    <section className="market" aria-label="Train cards">
      <div className="market-cards">
        {market.map((card, i) => (
          <button key={i} className={`tag tag-${card}`} aria-label={takeText(card)}
            {...button(legal.take.includes(card), { type: "take", card })}>
            <CardShape card={card} size={30} />
          </button>
        ))}
        {market.length === 0 && <p className="hint">No cards are face up.</p>}
      </div>
      <p className="market-hint">{hint}</p>
      <div className="market-actions">
        <button className="btn draw-pile" aria-label={`Draw from the deck, ${count(deckCount, "card")} remaining`} {...button(legal.blind, { type: "blind" })}>
          <DeckStack cards={deckCount} />
          <span>Deck <strong>{deckCount}</strong></span>
        </button>
        <button className="btn draw-pile" aria-label={`Draw tickets, ${ticketCount} remaining`} {...button(legal.commissions, { type: "commissions" })}>
          <DeckStack cards={ticketCount} />
          <span>Tickets <strong>{ticketCount}</strong></span>
        </button>
        {legal.pass && <button className="btn btn-primary" {...button(true, { type: "pass" })}>Pass</button>}
      </div>
    </section>
  );
}

function DeckStack({ cards }: { cards: number }) {
  const layers = Math.min(6, Math.ceil(cards / 20));
  return (
    <span className="draw-pile-stack" aria-hidden="true" style={{ height: `${layers ? 38 + (layers - 1) * 3 : 0}px` }}>
      {Array.from({ length: layers }, (_, i) => <span key={i} style={{ bottom: `${i * 3}px` }} />)}
    </span>
  );
}
