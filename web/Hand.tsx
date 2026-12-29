import { CARGOES } from "../shared/chart.ts";
import type { Hand } from "../shared/types.ts";
import { cardName, CardShape } from "./symbols.tsx";

export function HandTray({ hand }: { hand: Hand }) {
  return (
    <section className="hand" aria-labelledby="hand-title">
      <h2 id="hand-title">Your cards</h2>
      <ul>
        {[...CARGOES, "moon" as const].map((card) => (
          <li key={card} className={hand[card] ? `tag tag-${card}` : `tag tag-${card} is-none`}>
            <CardShape card={card} size={22} />
            <span className="tag-count">{hand[card]}</span>
            <span className="tag-name">{cardName(card)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
