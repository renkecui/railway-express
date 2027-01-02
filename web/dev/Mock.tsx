/**
 * Every screen without a server: /?mock=lobby, guest, offer, more, game, second, waiting, absent, busy, lost, last, pass, over, error, failed, connecting.
 * Whatever is sent is answered a moment later, as a server would. The lobby takes the new map and add-ons, and a game
 * played by bots goes on with the move.
 */
import { useMemo, useState } from "react";
import { CARGOES, COMMISSIONS, LANE_POINTS, LANES } from "../../shared/chart.ts";
import { chooseAction } from "../../shared/bot.ts";
import { applyAction, createGame, viewFor, waitingOn, type GameState } from "../../shared/game.ts";
import type { ClientMessage, CommissionView, FinalScore, GameView, Legal, PaymentOption, RoomView, Seat } from "../../shared/types.ts";
import { RoomScreen } from "../Room.tsx";
import type { Status } from "../useRoom.ts";

const names = ["Ines", "Tobias", "Wilhelmina Oakes", "Pim", "Sable"];
const ids = names.map((_, i) => `p${i}`);
const seats: Seat[] = names.map((name, i) => ({ id: ids[i]!, name, bot: i === 3, connected: i !== 2, autopilot: false }));

const lit: Record<string, string> = {
  "seattle-helena": "p0", "helena-omaha": "p0", "omaha-chicago": "p0", "chicago-pittsburgh": "p0",
  "losangeles-elpaso": "p1", "elpaso-houston": "p1", "houston-neworleans": "p1", "neworleans-miami": "p1",
  "duluth-toronto": "p2", "toronto-montreal": "p2", "montreal-boston": "p2",
  "raleigh-nashville": "p3", "nashville-atlanta": "p3", "newyork-washington": "p3", "washington-raleigh": "p3",
  "sanfrancisco-saltlake": "p4", "saltlake-denver": "p4", "denver-kansascity": "p4",
};
const placed = (id: string) => LANES.reduce((sum, l) => sum + (lit[l.id] === id ? l.length : 0), 0);
const points = (id: string) => LANES.reduce((sum, l) => sum + (lit[l.id] === id ? LANE_POINTS[l.length]! : 0), 0);
const hand = { plum: 1, pearl: 3, azure: 0, amber: 4, copper: 2, jet: 3, coral: 2, kelp: 1, moon: 2 };
const nothing: Legal = { take: [], blind: false, light: {}, commissions: false, pass: false, choices: [], must: false };
const commission = (id: string, done = false): CommissionView => ({ ...COMMISSIONS.find((c) => c.id === id)!, done });

function legalFor(): Legal {
  const light: Record<string, PaymentOption[]> = {};
  for (const lane of LANES) {
    if (lit[lane.id]) continue;
    const cost = lane.length;
    const options = (lane.cargo ? [lane.cargo] : CARGOES)
      .filter((c) => hand[c] > 0 && hand[c] + hand.moon >= cost)
      .map((cargo) => ({ cargo, cargoCount: Math.min(cost, hand[cargo]), moonCount: Math.max(0, cost - hand[cargo]) }));
    if (options.length) light[lane.id] = options;
  }
  return { take: ["coral", "pearl", "moon"], blind: true, light, commissions: true, pass: false, choices: [], must: false };
}

const playing: GameView = {
  phase: "playing", you: "p0", voyage: { chart: "", addons: [] }, extras: { status: null, tallies: [], marks: [] }, cargo: {}, closed: [], shared: [], current: "p0", round: 9, drawn: false,
  players: names.map((name, i) => ({ id: ids[i]!, name, cards: 13 - i * 2, lanterns: 45 - placed(ids[i]!), commissions: 4 - (i % 2), score: points(ids[i]!), choosing: false })),
  market: ["coral", "pearl", "coral", "moon", "coral"], deck: 41, commissionPile: 19, hand,
  commissions: [commission("helena>losangeles"), commission("denver>pittsburgh"), commission("seattle>newyork"), commission("denver>elpaso")],
  offer: null, lit,
  lastTurns: null, legal: legalFor(), final: null,
  log: [
    { n: 1, kind: "kept", player: "p0", count: 3 }, { n: 2, kind: "blind", player: "p1" },
    { n: 3, kind: "took", player: "p2", card: "kelp" }, { n: 4, kind: "lit", player: "p0", lane: "seattle-helena", points: 15 },
    { n: 5, kind: "lit", player: "p4", lane: "saltlake-denver", points: 4 }, { n: 6, kind: "swept" }, { n: 7, kind: "passed", player: "p3" },
    { n: 8, kind: "took", player: "p4", card: "moon" },
  ],
};

const score = (i: number, lanes: number, longestPath: number, pathBonus: number, commissions: CommissionView[]): FinalScore => {
  const commissionPoints = commissions.reduce((sum, c) => sum + (c.done ? c.value : -c.value), 0);
  return { player: ids[i]!, lanes, longestPath, pathBonus, bonuses: [], team: null, commissions, commissionPoints, total: lanes + pathBonus + commissionPoints, winner: i === 0 };
};
const final = [
  score(0, 41, 22, 10, [commission("seattle>newyork", true), commission("denver>pittsburgh", true)]),
  score(1, 44, 19, 0, [commission("losangeles>miami", true), commission("dallas>newyork")]),
  score(2, 25, 11, 0, [commission("duluth>elpaso")]),
  score(3, 33, 14, 0, [commission("newyork>atlanta", true)]),
  score(4, 28, 9, 0, [commission("denver>elpaso", true), commission("chicago>santafe")]),
];

const setup: GameView = {
  ...playing, phase: "setup", current: null, lit: {}, legal: nothing, commissions: [], log: [],
  hand: { plum: 1, pearl: 0, azure: 0, amber: 0, copper: 0, jet: 0, coral: 1, kelp: 2, moon: 0 },
  players: playing.players.map((p, i) => ({ ...p, cards: 4, lanterns: 45, commissions: i === 1 ? 2 : 0, score: 0, choosing: i !== 1 })),
  offer: { commissions: ["vancouver>montreal", "calgary>phoenix", "kansascity>houston"].map((id) => commission(id)), min: 2 },
};
const games: Record<string, GameView | null> = {
  lobby: null, guest: null, game: playing, busy: playing, lost: playing, error: playing, offer: setup,
  second: { ...playing, drawn: true, legal: { ...nothing, take: ["coral", "pearl"], blind: true } },
  more: { ...playing, legal: nothing, offer: { commissions: ["boston>miami", "toronto>miami", "winnipeg>houston"].map((id) => commission(id)), min: 1 } },
  waiting: { ...playing, current: "p1", legal: nothing },
  absent: { ...playing, current: "p2", legal: nothing },
  last: { ...playing, lastTurns: 3, legal: legalFor() },
  pass: { ...playing, market: [], deck: 0, legal: { ...nothing, pass: true } },
  empty: { ...playing, market: [], deck: 0, commissionPile: 0, legal: { ...nothing, pass: true } },
  over: { ...playing, phase: "over", current: null, legal: nothing, final },
};
const statuses: Record<string, Status> = { busy: "waiting", lost: "reconnecting", failed: "failed", connecting: "connecting" };

/** A real game played by bots for a while: ?mock=voyage&chart=india&addons=storm-dice&moves=60&players=4&until=must (or absent) */
function voyageGame(): GameState {
  const query = new URLSearchParams(window.location.search);
  const voyage = { chart: query.get("chart") ?? "", addons: query.get("addons")?.split(",").filter(Boolean) ?? [] };
  const wanted = Number(query.get("moves") ?? 70), until = query.get("until");
  let s = createGame(names.slice(0, Number(query.get("players") ?? 4)).map((name, i) => ({ id: ids[i]!, name })), Number(query.get("seed") ?? 5), voyage);
  for (let n = 0; n < 2000 && waitingOn(s).length > 0; n++) {
    const player = waitingOn(s)[0]!;
    const view = viewFor(s, "p0");
    if (until === "absent" && n >= wanted && player === "p2") break;
    if (until !== "over" && until !== "absent" && n >= wanted && player === "p0" && (until === "must" ? view.legal.must : view.legal.blind)) break;
    s = play(s, player, chooseAction(viewFor(s, player)));
  }
  return s;
}

function play(s: GameState, player: string, action: Parameters<typeof applyAction>[2]): GameState {
  const next = applyAction(s, player, action);
  if (!next.ok) throw new Error(next.error);
  return next.state;
}

/** Your move, then the bots' until you are needed again. */
function playOn(s: GameState, action: Parameters<typeof applyAction>[2]): ReturnType<typeof applyAction> {
  const yours = applyAction(s, "p0", action);
  if (!yours.ok) return yours;
  s = yours.state;
  for (let n = 0; n < 2000 && waitingOn(s).length > 0 && !waitingOn(s).includes("p0"); n++) s = play(s, waitingOn(s)[0]!, chooseAction(viewFor(s, waitingOn(s)[0]!)));
  return { ok: true, state: s };
}

const ANSWER_AFTER = 300;

export default function Mock({ name }: { name: string }) {
  const [error, setError] = useState(name === "error" ? "That route is already claimed." : name === "failed" ? "This table is full." : null);
  // ?status=reconnecting and the like show any screen while the table is out of reach.
  const [status, setStatus] = useState<Status>(() => (new URLSearchParams(window.location.search).get("status") as Status | null) ?? statuses[name] ?? "ready");
  const [state, setState] = useState(() => (name === "voyage" ? voyageGame() : null));
  const [lobbyVoyage, setLobbyVoyage] = useState(() => ({ chart: new URLSearchParams(window.location.search).get("chart") ?? "", addons: [] as string[] }));
  const voyage = useMemo(() => state && viewFor(state, "p0"), [state]);
  const room: RoomView | null = voyage
    ? { code: "KELP42", host: "p0", you: "p0", seats: seats.slice(0, voyage.players.length), voyage: voyage.voyage, game: voyage }
    : name in games
    ? { code: "KELP42", host: name === "guest" ? "p1" : "p0", you: "p0", seats: games[name] ? seats : seats.slice(0, 4), voyage: lobbyVoyage, game: games[name]! }
    : null;
  function send(message: ClientMessage) {
    if (status !== "ready") return;
    console.info("sent", JSON.stringify(message));
    setError(null);
    setStatus("waiting");
    // Other news can come before the answer, such as a player coming back: here the same game, sent again.
    if (state) window.setTimeout(() => setState((s) => s && { ...s }), ANSWER_AFTER / 2);
    window.setTimeout(() => {
      if (message.t === "voyage") setLobbyVoyage(message.voyage);
      if (message.t === "act" && state) {
        const next = playOn(state, message.action);
        if (next.ok) setState(next.state);
        else setError(next.error);
      }
      setStatus("ready");
    }, ANSWER_AFTER);
  }
  return <RoomScreen code="KELP42" onLeaveSeat={() => {}} connection={{ room, status, error, send }} />;
}
