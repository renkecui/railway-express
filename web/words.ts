/** How the game says things. */
import type { Lane } from "../shared/chart.ts";
import { chartOf, HOME } from "../shared/expansions/index.ts";
import type { CommissionView, GameView, LogEntry, PaymentOption, PlayerId, Voyage } from "../shared/types.ts";
import { cardCount, cardName } from "./symbols.tsx";
import { themeOf } from "./themes/index.ts";
import { HOME_TERMS, type Terms } from "./themes/theme.ts";

const AT_HOME: Voyage = { chart: HOME, addons: [] };

interface Names { islands: Map<string, string>; lanes: Map<string, Lane>; terms: Terms }
const known = new Map<string, Names>();
function namesOn(voyage: Voyage): Names {
  let names = known.get(voyage.chart);
  if (!names) {
    const chart = chartOf(voyage);
    names = {
      islands: new Map(chart.islands.map((i) => [i.id, i.name])), lanes: new Map(chart.lanes.map((l) => [l.id, l])),
      terms: { ...HOME_TERMS, ...themeOf(voyage.chart).terms },
    };
    known.set(voyage.chart, names);
  }
  return names;
}

// Each of these speaks of the home chart unless told which voyage it is on.
export const termsOf = (voyage: Voyage) => namesOn(voyage).terms;
export const islandName = (id: string, voyage = AT_HOME) => namesOn(voyage).islands.get(id) ?? id;
export const laneById = (id: string, voyage = AT_HOME) => namesOn(voyage).lanes.get(id);

export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const joinWords = (words: string[]) =>
  words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;

export const laneName = (lane: Lane, voyage = AT_HOME) => `${islandName(lane.from, voyage)} to ${islandName(lane.to, voyage)}`;
export const commissionName = (c: Pick<CommissionView, "from" | "to" | "options" | "done">, voyage = AT_HOME) => {
  const others = c.done ? [] : (c.options ?? []).filter((o) => o.to !== c.to);
  return `${islandName(c.from, voyage)} to ${[c, ...others].map((o) => islandName(o.to, voyage)).join(" or ")}`;
};

export function describeLane(lane: Lane, voyage = AT_HOME) {
  const tags = lane.tags?.length ? ` (${lane.tags.join(", ").replaceAll("-", " ")})` : "";
  return `${laneName(lane, voyage)}: ${lane.length} ${lane.cargo ? cardName(lane.cargo) : "of any one colour"}${tags}.`;
}

export const describePayment = ({ cargo, cargoCount, moonCount }: PaymentOption) =>
  joinWords([
    ...(cargoCount > 0 ? [cardCount(cargoCount, cargo)] : []),
    ...(moonCount > 0 ? [cardCount(moonCount, "moon")] : []),
  ]);

export const playerName = (game: GameView, id: PlayerId) =>
  id === game.you ? "You" : game.players.find((p) => p.id === id)?.name ?? "Someone";

export function turnText(game: GameView) {
  if (game.phase === "over") return termsOf(game.voyage).ending;
  const choosing = game.players.filter((p) => p.choosing);
  if (game.legal.must) return game.phase === "setup" ? "Make your first choice" : "Your turn: make a choice";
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
  const entry = game.log.findLast((e) => ["took", "blind", "lit", "kept", "passed", "note"].includes(e.kind));
  return entry && game.phase !== "setup" ? logSentence(game, entry) : "";
}

export function logSentence(game: GameView, entry: LogEntry) {
  if (entry.kind === "swept") return "Three locomotives were face up, so all five cards were replaced.";
  if (entry.kind === "note" && entry.player === null) return entry.text;
  const who = playerName(game, entry.player!);
  switch (entry.kind) {
    case "took": return `${who} took ${entry.card === "moon" ? "a face-up locomotive" : `${entry.card === "copper" ? "an" : "a"} ${cardName(entry.card)} card`}.`;
    case "blind": return `${who} drew from the deck.`;
    case "lit": {
      const lane = laneById(entry.lane, game.voyage);
      return `${who} claimed ${lane ? laneName(lane, game.voyage) : "a route"} for ${count(entry.points, "point")}.`;
    }
    case "kept": return `${who} kept ${count(entry.count, "ticket")}.`;
    case "note": return `${who} ${entry.text}.`;
    case "passed": return `${who} passed.`;
    case "lastTurns": return `${who === "You" ? "You are" : `${who} is`} nearly out of trains. Everyone gets one last turn.`;
  }
}
