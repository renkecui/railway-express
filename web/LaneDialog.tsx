import { useState } from "react";
import type { Lane } from "../shared/chart.ts";
import type { Card, PaymentOption, Tide } from "../shared/types.ts";
import { Modal } from "./Modal.tsx";
import { CardShape } from "./symbols.tsx";
import { count, describePayment, LANE_POINTS, laneName, TIDE_WORDS } from "./words.ts";

export function LaneDialog({ lane, payments, tide, lanterns, live, onClose, onLight }: {
  lane: Lane; payments: PaymentOption[]; tide: Tide; lanterns: number; live: boolean;
  onClose: () => void; onLight: (cargo: Card) => void;
}) {
  const [chosen, setChosen] = useState<Card | null>(payments.length === 1 ? payments[0]!.cargo : null);
  const valid = payments.some((p) => p.cargo === chosen);

  return (
    <Modal title={laneName(lane)} onClose={onClose}>
      <p>
        Places {count(lane.length, "lantern")} of your {lanterns} and scores {count(LANE_POINTS[lane.length] ?? 0, "point")}.
        {lane.shoal && ` ${TIDE_WORDS[tide].shoals} at this tide.`}
      </p>
      <fieldset className="payments">
        <legend>Pay with</legend>
        {payments.map((p, index) => (
          <label key={p.cargo} className="payment">
            <input type="radio" name="payment" data-first-focus={index === 0 || undefined} checked={chosen === p.cargo} onChange={() => setChosen(p.cargo)} />
            <span className="payment-cards" aria-hidden="true">
              {Array.from({ length: p.cargoCount + p.moonCount }, (_, i) => {
                const card = i < p.cargoCount ? p.cargo : "moon";
                return <span key={i} className={`chip tag-${card}`}><CardShape card={card} size={16} /></span>;
              })}
            </span>
            <span>{describePayment(p)}</span>
          </label>
        ))}
      </fieldset>
      <button type="button" className="btn btn-primary btn-large" disabled={!live || !valid} onClick={() => chosen && onLight(chosen)}>Light this lane</button>
    </Modal>
  );
}
