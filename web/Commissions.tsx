import { useState } from "react";
import type { CommissionView, GameView, Voyage } from "../shared/types.ts";
import type { Route } from "./SeaChart.tsx";
import { commissionName, count } from "./words.ts";

type Mark = (routes: Route[]) => void;

/** Point or focus to see a commission on the chart; press to keep it marked. */
export function Commissions({ commissions, voyage, onMark }: { commissions: CommissionView[]; voyage: Voyage; onMark: Mark }) {
  const [pinned, setPinned] = useState<string | null>(null);
  const showPinned = () => onMark(commissions.filter((c) => c.id === pinned));

  return (
    <section className="commissions" aria-labelledby="commissions-title">
      <h2 id="commissions-title">Your commissions</h2>
      {commissions.length === 0 && <p className="hint">None yet.</p>}
      <ul>
        {commissions.map((c) => (
          <li key={c.id}>
            <button type="button" className={c.done ? "commission is-done" : "commission"} aria-pressed={pinned === c.id}
              onPointerEnter={(e) => e.pointerType === "mouse" && onMark([c])} onPointerLeave={(e) => e.pointerType === "mouse" && showPinned()}
              onFocus={() => onMark([c])} onBlur={showPinned}
              onClick={() => {
                const next = pinned === c.id ? null : c.id;
                setPinned(next);
                onMark(next ? [c] : []);
              }}>
              <span className="commission-value">{c.value}</span>
              <span>{commissionName(c, voyage)}</span>
              {c.done && <span className="commission-done">joined</span>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Choosing from an offer. Sits beside the chart, never over it. */
export function Offer({ offer, voyage, live, onKeep, onMark }: {
  offer: NonNullable<GameView["offer"]>; voyage: Voyage; live: boolean; onKeep: (ids: string[]) => void; onMark: Mark;
}) {
  const [kept, setKept] = useState<string[]>([]);
  const showKept = () => onMark(offer.commissions.filter((c) => kept.includes(c.id)));

  function toggle(id: string) {
    const next = kept.includes(id) ? kept.filter((k) => k !== id) : [...kept, id];
    setKept(next);
    onMark(offer.commissions.filter((c) => next.includes(c.id)));
  }

  return (
    <section className="offer" aria-labelledby="offer-title">
      <h2 id="offer-title">Keep at least {offer.min}</h2>
      <p className="hint">Join both places with your own lanes to score a commission. Miss it and you lose its value.</p>
      <ul>
        {offer.commissions.map((c) => (
          <li key={c.id}>
            <label className="offer-choice" onPointerEnter={(e) => e.pointerType === "mouse" && onMark([c])} onPointerLeave={(e) => e.pointerType === "mouse" && showKept()}>
              <input type="checkbox" checked={kept.includes(c.id)} onChange={() => toggle(c.id)} onFocus={() => onMark([c])} onBlur={showKept} />
              <span className="commission-value">{c.value}</span>
              <span>{commissionName(c, voyage)}</span>
              {c.done && <span className="commission-done">joined</span>}
            </label>
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn-primary" disabled={!live || kept.length < offer.min}
        onClick={() => { onMark([]); onKeep(kept); }}>
        {kept.length < offer.min ? `Choose ${offer.min - kept.length} more` : `Keep ${count(kept.length, "commission")}`}
      </button>
    </section>
  );
}
