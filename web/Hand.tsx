import { useState } from "react";
import { CARGOES } from "../shared/chart.ts";
import type { Card, Hand } from "../shared/types.ts";
import { CardShape, cardName } from "./symbols.tsx";
import { joinWords } from "./words.ts";

const CARDS: Card[] = [...CARGOES, "moon"];

/** Your cards, with the cards drawn during your last turn marked until your next turn. */
export function HandTray({ hand, yourTurn }: { hand: Hand; yourTurn: boolean }) {
  const [seen, setSeen] = useState<{ hand: Hand; gained: Partial<Hand>; change: number; yourTurn: boolean }>({ hand, gained: {}, change: 0, yourTurn });
  const handChanged = CARDS.some((c) => hand[c] !== seen.hand[c]);
  const newTurn = yourTurn && !seen.yourTurn;
  if (handChanged || newTurn || yourTurn !== seen.yourTurn) {
    const gained = newTurn ? {} : { ...seen.gained };
    let picked = false;
    if (handChanged) for (const card of CARDS) {
      const count = hand[card] - seen.hand[card];
      if (count > 0) {
        gained[card] = (gained[card] ?? 0) + count;
        picked = true;
      }
    }
    setSeen({ hand, change: seen.change + Number(picked), gained, yourTurn });
  }
  const news = CARDS.filter((c) => seen.gained[c]).map((c) => `${seen.gained[c]} ${cardName(c)}`);

  return (
    <section className="hand" aria-label="Your cards">
      <p className="sr" aria-live="polite">{/* The key makes a repeat of the same cards a new announcement. */}
        {news.length > 0 && <span key={seen.change}>You got {joinWords(news)}.</span>}</p>
      <ul>
        {CARDS.map((card) => (
          <li key={card} className={hand[card] ? `tag tag-${card}` : `tag tag-${card} is-none`}>
            <CardShape card={card} size={22} />
            <span className="tag-count">{hand[card]}</span>
            <span className="sr">{cardName(card)}</span>
            {seen.gained[card] && <span className="tag-gain" aria-hidden="true">+{seen.gained[card]}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
