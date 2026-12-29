/** How the game says things. */
import { ISLANDS, LANES, type Lane } from "../shared/chart.ts";
import type { CommissionView, GameView, LogEntry, PaymentOption, PlayerId, Tide } from "../shared/types.ts";
import { cardName } from "./symbols.tsx";

const islandNames = new Map(ISLANDS.map((i) => [i.id, i.name]));
const lanes = new Map(LANES.map((l) => [l.id, l]));

export const islandName = (id: string) => islandNames.get(id) ?? id;
export const laneById = (id: string) => lanes.get(id);
export const LANE_POINTS: Record<number, number> = { 1: 1, 2: 3, 3: 5, 4: 8, 5: 12 };

export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const joinWords = (words: string[]) =>
  words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;

export const laneName = (lane: Lane) => `${islandName(lane.from)} to ${islandName(lane.to)}`;
export const commissionName = (c: Pick<CommissionView, "from" | "to">) => `${islandName(c.from)} to ${islandName(c.to)}`;

export const TIDE_WORDS: Record<Tide, { name: string; shoals: string }> = {
  high: { name: "High", shoals: "Shoal lanes cost 1 less" },
  falling: { name: "Falling", shoals: "Shoal lanes cost the usual" },
  low: { name: "Low", shoals: "Shoal lanes are closed" },
  rising: { name: "Rising", shoals: "Shoal lanes cost the usual" },
};

export function describeLane(lane: Lane, tide: Tide) {
  const cargo = lane.cargo ? cardName(lane.cargo) : "of any one cargo";
  const shoal = lane.shoal ? ` ${TIDE_WORDS[tide].shoals}.` : "";
  return `${laneName(lane)}: ${lane.length} ${cargo}.${shoal}`;
}

export const describePayment = ({ cargo, cargoCount, moonCount }: PaymentOption) =>
  joinWords([
    ...(cargoCount > 0 ? [`${cargoCount} ${cardName(cargo)}`] : []),
    ...(moonCount > 0 ? [`${moonCount} moonlight`] : []),
  ]);

export const playerName = (game: GameView, id: PlayerId) =>
  id === game.you ? "You" : game.players.find((p) => p.id === id)?.name ?? "Someone";

export function turnText(game: GameView) {
  if (game.phase === "over") return "The oil has run out";
  const choosing = game.players.filter((p) => p.choosing);
  if (game.offer) return game.phase === "setup" ? "Choose your commissions" : "Your turn: choose commissions";
  if (game.phase === "setup") return `Waiting for ${joinWords(choosing.map((p) => p.name))} to choose`;
  if (game.current === game.you) return "Your turn";
  return game.current ? `${playerName(game, game.current)} to play` : "";
}

/** Lanes rivals have lit since you last did anything. */
export function freshLanes({ log, you }: GameView): string[] {
  const mine = log.findLastIndex((e) => e.kind !== "tide" && e.player === you);
  return log.slice(mine + 1).flatMap((e) => (e.kind === "lit" && e.player !== you ? [e.lane] : []));
}

/** What the last player did, for a line that is always in view. */
export function latestMove(game: GameView): string {
  const entry = game.log.findLast((e) => ["swept", "blind", "lit", "kept", "passed"].includes(e.kind));
  return entry && game.phase !== "setup" ? logSentence(game, entry) : "";
}

export function logSentence(game: GameView, entry: LogEntry) {
  if (entry.kind === "tide") return `The tide is now ${TIDE_WORDS[entry.tide].name.toLowerCase()}.`;
  const who = playerName(game, entry.player);
  switch (entry.kind) {
    case "swept":
      return `${who} swept ${entry.count} ${cardName(entry.card)}${entry.extra > 0 ? ` and drew ${entry.extra} more` : ""}.`;
    case "blind": return `${who} drew ${count(entry.count, "card")} from the deck.`;
    case "lit": {
      const lane = laneById(entry.lane);
      return `${who} lit ${lane ? laneName(lane) : "a lane"} for ${count(entry.points, "point")}.`;
    }
    case "beacon": return `${who} lit the beacon at ${islandName(entry.island)}.`;
    case "kept": return `${who} kept ${count(entry.count, "commission")}.`;
    case "passed": return `${who} passed.`;
    case "lastTurns": return `${who === "You" ? "You are" : `${who} is`} nearly out of lanterns. Everyone else gets one last turn.`;
  }
}
