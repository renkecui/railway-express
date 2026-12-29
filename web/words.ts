/** How the game says things. */
import type { Lane } from "../shared/chart.ts";
import { chartOf, HOME } from "../shared/expansions/index.ts";
import type { CommissionView, GameView, LogEntry, PaymentOption, PlayerId, Tide, Voyage } from "../shared/types.ts";
import { cardName } from "./symbols.tsx";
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

// Each of these speaks of the home archipelago unless told which voyage it is on.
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

export const TIDE_WORDS: Record<Tide, { name: string; shoals: string }> = {
  high: { name: "High", shoals: "Shoal lanes cost 1 less" },
  falling: { name: "Falling", shoals: "Shoal lanes cost the usual" },
  low: { name: "Low", shoals: "Shoal lanes are closed" },
  rising: { name: "Rising", shoals: "Shoal lanes cost the usual" },
};

const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

/** TIDE_WORDS in the words of the chart. */
export function tideWords(tide: Tide, voyage = AT_HOME) {
  const { tides, shoals } = termsOf(voyage);
  return { name: tides[tide], shoals: TIDE_WORDS[tide].shoals.replace("Shoal lanes", capital(shoals)) };
}

export function describeLane(lane: Lane, tide: Tide, voyage = AT_HOME) {
  const tags = lane.tags?.length ? ` (${lane.tags.join(", ").replaceAll("-", " ")})` : "";
  const cargo = lane.cargo ? cardName(lane.cargo) : "of any one cargo";
  const shoal = lane.shoal ? ` ${tideWords(tide, voyage).shoals}.` : "";
  return `${laneName(lane, voyage)}: ${lane.length} ${cargo}${tags}.${shoal}`;
}

export const describePayment = ({ cargo, cargoCount, moonCount }: PaymentOption) =>
  joinWords([
    ...(cargoCount > 0 ? [`${cargoCount} ${cardName(cargo)}`] : []),
    ...(moonCount > 0 ? [`${moonCount} moonlight`] : []),
  ]);

export const playerName = (game: GameView, id: PlayerId) =>
  id === game.you ? "You" : game.players.find((p) => p.id === id)?.name ?? "Someone";

export function turnText(game: GameView) {
  if (game.phase === "over") return termsOf(game.voyage).ending;
  const choosing = game.players.filter((p) => p.choosing);
  if (game.legal.must) return game.phase === "setup" ? "Make your first choice" : "Your turn: make a choice";
  if (game.offer) return game.phase === "setup" ? "Choose your commissions" : "Your turn: choose commissions";
  if (game.phase === "setup") return `Waiting for ${joinWords(choosing.map((p) => p.name))} to choose`;
  if (game.current === game.you) return "Your turn";
  return game.current ? `${playerName(game, game.current)} to play` : "";
}

export function logSentence(game: GameView, entry: LogEntry) {
  if (entry.kind === "tide") return `The ${termsOf(game.voyage).tide} is now ${tideWords(entry.tide, game.voyage).name.toLowerCase()}.`;
  if (entry.kind === "note" && entry.player === null) return entry.text;
  const who = playerName(game, entry.player!);
  switch (entry.kind) {
    case "swept":
      return `${who} swept ${entry.count} ${cardName(entry.card)}${entry.extra > 0 ? ` and drew ${entry.extra} more` : ""}.`;
    case "blind": return `${who} drew ${count(entry.count, "card")} from the deck.`;
    case "lit": {
      const lane = laneById(entry.lane, game.voyage);
      return `${who} lit ${lane ? laneName(lane, game.voyage) : "a lane"} for ${count(entry.points, "point")}.`;
    }
    case "kept": return `${who} kept ${count(entry.count, "commission")}.`;
    case "note": return `${who} ${entry.text}.`;
    case "passed": return `${who} passed.`;
    case "lastTurns": return `${who === "You" ? "You are" : `${who} is`} nearly out of lanterns. Everyone else gets one last turn.`;
  }
}
