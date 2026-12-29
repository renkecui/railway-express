import type { GameView } from "../shared/types.ts";
import { logSentence } from "./words.ts";

export function Log({ game }: { game: GameView }) {
  return (
    <section className="log" aria-labelledby="log-title">
      <h2 id="log-title">Log</h2>
      <ol tabIndex={0} aria-label="Log, newest first">
        {game.log.toReversed().map((entry) => <li key={entry.n} className={`log-${entry.kind}`}>{logSentence(game, entry)}</li>)}
      </ol>
    </section>
  );
}
