import type { GameView, PlayerId, RoomView } from "../shared/types.ts";
import { Emblem } from "./symbols.tsx";
import { count } from "./words.ts";

export function Players({ room, game, live, onHighlight, onAutopilot }: {
  room: RoomView; game: GameView; live: boolean; onHighlight: (player: PlayerId | null) => void;
  onAutopilot: (seat: PlayerId, on: boolean) => void;
}) {
  return (
    <section className="players" aria-label="Players">
      <ul>
        {game.players.map((player, i) => {
          const seat = room.seats.find((s) => s.id === player.id);
          const away = seat !== undefined && !seat.bot && !seat.connected;
          const acting = game.phase !== "over" && (player.choosing || game.current === player.id);
          const notes = [
            player.id === game.you && "you", seat?.bot && "bot", away && (seat.autopilot ? "offline, bot playing" : "offline"),
            player.choosing && "choosing",
          ].filter(Boolean).join(", ");
          const tallies = game.extras.tallies.filter((t) => t.player === player.id);
          return (
            <li key={player.id} className={`player${acting ? " is-acting" : ""}${away ? " is-away" : ""}`} aria-current={acting || undefined}
              onFocusCapture={() => onHighlight(player.id)} onBlurCapture={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onHighlight(null);
              }}>
              <Emblem seat={i} />
              <div className="player-text">
                <p className="player-name" onPointerEnter={(event) => { if (event.pointerType === "mouse") onHighlight(player.id); }}
                  onPointerLeave={(event) => { if (event.pointerType === "mouse") onHighlight(null); }}>
                  <strong>{player.name}</strong>{notes && <span>{notes}</span>}
                </p>
                <p className="player-stock">{count(player.lanterns, "train")}, {count(player.cards, "card")}, {count(player.commissions, "ticket")}</p>
                {tallies.length > 0 && <p className="player-tallies">{tallies.map((t) => <span key={t.label}>{t.label} <b>{t.value}</b></span>)}</p>}
              </div>
              {away && room.you === room.host && game.phase !== "over" && (
                <button type="button" className="btn btn-small" disabled={!live} onClick={() => onAutopilot(player.id, !seat.autopilot)}
                  aria-label={seat.autopilot ? `Stop bot for ${player.name}` : `Use bot for ${player.name}`}>
                  {seat.autopilot ? "Stop bot" : "Use bot"}
                </button>
              )}
              <p className="player-score"><span className="sr">Score </span>{player.score}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
