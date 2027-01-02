import { useState } from "react";
import { CARGOES, LANE_POINTS } from "../shared/chart.ts";
import { HOME } from "../shared/catalogue.ts";
import type { Voyage } from "../shared/types.ts";
import { Downloading } from "./Downloading.tsx";
import { definitionOf, useExpansions } from "./expansions.ts";
import { Modal } from "./Modal.tsx";
import { cargoColour, cardName } from "./symbols.tsx";

export function RulesButton({ voyage }: { voyage?: Voyage }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-quiet" onClick={() => setOpen(true)}>Rules</button>
      {open && <Modal title="How to play" onClose={() => setOpen(false)}><Rules voyage={voyage} /></Modal>}
    </>
  );
}

const LENGTHS = [1, 2, 3, 4, 5, 6];

function Rules({ voyage }: { voyage?: Voyage }) {
  const ids = voyage ? [...(voyage.chart === HOME ? [] : [voyage.chart]), ...voyage.addons] : [];
  const state = useExpansions(ids);
  const extras = state === "ready" ? ids.map(definitionOf) : [];
  return (
    <div className="rules">
      {state !== "ready" && <section className="rules-extra"><Downloading state={state} what="the rules of the expansions" /></section>}
      {extras.map((e) => (
        <section key={e.id} className="rules-extra">
          <h3>{e.name}</h3>
          {e.rules.map((rule) => <p key={rule}>{rule}</p>)}
          <p className="hint">After {e.inspiredBy}.</p>
        </section>
      ))}
      {ids.length > 0 && <><h3>The usual rules</h3><p className="hint">What is written above comes first.</p></>}
      <p>Claim routes to connect the cities on your destination tickets. The player with the most points wins.</p>
      <h3>Setup</h3>
      <p>Each player starts with 45 trains, 4 train cards and 3 destination tickets. Keep at least 2 tickets.</p>
      <h3>On your turn, do one thing</h3>
      <dl>
        <dt>Draw train cards</dt>
        <dd>Draw 2 cards, face up or from the deck. A face-up locomotive ends your draw. A locomotive from the deck counts as a regular card. If 3 face-up cards are locomotives, replace all 5 cards.</dd>
        <dt>Claim a route</dt>
        <dd>Pay 1 card per space. Match the route's colour, or use locomotives for any spaces. On a grey route, use any 1 colour.</dd>
        <dt>Draw destination tickets</dt>
        <dd>Draw 3 tickets and keep at least 1. Put the rest under the pile.</dd>
      </dl>
      <h3>Double routes</h3>
      <p>You cannot claim both routes of a double. With 2 or 3 players, only 1 route in each double may be claimed.</p>
      <h3>Scoring</h3>
      <table>
        <thead><tr><th scope="row">Route length</th>{LENGTHS.map((n) => <td key={n}>{n}</td>)}</tr></thead>
        <tbody><tr><th scope="row">Points</th>{LENGTHS.map((n) => <td key={n}>{LANE_POINTS[n]}</td>)}</tr></tbody>
      </table>
      <ul>
        <li>Completed tickets add their value. Incomplete tickets subtract their value.</li>
        <li>The longest continuous route earns 10 points. You may loop through a city again, but each train counts once. Tied players all get 10 points.</li>
      </ul>
      <h3>The end</h3>
      <p>When a player ends a turn with 2 or fewer trains, everyone gets 1 last turn, including that player. If scores tie, the player with more completed tickets wins. If still tied, the longer route wins. If that is tied too, players share the win.</p>
      <h3>Train cards</h3>
      <ul className="legend">
        {[...CARGOES, "moon" as const].map((c) => (
          <li key={c} style={{ color: c === "moon" ? "var(--moon)" : cargoColour(c) }}>
            {c === "moon" && <span className="rainbow-swatch" aria-hidden="true" />}
            <span>{cardName(c)[0]!.toUpperCase() + cardName(c).slice(1)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
