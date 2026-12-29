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

function ScoreTable({ game, final }: { game: GameView; final: FinalScore[] }) {
  const ranked = final.toSorted((a, b) => Number(b.winner) - Number(a.winner) || b.total - a.total);
  return (
    <>
      <div className="score-scroll">
        <table className="scores">
          <thead>
            <tr><th scope="col">Player</th><th scope="col">Lanes</th><th scope="col">Beacons</th><th scope="col">Commissions</th><th scope="col">Network</th><th scope="col">Total</th></tr>
          </thead>
          <tbody>
            {ranked.map((s) => (
              <tr key={s.player} className={s.winner ? "is-winner" : undefined}>
                <th scope="row"><Emblem seat={game.players.findIndex((p) => p.id === s.player)} size={24} />{playerName(game, s.player)}</th>
                <td>{s.lanes}</td><td>{s.beacons}</td><td>{s.commissionPoints}</td><td>{s.networkBonus}</td><td>{s.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>Commissions and networks</h3>
      <div>{ranked.map((s) => (
        <details key={s.player}>
          <summary>{playerName(game, s.player)}: {s.commissions.filter((c) => c.done).length} of {s.commissions.length} joined, {s.networkSize} islands connected</summary>
          <ul>
            {s.commissions.map((c) => <li key={c.id}>{commissionName(c)}: {c.done ? `joined, plus ${c.value}` : `not joined, minus ${c.value}`}</li>)}
          </ul>
        </details>
      ))}</div>
    </>
  );
}
