/** How the game says things. */
import { ISLANDS, LANES, type Lane } from "../shared/chart.ts";
import type { CommissionView, GameView, LogEntry, PaymentOption, PlayerId } from "../shared/types.ts";
import { cardCount, cardName } from "./symbols.tsx";

const islandNames = new Map(ISLANDS.map((i) => [i.id, i.name]));
const lanes = new Map(LANES.map((l) => [l.id, l]));

export const islandName = (id: string) => islandNames.get(id) ?? id;
export const laneById = (id: string) => lanes.get(id);

export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const joinWords = (words: string[]) =>
  words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;

export const laneName = (lane: Lane) => `${islandName(lane.from)} to ${islandName(lane.to)}`;
export const commissionName = (c: Pick<CommissionView, "from" | "to">) => `${islandName(c.from)} to ${islandName(c.to)}`;

export function describeLane(lane: Lane) {
  return `${laneName(lane)}: ${lane.length} ${lane.cargo ? cardName(lane.cargo) : "of any one colour"}.`;
}

export const describePayment = ({ cargo, cargoCount, moonCount }: PaymentOption) =>
  joinWords([
    ...(cargoCount > 0 ? [cardCount(cargoCount, cargo)] : []),
    ...(moonCount > 0 ? [cardCount(moonCount, "moon")] : []),
  ]);

export const playerName = (game: GameView, id: PlayerId) =>
  id === game.you ? "You" : game.players.find((p) => p.id === id)?.name ?? "Someone";

export function turnText(game: GameView) {
  if (game.phase === "over") return "The game is over";
  const choosing = game.players.filter((p) => p.choosing);
  if (game.offer) return game.phase === "setup" ? "Choose your tickets" : "Your turn: choose tickets";
  if (game.phase === "setup") return `Waiting for ${joinWords(choosing.map((p) => p.name))} to choose`;
  if (game.current === game.you) return game.drawn ? "Your turn: draw a second card" : "Your turn";
  return game.current ? `${playerName(game, game.current)} to play` : "";
}

/** Routes rivals have claimed since you last did anything. */
export function freshLanes({ log, you }: GameView): string[] {
  const mine = log.findLastIndex((e) => e.kind !== "swept" && e.player === you);
  return log.slice(mine + 1).flatMap((e) => (e.kind === "lit" && e.player !== you ? [e.lane] : []));
}

/** What the last player did, for a line that is always in view. */
export function latestMove(game: GameView): string {
  const entry = game.log.findLast((e) => ["took", "blind", "lit", "kept", "passed"].includes(e.kind));
  return entry && game.phase !== "setup" ? logSentence(game, entry) : "";
}

export function logSentence(game: GameView, entry: LogEntry) {
  if (entry.kind === "swept") return "Three locomotives were face up, so all five cards were replaced.";
  const who = playerName(game, entry.player);
  switch (entry.kind) {
    case "took": return `${who} took ${entry.card === "moon" ? "a face-up locomotive" : `${entry.card === "copper" ? "an" : "a"} ${cardName(entry.card)} card`}.`;
    case "blind": return `${who} drew from the deck.`;
    case "lit": {
      const lane = laneById(entry.lane);
      return `${who} claimed ${lane ? laneName(lane) : "a route"} for ${count(entry.points, "point")}.`;
    }
    case "kept": return `${who} kept ${count(entry.count, "ticket")}.`;
    case "passed": return `${who} passed.`;
    case "lastTurns": return `${who === "You" ? "You are" : `${who} is`} nearly out of trains. Everyone gets one last turn.`;
  }
}
