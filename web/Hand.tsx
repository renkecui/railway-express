import { useState } from "react";
import { CARGOES } from "../shared/chart.ts";
import type { Card, Hand } from "../shared/types.ts";
import { cardName, CardShape } from "./symbols.tsx";
import { joinWords } from "./words.ts";

const CARDS: Card[] = [...CARGOES, "moon"];

/** Your cards, with the ones that arrived last marked until the hand changes again. */
export function HandTray({ hand }: { hand: Hand }) {
  const [seen, setSeen] = useState<{ hand: Hand; gained: Partial<Hand>; change: number }>({ hand, gained: {}, change: 0 });
  if (CARDS.some((c) => hand[c] !== seen.hand[c])) {
    setSeen({ hand, change: seen.change + 1, gained: Object.fromEntries(CARDS.filter((c) => hand[c] > seen.hand[c]).map((c) => [c, hand[c] - seen.hand[c]])) });
  }
  const news = CARDS.filter((c) => seen.gained[c]).map((c) => `${seen.gained[c]} ${cardName(c)}`);

  return (
    <section className="hand" aria-labelledby="hand-title">
      <h2 id="hand-title">Your cards</h2>
      <p className="sr" aria-live="polite">{/* The key makes a repeat of the same cards a new announcement. */}
        {news.length > 0 && <span key={seen.change}>You got {joinWords(news)}.</span>}</p>
      <ul>
        {CARDS.map((card) => (
          <li key={card} className={hand[card] ? `tag tag-${card}` : `tag tag-${card} is-none`}>
            <CardShape card={card} size={22} />
            <span className="tag-count">{hand[card]}</span>
            <span className="tag-name">{cardName(card)}</span>
            {seen.gained[card] && <span className="tag-gain" aria-hidden="true">+{seen.gained[card]}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
