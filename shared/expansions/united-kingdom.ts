import { CARGOES, LANE_POINTS, type Cargo, type Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, STANDARD, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import { CARD_NAMES, type Card, type Choice, type Hand, type PaymentOption, type PlayerId } from "../types.ts";
import { cheapestWay, isJoined, joinedCount, stillFree, twinOf } from "./france-ways.ts";

type TechId = "wales" | "ireland" | "scotland" | "stoker" | "boiler" | "propellers" | "booster" | "lagging" | "turbines" | "heading" | "right"
  | "thermo" | "tenders" | "risky" | "beam" | "diesel";
interface Technology { id: TechId; name: string; short: string; cost: number; copies: number; does: string }

/** Names, costs, copies and effects are those of the published rulebook; the last five are its advanced technologies. */
export const TECHNOLOGIES: readonly Technology[] = [
  { id: "wales", name: "Wales Concession", short: "Wales", cost: 1, copies: 4, does: "Claim routes into Wales." },
  { id: "ireland", name: "Ireland Concession", short: "Ireland", cost: 1, copies: 4, does: "Claim routes into Ireland." },
  { id: "scotland", name: "Scotland Concession", short: "Scotland", cost: 1, copies: 4, does: "Claim routes into Scotland." },
  { id: "stoker", name: "Mechanical Stoker", short: "Stoker", cost: 1, copies: 4, does: "Claim routes of 3 spaces." },
  { id: "boiler", name: "Superheated Steam Boiler", short: "Boiler", cost: 2, copies: 4, does: "Claim routes of 4, 5 and 6 spaces." },
  { id: "propellers", name: "Propellers", short: "Propellers", cost: 2, copies: 4, does: "Claim ferries." },
  { id: "booster", name: "Booster", short: "Booster", cost: 2, copies: 4, does: "Any 3 cards, not 4, count as a locomotive." },
  { id: "lagging", name: "Boiler Lagging", short: "Lagging", cost: 2, copies: 4, does: "Score 1 more point for every route you claim from now on." },
  { id: "turbines", name: "Steam Turbines", short: "Turbines", cost: 2, copies: 4, does: "Score 2 more points for every ferry you claim from now on." },
  { id: "heading", name: "Double Heading", short: "Heading", cost: 4, copies: 4, does: "Score 2 points at the end for each ticket you completed." },
  { id: "right", name: "Right of Way", short: "Right of Way", cost: 4, copies: 1, does: "Claim a route that another player already owns, at its usual price in cards and trains. You both own it. The card then goes back." },
  { id: "thermo", name: "Thermocompressor", short: "Thermo", cost: 1, copies: 1, does: "Claim two routes this turn. The card then goes back." },
  { id: "tenders", name: "Water Tenders", short: "Tenders", cost: 2, copies: 2, does: "Draw a third card whenever you draw two from the deck." },
  { id: "risky", name: "Risky Contracts", short: "Risky", cost: 2, copies: 1, does: "At the end score 20 points if nobody completed more tickets than you, or lose 20." },
  { id: "beam", name: "Equalising Beam", short: "Beam", cost: 2, copies: 1, does: "At the end score 15 points if nobody has a longer path than you, or lose 15." },
  { id: "diesel", name: "Diesel Power", short: "Diesel", cost: 3, copies: 1, does: "Every route costs you 1 card less, but at least 1. A ferry still takes its locomotive." },
];
/** The deck has this many more locomotives than usual. */
const EXTRA_LOCOMOTIVES = 6;
const SWAP = "swap";
/** Not for sale once the deck has been shuffled again. */
const GAMBLES: ReadonlySet<TechId> = new Set(["risky", "beam"]);
const tech = (id: TechId) => TECHNOLOGIES.find((x) => x.id === id)!;
const LANDS = ["wales", "ireland", "scotland"] as const;

interface Data {
  owned: Record<PlayerId, TechId[]>;
  /** The current player has bought a card this turn. */
  bought: boolean;
  /** Thermocompressor: bought, then waiting for the second route. */
  twice: "bought" | "second" | null;
  /** route id -> players who own it beside the first owner */
  rights: Record<string, PlayerId[]>;
}
type T = Table<Data>;

const has = (t: T, player: PlayerId, id: TechId) => t.data.owned[player]!.includes(id);
const holds = (t: T, player: PlayerId, lane: Lane) => t.lit[lane.id] === player || (t.data.rights[lane.id]?.includes(player) ?? false);
const isFerry = (lane: Lane) => lane.tags?.includes("ferry") ?? false;
/** This many cards of any kind count as a locomotive. */
const rate = (t: T, p: PlayerState) => (has(t, p.id, "booster") ? 3 : 4);

/** Technologies without which nobody may claim the route. */
function needed(lane: Lane): TechId[] {
  const tags = lane.tags ?? [];
  return [
    ...LANDS.filter((land) => tags.includes(land)), ...(isFerry(lane) ? ["propellers" as const] : []),
    ...(lane.length === 3 ? ["stoker" as const] : lane.length > 3 ? ["boiler" as const] : []),
  ];
}
const missing = (t: T, p: PlayerState, lane: Lane) => needed(lane).filter((id) => !has(t, p.id, id));

interface Pile { card: Card; count: number }
const listed = (piles: readonly Pile[]) => list(piles.map(({ card, count }) => (card === "moon" ? `${count} locomotive${count === 1 ? "" : "s"}` : `${count} ${CARD_NAMES[card]}`)));

/** So many cards from the hand, the scarcest colours first. Null if there are too few. */
function anyCards(hand: Hand, count: number): Pile[] | null {
  const piles: Pile[] = [];
  for (const cargo of [...CARGOES].sort((a, b) => hand[a] - hand[b])) {
    const taken = Math.min(count, hand[cargo]);
    if (taken > 0) piles.push({ card: cargo, count: taken });
    count -= taken;
  }
  return count === 0 ? piles : null;
}

/** What a technology card costs this player: locomotives first, then other cards in their place. Null if it is too much. */
function price(t: T, p: PlayerState, cost: number): Pile[] | null {
  const moon = Math.min(p.hand.moon, cost);
  const others = anyCards(p.hand, (cost - moon) * rate(t, p));
  return others && [...(moon > 0 ? [{ card: "moon" as const, count: moon }] : []), ...others];
}

const cardsFor = (t: T, p: PlayerState, lane: Lane) => Math.max(1, lane.length - (has(t, p.id, "diesel") ? 1 : 0));

/** Every way to pay for the route. Other cards stand in for locomotives only when there is no way without. */
function ways(t: T, p: PlayerState, lane: Lane, hand: Hand = p.hand): PaymentOption[] {
  const total = cardsFor(t, p, lane);
  const colours: readonly Cargo[] = lane.cargo ? [lane.cargo] : CARGOES;
  const wanted: PaymentOption[] = colours.map((cargo) => {
    const cargoCount = Math.min(hand[cargo], total - (isFerry(lane) ? 1 : 0));
    return { cargo, cargoCount, moonCount: total - cargoCount };
  }).filter((o) => o.cargoCount > 0);
  wanted.push({ cargo: "moon", cargoCount: 0, moonCount: total });
  const plain = wanted.filter((o) => o.moonCount <= hand.moon);
  if (plain.length > 0) return plain;
  const least = Math.min(...wanted.map((o) => o.moonCount));
  return wanted.filter((o) => o.moonCount === least).flatMap((o) => {
    const short = o.moonCount - hand.moon, count = short * rate(t, p);
    const others = anyCards(o.cargo === "moon" ? hand : { ...hand, [o.cargo]: hand[o.cargo] - o.cargoCount }, count);
    return others ? [{ ...o, moonCount: hand.moon, with: SWAP, label: `with ${listed(others)} as ${short === 1 ? "a locomotive" : `${short} locomotives`}`, worth: -0.9 * count }] : [];
  });
}

const pointsFor = (t: T, p: PlayerState, lane: Lane, points: number) =>
  points + (has(t, p.id, "lagging") ? 1 : 0) + (isFerry(lane) && has(t, p.id, "turbines") ? 2 : 0);

/** Pays for the cards that stand in for locomotives. The others have been spent by now. */
function spendSwapped(t: T, p: PlayerState, lane: Lane, way: PaymentOption): void {
  if (way.with !== SWAP) return;
  const short = cardsFor(t, p, lane) - way.cargoCount - way.moonCount;
  for (const { card, count } of anyCards(p.hand, short * rate(t, p))!) t.spend(p, card, count);
}

/** Claims a route outside the usual action: the second of a turn, or one that somebody else owns. */
function claim(t: T, p: PlayerState, lane: Lane, cargo: string): void {
  const way = ways(t, p, lane).find((o) => o.cargo === cargo)!;
  if (way.cargoCount > 0) t.spend(p, way.cargo, way.cargoCount);
  if (way.moonCount > 0) t.spend(p, "moon", way.moonCount);
  spendSwapped(t, p, lane, way);
  const points = pointsFor(t, p, lane, LANE_POINTS[lane.length]!);
  p.lanterns -= lane.length;
  p.lanePoints += points;
  const beside = t.lit[lane.id] !== undefined;
  if (beside) (t.data.rights[lane.id] ??= []).push(p.id);
  else t.lit[lane.id] = p.id;
  t.note(p.id, `claimed ${nameOf(t, lane)} ${beside ? "by Right of Way" : "as a second route"} for ${points} point${points === 1 ? "" : "s"}`);
}
const nameOf = (t: T, lane: Lane) => `${t.island(lane.from).name} to ${t.island(lane.to).name}`;
const able = (t: T, p: PlayerState, lane: Lane) => p.lanterns >= lane.length && missing(t, p, lane).length === 0;

/** One choice for each way to pay for each of the routes. */
function claimChoices(t: T, p: PlayerState, lanes: readonly Lane[], hand: Hand, rest: Pick<Choice, "group" | "endsTurn"> & { id: string; note: string; worth: (lane: Lane) => number }): Choice[] {
  return lanes.flatMap((lane) => ways(t, p, lane, hand).map((way) => ({
    id: `${rest.id} ${lane.id} ${way.cargo}`, label: `${nameOf(t, lane)}: ${lane.length}`, at: lane.id, group: rest.group, endsTurn: rest.endsTurn, worth: rest.worth(lane) + (way.worth ?? 0),
    detail: `${rest.note}Pay ${listed([{ card: way.cargo, count: way.cargoCount }, { card: "moon" as const, count: way.moonCount }].filter((x) => x.count > 0)) || "no locomotives"}${way.label ? `, ${way.label}` : ""}.`,
  })));
}
const secondRoutes = (t: T, p: PlayerState) =>
  claimChoices(t, p, t.chart.lanes.filter((l) => stillFree(t, p.id, l) && able(t, p, l)), p.hand, { id: "second", group: "Claim a second route", endsTurn: false, note: "", worth: (l) => LANE_POINTS[l.length]! });

function rightOfWay(t: T, p: PlayerState): Choice[] {
  const cost = price(t, p, tech("right").cost);
  if (!cost) return [];
  const hand = { ...p.hand };
  for (const { card, count } of cost) hand[card] -= count;
  const taken = t.chart.lanes.filter((l) => {
    const twin = twinOf(t, l);
    return t.lit[l.id] !== undefined && !holds(t, p.id, l) && !(twin && holds(t, p.id, twin)) && able(t, p, l);
  });
  return claimChoices(t, p, taken, hand, { id: "right", group: "Use Right of Way", endsTurn: true, note: `The card costs ${listed(cost)}. For the route: `, worth: () => -5 });
}

/** For each missing technology, the ticket points that wait for it. */
function wanted(t: T, p: PlayerState): Map<TechId, number> {
  const want = new Map<TechId, number>();
  for (const id of p.commissions) {
    const c = t.commission(id);
    if (isJoined(t, p.id, c)) continue;
    const way = cheapestWay(t, c.from, c.to, (lane) => (holds(t, p.id, lane) ? 0 : !stillFree(t, p.id, lane) ? Infinity
      : lane.length + missing(t, p, lane).reduce((sum, m) => sum + tech(m).cost, 0)));
    if (!way) continue;
    const ahead = way.lanes.filter((l) => !holds(t, p.id, l));
    if (ahead.reduce((sum, l) => sum + l.length, 0) > p.lanterns) continue;
    const gates = new Set(ahead.flatMap((l) => missing(t, p, l)));
    for (const gate of gates) want.set(gate, (want.get(gate) ?? 0) + (2 * c.value) / gates.size);
  }
  return want;
}

/** Honest guesses, in final points, for the bots. */
function worthOf(t: T, p: PlayerState, id: TechId, want: Map<TechId, number>, pay: Pile[]): number {
  if (want.has(id)) return want.get(id)!;
  const cost = pay.reduce((sum, { card, count }) => sum + count * (card === "moon" ? 2 : 0.8), 0);
  const rest = Math.min(p.lanterns, Math.min(...t.players.map((q) => q.lanterns)) + 4);
  if (id === "stoker" || id === "boiler") return rest >= 9 ? 9 - cost : -1;
  if (want.size > 0) return -1; // first things first
  const lanes = rest / 2.6;
  switch (id) {
    case "lagging": return lanes - cost;
    case "heading": return 1.6 * p.commissions.length - cost;
    case "tenders": return 0.7 * lanes - cost;
    case "diesel": return lanes - cost;
    default: return -1;
  }
}

const twist = defineTwist<Data>({
  setup(t) {
    for (const p of t.players) t.gain(p, "moon");
    return { owned: Object.fromEntries(t.players.map((p) => [p.id, []])), bought: false, twice: null, rights: {} };
  },
  blocked(t, p, lane) {
    const first = missing(t, p, lane);
    return first.length > 0 ? { why: `First buy: ${first.map((id) => tech(id).name).join(", ")}.` } : null;
  },
  payments: (t, p, lane) => ways(t, p, lane),
  points: (t, p, lane, _payment, points) => pointsFor(t, p, lane, points),
  lit(t, p, lane, payment) {
    spendSwapped(t, p, lane, payment);
    if (t.data.twice === "bought") t.data.twice = secondRoutes(t, p).length > 0 ? "second" : null;
  },
  drew(t, p, from) {
    if (!has(t, p.id, "tenders") || from.length < 2 || from.some((source) => source !== "deck")) return;
    const card = t.draw();
    if (card) { t.gain(p, card); t.note(p.id, "drew a third card with Water Tenders"); }
  },
  waiting: (t) => (t.data.twice === "second" ? [t.current.id] : []),
  choices(t, p) {
    if (t.phase !== "playing" || t.current.id !== p.id) return [];
    if (t.data.twice === "second") return [...secondRoutes(t, p), { id: "stop", label: "Claim no second route", group: "Claim a second route", endsTurn: false, worth: 0 }];
    if (t.data.bought) return [];
    const want = wanted(t, p);
    const taken = Object.values(t.data.owned).flat();
    return [...TECHNOLOGIES.flatMap(({ id, name, cost, copies, does }) => {
      if (t.reshuffled && GAMBLES.has(id)) return [];
      if (id === "right" || has(t, p.id, id) || taken.filter((o) => o === id).length >= copies) return [];
      const pay = price(t, p, cost);
      return pay ? [{ id, label: name, detail: `${does} You pay ${listed(pay)}.`, group: "Buy a technology card", endsTurn: false, worth: worthOf(t, p, id, want, pay) }] : [];
    }), ...rightOfWay(t, p)];
  },
  choose(t, p, id) {
    const [what = "", laneId, cargo = ""] = id.split(" ");
    if (what === "stop") { t.data.twice = null; return; }
    if (what === "second") {
      t.data.twice = null;
      claim(t, p, t.lane(laneId!), cargo);
      return;
    }
    const { name, cost } = tech(what as TechId);
    for (const { card, count } of price(t, p, cost)!) t.spend(p, card, count);
    if (what === "right") { claim(t, p, t.lane(laneId!), cargo); return; }
    t.data.owned[p.id]!.push(what as TechId);
    t.data.bought = true;
    if (what === "thermo") t.data.twice = "bought";
    t.note(p.id, `bought ${name}`);
  },
  turnEnd(t, p) {
    t.data.bought = false;
    t.data.twice = null;
    t.data.owned[p.id] = t.data.owned[p.id]!.filter((id) => id !== "thermo");
  },
  shared: (t, player) => Object.keys(t.data.rights).filter((id) => t.data.rights[id]!.includes(player)),
  final(t) {
    const joined = t.players.map((p) => joinedCount(t, p.id)), paths = t.players.map((p) => t.longestPath(p.id));
    // Unverified: that a tie for the most counts as having it.
    const gamble = (counts: number[], i: number, stake: number) => (counts[i]! > 0 && counts[i] === Math.max(...counts) ? stake : -stake);
    return t.players.map((p, i) => ({
      player: p.id, label: "Technology",
      points: (has(t, p.id, "heading") ? 2 * joined[i]! : 0) + (has(t, p.id, "risky") ? gamble(joined, i, 20) : 0) + (has(t, p.id, "beam") ? gamble(paths, i, 15) : 0),
    }));
  },
  view(t, you) {
    const lands = ["England", ...LANDS.filter((l) => has(t, you, l)).map((l) => tech(l).short)];
    const lengths = ["1", "2", ...(has(t, you, "stoker") ? ["3"] : []), ...(has(t, you, "boiler") ? ["4 to 6"] : [])];
    return {
      status: `You may claim routes of ${list(lengths)} spaces in ${list(lands)}, ${has(t, you, "propellers") ? "ferries too" : "but no ferries"}.`,
      tallies: t.players.map((p) => ({ player: p.id, label: "Technology", value: t.data.owned[p.id]!.map((id) => tech(id).short).join(", ") || "none" })),
      marks: Object.entries(t.data.rights).flatMap(([at, players]) => players.map((owner) => ({ at, text: "+", title: `${t.player(owner).name} owns this route too`, owner }))),
    };
  },
});
const list = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);

export const unitedKingdom: Expansion = {
  id: "united-kingdom", name: "Patent Office", inspiredBy: "Map Collection 5: United Kingdom",
  blurb: "Start with short routes in England, and buy technology cards to reach farther and cross the sea.",
  rules: [
    "At first you may claim only routes of 1 or 2 spaces inside England. Everything else needs technology cards: a concession for each other country the route touches, the stoker or the boiler for longer routes, and propellers for ferries.",
    "At the start of your turn, before your action, you may buy one technology card with locomotives.",
    "Any 4 cards count as a locomotive, both for technology cards and for routes. The cards of the colours you hold fewest of go first; the button says what you pay. For routes this is offered when you cannot pay otherwise.",
    "Ferries are the routes with a locomotive on one space: one of the cards you pay must be a locomotive.",
    ...TECHNOLOGIES.map((x) => `${x.name}, ${x.cost} locomotive${x.cost === 1 ? "" : "s"}: ${x.does[0]!.toLowerCase()}${x.does.slice(1)}${x.copies < 4 ? ` ${x.copies === 1 ? "There is only 1." : `There are only ${x.copies}.`}` : ""}`),
    `Everyone has 35 trains and starts with a locomotive as well as 4 cards. The deck holds ${EXTRA_LOCOMOTIVES} more locomotives than usual, and three face-up locomotives stay where they are.`,
    "Risky Contracts and the Equalising Beam cannot be bought once the deck has run out and been shuffled again.",
    "You are dealt 5 tickets and keep at least 3. With 3 or 4 players both routes of a double can be claimed.",
    "There is no bonus for the longest path, except through the Equalising Beam.",
  ],
  players: { min: 2, max: 4 },
  tuning: { lanterns: 35, setupOffer: 5, setupKeep: 3, pathPoints: 0, twinSeats: 3, moonSweep: false, moonWorth: 3, moonCards: STANDARD.moonCards + EXTRA_LOCOMOTIVES },
  twist,
  chart: chartFrom({
    places: {
      wick: "Wick @ 590,50 scotland", inverness: "Inverness @ 478,112 scotland", aberdeen: "Aberdeen @ 672,140 scotland port",
      fortwilliam: "Fort William @ 392,175 scotland", glasgow: "Glasgow @ 482,240 scotland", edinburgh: "Edinburgh @ 592,232 scotland",
      stranraer: "Stranraer @ 432,318 scotland", carlisle: "Carlisle @ 555,336 england", newcastle: "Newcastle @ 700,302 england",
      leeds: "Leeds @ 690,399 england", hull: "Hull @ 816,383 england port", liverpool: "Liverpool @ 582,436 england",
      nottingham: "Nottingham @ 748,462 england", birmingham: "Birmingham @ 654,496 england", norwich: "Norwich @ 930,432 england",
      cambridge: "Cambridge @ 843,483 england", bristol: "Bristol @ 640,575 england", london: "London @ 835,570 england port",
      dover: "Dover @ 935,594 england", southampton: "Southampton @ 738,605 england", plymouth: "Plymouth @ 520,604 england",
      penzance: "Penzance @ 398,604 england", holyhead: "Holyhead @ 470,412 wales", aberystwyth: "Aberystwyth @ 482,492 wales",
      cardiff: "Cardiff @ 566,520 wales", londonderry: "Londonderry @ 262,248 ireland", belfast: "Belfast @ 340,300 ireland port",
      sligo: "Sligo @ 160,318 ireland", dublin: "Dublin @ 328,420 ireland", galway: "Galway @ 88,415 ireland",
      tullamore: "Tullamore @ 212,400 ireland", limerick: "Limerick @ 142,498 ireland", rosslare: "Rosslare @ 310,520 ireland",
      cork: "Cork @ 178,592 ireland port",
    },
    lanes: [
      "inverness wick 3 plum scotland", "aberdeen wick 3 open scotland", "aberdeen edinburgh 3 open scotland",
      "fortwilliam inverness 2 pearl scotland", "fortwilliam glasgow 2 amber scotland", "glasgow stranraer 2 open scotland",
      "glasgow inverness 3 open scotland", "edinburgh glasgow 2 coral scotland", "edinburgh glasgow 2 kelp scotland",
      "edinburgh newcastle 3 copper scotland", "edinburgh newcastle 3 open scotland", "edinburgh wick 4 plum scotland", "carlisle leeds 3 open",
      "carlisle newcastle 4 jet", "carlisle liverpool 1 pearl", "carlisle stranraer 3 azure scotland", "leeds liverpool 2 jet",
      "leeds liverpool 2 azure", "leeds nottingham 1 pearl", "leeds nottingham 1 plum", "leeds newcastle 1 open", "hull newcastle 3 plum",
      "hull nottingham 2 open", "hull norwich 3 open", "birmingham liverpool 2 open", "birmingham liverpool 2 plum", "birmingham leeds 2 coral",
      "birmingham southampton 2 kelp", "birmingham london 5 kelp", "birmingham london 5 amber", "birmingham bristol 1 open",
      "birmingham nottingham 2 jet", "birmingham nottingham 2 coral", "cambridge london 1 copper", "cambridge london 1 open",
      "cambridge nottingham 2 azure", "cambridge norwich 2 jet", "cambridge hull 2 jet", "cambridge dover 4 open", "bristol southampton 2 coral",
      "bristol cardiff 2 amber wales", "bristol cardiff 2 copper wales", "bristol plymouth 3 coral", "london southampton 2 open",
      "london southampton 2 amber", "dover london 2 coral", "dover london 2 azure", "penzance rosslare 3 open ireland ferry",
      "penzance plymouth 3 jet", "holyhead liverpool 2 copper wales", "aberystwyth rosslare 4 open wales ireland ferry",
      "aberystwyth holyhead 1 open wales", "aberystwyth cardiff 1 plum wales", "aberystwyth penzance 4 pearl wales",
      "cardiff liverpool 1 coral wales", "cardiff plymouth 2 open wales", "londonderry sligo 3 kelp ireland", "londonderry tullamore 4 pearl ireland",
      "belfast stranraer 2 open ireland scotland ferry", "belfast fortwilliam 3 open ireland scotland ferry", "belfast londonderry 2 open ireland",
      "belfast dublin 3 azure ireland", "sligo tullamore 2 kelp ireland", "dublin holyhead 3 open ireland wales ferry",
      "dublin holyhead 3 open ireland wales ferry", "dublin rosslare 2 pearl ireland", "dublin tullamore 3 amber ireland",
      "galway limerick 2 azure ireland", "galway sligo 3 open ireland", "galway tullamore 2 open ireland", "limerick tullamore 3 copper ireland",
      "cork limerick 2 open ireland", "cork rosslare 3 copper ireland", "cork penzance 6 open ireland ferry",
    ],
    trips: [
      "edinburgh wick", "birmingham hull", "liverpool southampton", "hull liverpool", "belfast carlisle", "aberdeen glasgow", "holyhead tullamore",
      "dublin limerick", "dover leeds", "holyhead stranraer", "bristol rosslare", "belfast cardiff", "dublin leeds", "newcastle stranraer",
      "birmingham penzance", "carlisle london", "aberystwyth hull", "fortwilliam newcastle", "nottingham stranraer", "galway rosslare",
      "cardiff edinburgh", "london plymouth", "cork sligo", "bristol dublin", "inverness londonderry", "dover newcastle", "glasgow holyhead",
      "liverpool tullamore", "penzance southampton", "edinburgh plymouth", "sligo aberystwyth", "belfast nottingham", "galway cardiff",
      "tullamore leeds", "plymouth norwich", "fortwilliam birmingham", "aberystwyth inverness", "cambridge fortwilliam", "glasgow norwich",
      "inverness holyhead", "southampton cork", "limerick carlisle", "bristol limerick", "galway nottingham", "cambridge londonderry",
      "wick rosslare", "london londonderry", "rosslare aberdeen", "southampton sligo", "dover inverness", "galway cambridge", "wick penzance",
      "norwich cork", "limerick wick", "aberdeen cork", "norwich sligo", "limerick dover",
    ],
  }),
};
