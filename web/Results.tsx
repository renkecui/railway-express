import { useState } from "react";
import type { FinalScore, GameView, RoomView } from "../shared/types.ts";
import { Modal } from "./Modal.tsx";
import { Emblem } from "./symbols.tsx";
import { navigate } from "./router.ts";
import { commissionName, joinWords, playerName } from "./words.ts";

export function Results({ room, game, final, live, onRematch }: {
  room: RoomView; game: GameView; final: FinalScore[]; live: boolean; onRematch: () => void;
}) {
  const [open, setOpen] = useState(true);
  const winners = final.filter((s) => s.winner).map((s) => playerName(game, s.player));
  const headline = winners.length > 1 ? `${joinWords(winners)} share the win` : winners[0] === "You" ? "You win" : `${winners[0] ?? "Nobody"} wins`;
  const host = room.seats.find((s) => s.id === room.host);
  const rematch = room.you === room.host
    ? <button type="button" className="btn btn-primary" disabled={!live} onClick={onRematch}>Play again</button>
    : <p className="hint">{host?.name ?? "The host"} can start another game.</p>;

  return (
    <section className="results">
      <h2>{headline}</h2>
      <div className="button-row">
        <button type="button" className="btn" onClick={() => setOpen(true)}>Show the scores</button>
        {!open && rematch}
      </div>
      {open && (
        <Modal title={headline} onClose={() => setOpen(false)} wide>
          <ScoreTable game={game} final={final} />
          <div className="button-row">
            {rematch}
            <button type="button" className="btn" onClick={() => setOpen(false)}>Look at the map</button>
            <button type="button" className="btn btn-quiet" onClick={() => navigate("/")}>Leave the table</button>
          </div>
        </Modal>
      )}
    </section>
  );
}

/** With more kinds of bonus than this, the table adds them up and the details list them. */
const MANY = 2;
const bonus = (s: FinalScore, label?: string) => s.bonuses.filter((b) => !label || b.label === label).reduce((sum, b) => sum + b.points, 0);

function ScoreTable({ game, final }: { game: GameView; final: FinalScore[] }) {
  const ranked = final.toSorted((a, b) => Number(b.winner) - Number(a.winner) || b.total - a.total);
  const paths = final.some((s) => s.pathBonus > 0);
  const labels = [...new Set(final.flatMap((s) => s.bonuses.map((b) => b.label)))];
  return (
    <>
      <div className="score-scroll">
        <table className="scores">
          <thead>
            <tr><th scope="col">Player</th><th scope="col">Routes</th><th scope="col">Tickets</th>{paths && <th scope="col">Longest path</th>}{labels.length > MANY ? <th scope="col">Bonuses</th> : labels.map((l) => <th key={l} scope="col">{l}</th>)}<th scope="col">Total</th></tr>
          </thead>
          <tbody>
            {ranked.map((s) => (
              <tr key={s.player} className={s.winner ? "is-winner" : undefined}>
                <th scope="row"><Emblem seat={game.players.findIndex((p) => p.id === s.player)} size={24} />{playerName(game, s.player)}</th>
                <td>{s.lanes}</td><td>{s.commissionPoints}</td>{paths && <td>{s.pathBonus}</td>}{labels.length > MANY ? <td>{bonus(s)}</td> : labels.map((l) => <td key={l}>{bonus(s, l)}</td>)}<td>{s.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {final.some((s) => s.team) && <p className="hint">Partners share one total.</p>}
      <h3>Tickets and paths</h3>
      <div>{ranked.map((s) => (
        <details key={s.player}>
          <summary>{playerName(game, s.player)}: {s.commissions.filter((c) => c.done).length} of {s.commissions.length} tickets completed, longest path {s.longestPath}</summary>
          <ul>
            {labels.length > MANY && s.bonuses.map((b, i) => <li key={i}>{b.label}: {b.points}</li>)}
            {s.commissions.map((c) => <li key={c.id}>{commissionName(c, game.voyage)}: {c.done ? `completed, plus ${c.value}` : `not completed, minus ${c.value}`}</li>)}
          </ul>
        </details>
      ))}</div>
    </>
  );
}
