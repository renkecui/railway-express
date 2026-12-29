/** Every screen without a server: /?mock=lobby, guest, offer, more, game, low, waiting, busy, lost, last, pass, over, error, failed, connecting */
import { useState } from "react";
import { COMMISSIONS, LANES, type Cargo } from "../../shared/chart.ts";
import { chooseAction } from "../../shared/bot.ts";
import { applyAction, createGame, viewFor, waitingOn } from "../../shared/game.ts";
import type { CommissionView, FinalScore, GameView, Legal, PaymentOption, RoomView, Seat, Tide } from "../../shared/types.ts";
import { RoomScreen } from "../Room.tsx";
import type { Status } from "../useRoom.ts";

const names = ["Ines", "Tobias", "Wilhelmina Oakes", "Pim", "Sable"];
const ids = names.map((_, i) => `p${i}`);
const seats: Seat[] = names.map((name, i) => ({ id: ids[i]!, name, bot: i === 3, connected: i !== 2, autopilot: false }));

const lit: Record<string, string> = {
  "wrenhaven-cinder": "p0", "cinder-midwater": "p0", "midwater-gannet-2": "p0", "gannet-osprey": "p0",
  "wrenhaven-cinder-2": "p1", "wrenhaven-merrow": "p1", "merrow-candle": "p1", "candle-hollowell": "p1",
  "bellwether-ivory": "p2", "varr-ivory": "p2", "coldharbour-rushlight": "p2",
  "ombry-quillon": "p3", "quillon-ashby": "p3", "farrow-ashby": "p3",
  "skerrin-last": "p4", "tamsin-last": "p4",
};
const hand = { coral: 2, amber: 4, kelp: 1, azure: 0, pearl: 3, plum: 1, moon: 2 };
const nothing: Legal = { sweep: [], blind: false, light: {}, commissions: false, pass: false, choices: [], must: false };
const commission = (id: string, done = false): CommissionView => ({ ...COMMISSIONS.find((c) => c.id === id)!, done });

function legalFor(tide: Tide): Legal {
  const light: Record<string, PaymentOption[]> = {};
  for (const lane of LANES) {
    if (lit[lane.id] || (lane.shoal && tide === "low")) continue;
    const cost = lane.length - (lane.shoal && tide === "high" ? 1 : 0);
    const options = (lane.cargo ? [lane.cargo] : (["coral", "amber", "kelp", "azure", "pearl", "plum"] as Cargo[]))
      .filter((c) => hand[c] > 0 && hand[c] + hand.moon >= cost)
      .map((cargo) => ({ cargo, cargoCount: Math.min(cost, hand[cargo]), moonCount: Math.max(0, cost - hand[cargo]) }));
    if (options.length) light[lane.id] = options;
  }
  return { sweep: ["coral", "pearl", "moon"], blind: true, light, commissions: true, pass: false, choices: [], must: false };
}

const playing: GameView = {
  phase: "playing", you: "p0", voyage: { chart: "", addons: [] }, extras: { status: null, tallies: [], marks: [] }, cargo: {}, closed: [], shared: [], current: "p0", tide: "high", round: 9,
  players: names.map((name, i) => ({ id: ids[i]!, name, cards: 13 - i * 2, lanterns: 21 - i, commissions: 3 + (i % 2), score: [17, 25, 9, 13, 11][i]!, choosing: false })),
  market: ["coral", "pearl", "coral", "moon", "coral"], deck: 41, commissionPile: 19, hand,
  commissions: [commission("cinder>gannet", true), commission("wrenhaven>last"), commission("pellin>osprey"), commission("merrow>midwater")],
  offer: null, lit,
  lastTurns: null, legal: legalFor("high"), final: null,
  log: [
    { n: 1, kind: "kept", player: "p0", count: 3 }, { n: 2, kind: "blind", player: "p1", count: 2 },
    { n: 3, kind: "swept", player: "p2", card: "kelp", count: 1, extra: 1 }, { n: 4, kind: "lit", player: "p0", lane: "wrenhaven-cinder", points: 3 },
    { n: 5, kind: "lit", player: "p4", lane: "skerrin-last", points: 2 }, { n: 6, kind: "tide", tide: "rising" }, { n: 7, kind: "passed", player: "p3" },
    { n: 8, kind: "swept", player: "p4", card: "amber", count: 3, extra: 0 }, { n: 9, kind: "tide", tide: "high" },
  ],
};

const score = (i: number, lanes: number, longestPath: number, pathBonus: number, commissions: CommissionView[]): FinalScore => {
  const commissionPoints = commissions.reduce((sum, c) => sum + (c.done ? c.value : -c.value), 0);
  return { player: ids[i]!, lanes, longestPath, pathBonus, bonuses: [], team: null, commissions, commissionPoints, total: lanes + pathBonus + commissionPoints, winner: i === 0 };
};
const final = [
  score(0, 41, 22, 10, [commission("wrenhaven>last", true), commission("cinder>gannet", true)]),
  score(1, 44, 19, 0, [commission("fogmere>gannet", true), commission("brack>quillon")]),
  score(2, 25, 11, 0, [commission("quillon>sorrel")]),
  score(3, 33, 14, 0, [commission("ivory>skerrin", true)]),
  score(4, 28, 9, 0, [commission("ashby>last", true), commission("farrow>tamsin", true)]),
];

const setup: GameView = {
  ...playing, phase: "setup", current: null, lit: {}, legal: nothing, commissions: [], log: [],
  hand: { coral: 1, amber: 0, kelp: 2, azure: 0, pearl: 0, plum: 1, moon: 0 },
  players: playing.players.map((p, i) => ({ ...p, cards: 4, lanterns: 30, commissions: i === 1 ? 2 : 0, score: 0, choosing: i !== 1 })),
  offer: { commissions: ["fogmere>farrow", "candle>sorrel", "quillon>hollowell", "osprey>bellwether"].map((id) => commission(id)), min: 2 },
};
const games: Record<string, GameView | null> = {
  lobby: null, guest: null, game: playing, busy: playing, lost: playing, error: playing, offer: setup,
  low: { ...playing, tide: "low", legal: legalFor("low") },
  more: { ...playing, legal: nothing, offer: { commissions: ["brack>thistlay", "ivory>skerrin", "cinder>tamsin"].map((id) => commission(id)), min: 1 } },
  waiting: { ...playing, tide: "falling", current: "p2", legal: nothing },
  last: { ...playing, tide: "rising", lastTurns: 3, legal: legalFor("rising") },
  pass: { ...playing, market: [], deck: 0, legal: { ...nothing, pass: true } },
  over: { ...playing, phase: "over", current: null, legal: nothing, final },
};
const statuses: Record<string, Status> = { busy: "waiting", lost: "reconnecting", failed: "failed", connecting: "connecting" };

/** A real game played by bots for a while: ?mock=voyage&chart=india&addons=storm-dice&moves=60&players=4&until=must */
function voyageGame(): GameView {
  const query = new URLSearchParams(window.location.search);
  const voyage = { chart: query.get("chart") ?? "", addons: query.get("addons")?.split(",").filter(Boolean) ?? [] };
  const wanted = Number(query.get("moves") ?? 70), until = query.get("until");
  let s = createGame(names.slice(0, Number(query.get("players") ?? 4)).map((name, i) => ({ id: ids[i]!, name })), Number(query.get("seed") ?? 5), voyage);
  for (let n = 0; n < 2000 && waitingOn(s).length > 0; n++) {
    const player = waitingOn(s)[0]!;
    const view = viewFor(s, "p0");
    if (until !== "over" && n >= wanted && player === "p0" && (until === "must" ? view.legal.must : view.legal.blind)) break;
    const next = applyAction(s, player, chooseAction(viewFor(s, player)));
    if (!next.ok) throw new Error(next.error);
    s = next.state;
  }
  return viewFor(s, "p0");
}

export default function Mock({ name }: { name: string }) {
  const [error, setError] = useState(name === "error" ? "That lane has just been lit by someone else." : name === "failed" ? "This table is full." : null);
  const [voyage] = useState(() => (name === "voyage" ? voyageGame() : null));
  const chart = new URLSearchParams(window.location.search).get("chart") ?? "";
  const room: RoomView | null = voyage
    ? { code: "KELP42", host: "p0", you: "p0", seats: seats.slice(0, voyage.players.length), voyage: voyage.voyage, game: voyage }
    : name in games
    ? { code: "KELP42", host: name === "guest" ? "p1" : "p0", you: "p0", seats: games[name] ? seats : seats.slice(0, 4), voyage: { chart, addons: [] }, game: games[name]! }
    : null;
  return (
    <RoomScreen code="KELP42" onLeaveSeat={() => {}}
      connection={{ room, status: statuses[name] ?? "ready", error, send: (m) => { console.info("sent", JSON.stringify(m)); setError(null); } }} />
  );
}
