import type { GameView } from "../shared/types.ts";
import { logSentence } from "./words.ts";

export function Log({ game }: { game: GameView }) {
  const choosing = game.players.filter((player) => player.choosing);
  return (
    <section className="log" aria-labelledby="log-title">
      <h2 id="log-title">Log</h2>
      <ol tabIndex={0} aria-label="Log, newest first">
        {choosing.map((player) => <li key={`choosing-${player.id}`} className="log-choosing">
          <span role="status">{player.id === game.you ? "You are choosing more tickets." : `${player.name} is choosing more tickets.`}</span>
        </li>)}
        {game.log.toReversed().map((entry) => <li key={entry.n} className={`log-${entry.kind}`}>{logSentence(game, entry)}</li>)}
      </ol>
    </section>
  );
}
