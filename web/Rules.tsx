import { useState } from "react";
import { CARGOES, LANE_POINTS } from "../shared/chart.ts";
import { ADDONS, chartExpansion } from "../shared/expansions/index.ts";
import type { Voyage } from "../shared/types.ts";
import { Modal } from "./Modal.tsx";
import { cargoColour, CardShape } from "./symbols.tsx";

export function RulesButton({ voyage }: { voyage?: Voyage }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-quiet" onClick={() => setOpen(true)}>Rules</button>
      {open && <Modal title="How to play" onClose={() => setOpen(false)}><Rules voyage={voyage} /></Modal>}
    </>
  );
}

function Rules({ voyage }: { voyage?: Voyage }) {
  const own = voyage && chartExpansion(voyage.chart);
  const extras = voyage ? [...(own ? [own] : []), ...ADDONS.filter((a) => voyage.addons.includes(a.id))] : [];
  return (
    <div className="rules">
      {extras.map((e) => (
        <section key={e.id} className="rules-extra">
          <h3>{e.name}</h3>
          {e.rules.map((rule) => <p key={rule}>{rule}</p>)}
          <p className="hint">Adapts ideas from {e.inspiredBy}.</p>
        </section>
      ))}
      {extras.length > 0 && <h3>The usual rules</h3>}
      <p>Light sea lanes between the islands to join the pairs named on your secret commissions. Most points when the oil runs out wins.</p>
      <h3>On your turn, do one thing</h3>
      <dl>
        <dt>Sweep the market</dt>
        <dd>Take every face-up card of one cargo. If there is only one, you also draw a card from the deck. Moonlight is taken one at a time, with nothing extra.</dd>
        <dt>Draw blind</dt>
        <dd>Take two cards from the deck.</dd>
        <dt>Light a lane</dt>
        <dd>Pay cards matching the lane, one per float. Grey open-water lanes take any one cargo. Moonlight stands in for anything.</dd>
        <dt>Take commissions</dt>
        <dd>Draw three and keep at least one.</dd>
      </dl>
      <h3>Lanes</h3>
      <p>Each lane has one owner. You can never own both of a twin pair, and with two or three players only one of the two can be lit.</p>
      <p>Lanes over a sandbar are shoals. They cost one card less at high tide and are closed at low tide. The tide turns after every full round.</p>
      <h3>Scoring</h3>
      <table>
        <thead><tr><th scope="row">Lane length</th><td>1</td><td>2</td><td>3</td><td>4</td><td>5</td></tr></thead>
        <tbody><tr><th scope="row">Points</th>{[1, 2, 3, 4, 5].map((n) => <td key={n}>{LANE_POINTS[n]}</td>)}</tr></tbody>
      </table>
      <ul>
        <li>Commission joined by your own lanes: its value. Not joined: you lose its value.</li>
        <li>Longest continuous path, counted in lanterns: 10 points. It may loop, but side branches do not count. Ties all score.</li>
      </ul>
      <h3>The end</h3>
      <p>When someone finishes a turn with 2 or fewer lanterns, everyone else gets one last turn. Ties go to the player with more completed commissions, then to the longest path.</p>
      <h3>Cargo</h3>
      <ul className="legend">
        {[...CARGOES, "moon" as const].map((c) => (
          <li key={c} style={{ color: c === "moon" ? "var(--moon)" : cargoColour(c) }}>
            <CardShape card={c} /><span>{c === "moon" ? "Moonlight" : c[0]!.toUpperCase() + c.slice(1)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
