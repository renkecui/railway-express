import { useState } from "react";
import { CARGOES, LANE_POINTS } from "../shared/chart.ts";
import { HOME } from "../shared/catalogue.ts";
import type { Voyage } from "../shared/types.ts";
import { Downloading } from "./Downloading.tsx";
import { definitionOf, useExpansions } from "./expansions.ts";
import { Modal } from "./Modal.tsx";
import { cargoColour, cardName, CardShape } from "./symbols.tsx";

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
      <p>Claim railway routes to connect the cities on your secret destination tickets. Most points at the end wins.</p>
      <h3>Setup</h3>
      <p>Everyone gets 45 trains, 4 train cards and 3 destination tickets, and keeps at least 2 of the tickets.</p>
      <p>The train card deck has 12 cards of each of eight colours and 14 wild locomotives: 110 cards total.</p>
      <h3>On your turn, do one thing</h3>
      <dl>
        <dt>Draw train cards</dt>
        <dd>Draw two, each either face up or from the deck. A face-up locomotive counts as both, so it cannot be your second card. One drawn from the deck counts as a normal card. Whenever three of the five face-up cards are locomotives, all five are replaced.</dd>
        <dt>Claim a route</dt>
        <dd>Pay one card per space in the route's colour, using locomotives for any spaces you choose. Grey routes take one colour, with locomotives allowed.</dd>
        <dt>Draw destination tickets</dt>
        <dd>Draw three and keep at least one. The others go to the bottom of the pile.</dd>
      </dl>
      <h3>Double routes</h3>
      <p>Nobody may own both routes of a double. With two or three players, only one of the two can be claimed.</p>
      <h3>Scoring</h3>
      <table>
        <thead><tr><th scope="row">Route length</th>{LENGTHS.map((n) => <td key={n}>{n}</td>)}</tr></thead>
        <tbody><tr><th scope="row">Points</th>{LENGTHS.map((n) => <td key={n}>{LANE_POINTS[n]}</td>)}</tr></tbody>
      </table>
      <ul>
        <li>Each ticket you complete adds its value. Each one you do not complete costs you its value.</li>
        <li>Longest continuous path: 10 points. It may loop and pass a city again, but uses each train once. Ties all score.</li>
      </ul>
      <h3>The end</h3>
      <p>When someone finishes a turn with 2 or fewer trains, everyone gets one last turn, including that player. A score tie goes to the player with more completed tickets, then to the player with the longest path. If still tied, the players share the win.</p>
      <h3>Train cards</h3>
      <ul className="legend">
        {[...CARGOES, "moon" as const].map((c) => (
          <li key={c} style={{ color: c === "moon" ? "var(--moon)" : cargoColour(c) }}>
            <CardShape card={c} /><span>{cardName(c)[0]!.toUpperCase() + cardName(c).slice(1)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
