import { useState } from "react";
import type { Action, Card, GameView } from "../shared/types.ts";
import { cardName, CardShape } from "./symbols.tsx";

export function Market({ game, live, act }: { game: GameView; live: boolean; act: (action: Action) => void }) {
  const [aimed, setAimed] = useState<number | null>(null);
  const { market, legal } = game;
  const aimedCard = aimed === null ? undefined : market[aimed];
  const goesTogether = (card: Card, i: number) => i === aimed || (card === aimedCard && card !== "moon");
  const taking = (card: Card) => (card === "moon" ? 1 : market.filter((c) => c === card).length);
  const sweepText = (card: Card) =>
    card === "moon" ? "Take this moonlight, nothing else"
      : taking(card) === 1 ? `Sweep 1 ${cardName(card)} and draw 1 from the deck`
        : `Sweep all ${taking(card)} ${cardName(card)}`;

  return (
    <section className="market" aria-labelledby="market-title">
      <h2 id="market-title">Market</h2>
      <div className="market-cards" onPointerLeave={() => setAimed(null)}>
        {market.map((card, i) => (
          <button key={i} type="button" className={`tag tag-${card}${goesTogether(card, i) ? " is-aimed" : ""}`}
            disabled={!live || !legal.sweep.includes(card)} aria-label={sweepText(card)}
            onPointerEnter={() => setAimed(i)} onFocus={() => setAimed(i)} onBlur={() => setAimed(null)}
            onClick={() => { setAimed(null); act({ type: "sweep", card }); }}>
            <CardShape card={card} size={30} />
            <span className="tag-name">{cardName(card)}</span>
          </button>
        ))}
        {market.length === 0 && <p className="hint">The market is empty.</p>}
      </div>
      <p className="market-hint" aria-hidden="true">
        {aimedCard ? `${sweepText(aimedCard)}.` : legal.sweep.length > 0 ? "Pick a cargo to sweep it from the market." : ""}
      </p>
      <div className="market-actions">
        <button type="button" className="btn" disabled={!live || !legal.blind} onClick={() => act({ type: "blind" })}>
          Draw blind <small>{game.deck} in the deck</small>
        </button>
        <button type="button" className="btn" disabled={!live || !legal.commissions} onClick={() => act({ type: "commissions" })}>
          Commissions <small>{game.commissionPile} in the pile</small>
        </button>
        {legal.pass && <button type="button" className="btn btn-primary" disabled={!live} onClick={() => act({ type: "pass" })}>Pass</button>}
      </div>
    </section>
  );
}
