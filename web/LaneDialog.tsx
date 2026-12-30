import { useState } from "react";
import { LANE_POINTS, type Lane } from "../shared/chart.ts";
import type { PaymentOption, Voyage } from "../shared/types.ts";
import { Modal } from "./Modal.tsx";
import { CardShape } from "./symbols.tsx";
import { count, describePayment, laneName } from "./words.ts";

const keyOf = (p: PaymentOption) => `${p.cargo} ${p.cargoCount} ${p.moonCount} ${p.with ?? ""}`;

export function LaneDialog({ lane, payments, voyage, lanterns, live, onClose, onLight }: {
  lane: Lane; payments: PaymentOption[]; voyage: Voyage; lanterns: number; live: boolean;
  onClose: () => void; onLight: (payment: PaymentOption) => void;
}) {
  const [chosen, setChosen] = useState<string | null>(payments.length === 1 ? keyOf(payments[0]!) : null);
  const payment = payments.find((p) => keyOf(p) === chosen);
  const { trains = lane.length, points = LANE_POINTS[lane.length] ?? 0 } = payment ?? payments[0] ?? {};

  return (
    <Modal title={laneName(lane, voyage)} onClose={onClose}>
      <p>
        {trains === 0 ? "Uses none of your trains" : `Places ${count(trains, "train")} of your ${lanterns}`} and scores {count(points, "point")}.
      </p>
      <fieldset className="payments">
        <legend>Pay with</legend>
        {payments.map((p, index) => (
          <label key={keyOf(p)} className="payment">
            <input type="radio" name="payment" data-first-focus={index === 0 || undefined} checked={chosen === keyOf(p)} onChange={() => setChosen(keyOf(p))} />
            <span className="payment-cards" aria-hidden="true">
              {Array.from({ length: p.cargoCount + p.moonCount }, (_, i) => {
                const card = i < p.cargoCount ? p.cargo : "moon";
                return <span key={i} className={`chip tag-${card}`}><CardShape card={card} size={16} /></span>;
              })}
            </span>
            <span>{[describePayment(p), p.label].filter(Boolean).join(", ")}</span>
          </label>
        ))}
      </fieldset>
      <button type="button" className="btn btn-primary btn-large" disabled={!live || !payment} onClick={() => payment && onLight(payment)}>Claim this route</button>
    </Modal>
  );
}
