import type { Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, STANDARD, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import { CARGOES, type Cargo } from "../chart.ts";
import type { Card, PaymentOption } from "../types.ts";
import { cheapestWay, isJoined, joinedCount, stillFree } from "./france-ways.ts";

type PatentId = "wales" | "ireland" | "scotland" | "stoker" | "boiler" | "propeller" | "coupling" | "lagging" | "turbine" | "heading" | "tender" | "oil" | "contract" | "beam";
interface Patent { id: PatentId; name: string; short: string; cost: number; copies: number; does: string }

/** Costs, copies and effects follow the published technologies; the names are partly our own. */
export const PATENTS: readonly Patent[] = [
  { id: "wales", name: "Welsh charter", short: "Wales", cost: 1, copies: 4, does: "Light lanes that touch Wales." },
  { id: "ireland", name: "Irish charter", short: "Ireland", cost: 1, copies: 4, does: "Light lanes that touch Ireland." },
  { id: "scotland", name: "Scottish charter", short: "Scotland", cost: 1, copies: 4, does: "Light lanes that touch Scotland." },
  { id: "stoker", name: "Mechanical stoker", short: "Stoker", cost: 1, copies: 4, does: "Light lanes of length 3." },
  { id: "boiler", name: "Superheated boiler", short: "Boiler", cost: 2, copies: 4, does: "Light lanes of length 4, 5 and 6." },
  { id: "propeller", name: "Screw propeller", short: "Propeller", cost: 2, copies: 4, does: "Light ferry lanes." },
  { id: "coupling", name: "Booster engine", short: "Booster", cost: 2, copies: 4, does: "3 cards, not 4, stand for a moonlight when you buy a patent." },
  { id: "lagging", name: "Boiler lagging", short: "Lagging", cost: 2, copies: 4, does: "Score 1 more point for every lane you light from now on." },
  { id: "turbine", name: "Steam turbine", short: "Turbine", cost: 2, copies: 4, does: "Score 2 more points for every ferry lane you light from now on." },
  { id: "heading", name: "Double heading", short: "Heading", cost: 4, copies: 4, does: "Score 2 points at the end for each commission you joined." },
  { id: "tender", name: "Water tender", short: "Tender", cost: 2, copies: 2, does: "Draw 3 cards, not 2, whenever you draw from the deck." },
  { id: "oil", name: "Oil engine", short: "Oil", cost: 3, copies: 1, does: "Every lane costs you 1 card less, but at least 1." },
  { id: "contract", name: "Risky contract", short: "Contract", cost: 2, copies: 1, does: "At the end score 20 points if nobody joined more commissions than you, or lose 20." },
  { id: "beam", name: "Equalising beam", short: "Beam", cost: 2, copies: 1, does: "At the end score 15 points if nobody has a longer path than you, or lose 15." },
];
/** Published: 35 trains against the usual 45. */
const LANTERNS = Math.round((STANDARD.lanterns * 35) / 45);
const patent = (id: PatentId) => PATENTS.find((p) => p.id === id)!;
const LANDS = ["wales", "ireland", "scotland"] as const;

interface Data { owned: Record<string, PatentId[]>; /** The current player has bought a patent this turn. */ bought: boolean }
type T = Table<Data>;

const has = (t: T, player: string, id: PatentId) => t.data.owned[player]!.includes(id);

/** Patents without which nobody may light the lane. */
function needed(lane: Lane): PatentId[] {
  const tags = lane.tags ?? [];
  return [
    ...LANDS.filter((land) => tags.includes(land)), ...(tags.includes("ferry") ? ["propeller" as const] : []),
    ...(lane.length === 3 ? ["stoker" as const] : lane.length > 3 ? ["boiler" as const] : []),
  ];
}

/** What the player would pay: moonlight first, then the cargoes they hold least of. Null if it is too much. */
function price(t: T, p: PlayerState, cost: number): { card: Card; count: number }[] | null {
  const moon = Math.min(p.hand.moon, cost);
  let cards = (cost - moon) * (has(t, p.id, "coupling") ? 3 : 4);
  const pay: { card: Card; count: number }[] = moon > 0 ? [{ card: "moon", count: moon }] : [];
  for (const cargo of [...CARGOES].sort((a, b) => p.hand[a] - p.hand[b])) {
    const count = Math.min(cards, p.hand[cargo]);
    if (count > 0) pay.push({ card: cargo, count });
    cards -= count;
  }
  return cards === 0 ? pay : null;
}

/** For each missing patent, the commission points that wait for it. */
function wanted(t: T, p: PlayerState): Map<PatentId, number> {
  const want = new Map<PatentId, number>();
  const missing = (lane: Lane) => needed(lane).filter((id) => !has(t, p.id, id));
  for (const id of p.commissions) {
    const c = t.commission(id);
    if (isJoined(t, p.id, c)) continue;
    const way = cheapestWay(t, c.from, c.to, (lane) => (t.lit[lane.id] === p.id ? 0 : !stillFree(t, p.id, lane) ? Infinity
      : lane.length + missing(lane).reduce((sum, m) => sum + patent(m).cost, 0)));
    if (!way) continue;
    const ahead = way.lanes.filter((l) => t.lit[l.id] !== p.id);
    if (ahead.reduce((sum, l) => sum + l.length, 0) > p.lanterns) continue;
    const gates = new Set(ahead.flatMap(missing));
    for (const gate of gates) want.set(gate, (want.get(gate) ?? 0) + (2 * c.value) / gates.size);
  }
  return want;
}

/** Honest guesses, in final points, for the bots. */
function worthOf(t: T, p: PlayerState, id: PatentId, want: Map<PatentId, number>, pay: { card: Card; count: number }[]): number {
  if (want.has(id)) return want.get(id)!;
  const price = pay.reduce((sum, { card, count }) => sum + count * (card === "moon" ? 2 : 0.8), 0);
  const rest = Math.min(p.lanterns, Math.min(...t.players.map((q) => q.lanterns)) + 4);
  if (id === "stoker" || id === "boiler") return rest >= 9 ? 9 - price : -1;
  if (want.size > 0) return -1; // first things first
  const lanes = rest / 2.6;
  switch (id) {
    case "lagging": return lanes - price;
    case "heading": return 1.6 * p.commissions.length - price;
    case "tender": return 0.7 * lanes - price;
    case "oil": return lanes - price;
    default: return -1;
  }
}

/** The ways to pay with one card fewer than usual, but at least one. */
function cheaper(p: PlayerState, lane: Lane, options: PaymentOption[]): PaymentOption[] {
  const usual = options[0] ? options[0].cargoCount + options[0].moonCount : lane.length;
  const cost = Math.max(1, usual - 1);
  const ways: PaymentOption[] = [];
  for (const cargo of lane.cargo ? [lane.cargo] : CARGOES as readonly Cargo[]) {
    const cargoCount = Math.min(p.hand[cargo], cost);
    if (cargoCount > 0 && cost - cargoCount <= p.hand.moon) ways.push({ cargo, cargoCount, moonCount: cost - cargoCount });
  }
  if (p.hand.moon >= cost) ways.push({ cargo: "moon", cargoCount: 0, moonCount: cost });
  return ways;
}

const twist = defineTwist<Data>({
  setup(t) {
    for (const p of t.players) t.gain(p, "moon");
    return { owned: Object.fromEntries(t.players.map((p) => [p.id, []])), bought: false };
  },
  blocked(t, p, lane) {
    const missing = needed(lane).filter((id) => !has(t, p.id, id));
    return missing.length > 0 ? { why: `First buy: ${missing.map((id) => patent(id).name).join(", ")}.` } : null;
  },
  payments(t, p, lane, options) {
    const ways = has(t, p.id, "oil") ? cheaper(p, lane, options) : options;
    if (!lane.tags?.includes("ferry")) return ways;
    // A ferry takes at least one moonlight.
    return ways.map((o) => (o.moonCount > 0 ? o : { ...o, cargoCount: o.cargoCount - 1, moonCount: 1 })).filter((o) => o.cargo === "moon" || o.cargoCount > 0);
  },
  points: (t, p, lane, _payment, points) =>
    points + (has(t, p.id, "lagging") ? 1 : 0) + (lane.tags?.includes("ferry") && has(t, p.id, "turbine") ? 2 : 0),
  drew(t, p, from) {
    if (from !== "deck" || !has(t, p.id, "tender")) return;
    const card = t.draw();
    if (card) { t.gain(p, card); t.note(p.id, "drew 1 more with the water tender"); }
  },
  choices(t, p) {
    if (t.phase !== "playing" || t.current.id !== p.id || t.data.bought) return [];
    const want = wanted(t, p);
    const taken = Object.values(t.data.owned).flat();
    return PATENTS.flatMap(({ id, name, cost, copies, does }) => {
      if (has(t, p.id, id) || taken.filter((o) => o === id).length >= copies) return [];
      const pay = price(t, p, cost);
      if (!pay) return [];
      const cards = pay.map(({ card, count }) => `${count} ${card === "moon" ? "moonlight" : card}`).join(", ");
      return [{ id, label: name, detail: `${does} Costs ${cost} moonlight: you pay ${cards}.`, group: "Buy a patent", endsTurn: false, worth: worthOf(t, p, id, want, pay) }];
    });
  },
  choose(t, p, id) {
    const { name, cost } = patent(id as PatentId);
    for (const { card, count } of price(t, p, cost)!) t.spend(p, card, count);
    t.data.owned[p.id]!.push(id as PatentId);
    t.data.bought = true;
    t.note(p.id, `bought a patent: ${name.toLowerCase().replace(/^(welsh|irish|scottish)/, (w) => w[0]!.toUpperCase() + w.slice(1))}`);
  },
  turnEnd(t) { t.data.bought = false; },
  final(t) {
    const joined = t.players.map((p) => joinedCount(t, p.id)), paths = t.players.map((p) => t.longestPath(p.id));
    // Unverified: that a tie for the most counts as having it.
    const gamble = (counts: number[], i: number, stake: number) => (counts[i]! > 0 && counts[i] === Math.max(...counts) ? stake : -stake);
    return t.players.map((p, i) => ({
      player: p.id, label: "Patents",
      points: (has(t, p.id, "heading") ? 2 * joined[i]! : 0) + (has(t, p.id, "contract") ? gamble(joined, i, 20) : 0) + (has(t, p.id, "beam") ? gamble(paths, i, 15) : 0),
    }));
  },
  view(t, you) {
    const lands = ["England", ...LANDS.filter((l) => has(t, you, l)).map((l) => patent(l).short)];
    const lengths = ["1", "2", ...(has(t, you, "stoker") ? ["3"] : []), ...(has(t, you, "boiler") ? ["4 to 6"] : [])];
    return {
      status: `Your patents let you light lanes of length ${list(lengths)} in ${list(lands)}, ${has(t, you, "propeller") ? "ferries too" : "but no ferries"}.`,
      tallies: t.players.map((p) => ({ player: p.id, label: "Patents", value: t.data.owned[p.id]!.map((id) => patent(id).short).join(", ") || "none" })),
    };
  },
});
const list = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);

export const unitedKingdom: Expansion = {
  id: "united-kingdom", name: "Patent Office", inspiredBy: "Map Collection 5: United Kingdom",
  blurb: "Start with short lanes in England, and buy patents to reach farther, burn hotter and cross the sea.",
  rules: [
    "At first you may light only lanes of length 1 or 2 inside England. Everything else needs a patent. Lanes tagged with a country need its charter, and ferries need the propeller as well, and at least 1 moonlight among the cards you pay.",
    "Before your turn's action you may buy one patent, paid in moonlight. Any 4 other cards stand for 1 moonlight. Your moonlight is spent first, then the cargoes you hold least of; the button says exactly what you pay.",
    ...PATENTS.map((p) => `${p.name}, ${p.cost} moonlight: ${p.does[0]!.toLowerCase()}${p.does.slice(1)}${p.copies < 4 ? ` ${p.copies === 1 ? "Only 1 exists." : `Only ${p.copies} exist.`}` : ""}`),
    `You start with ${LANTERNS} lanterns and 1 extra moonlight. You are dealt 5 commissions and keep at least 3.`,
    "There is no bonus for the longest path, except through the equalising beam.",
  ],
  players: { min: 2, max: 4 },
  tuning: { lanterns: LANTERNS, setupOffer: 5, setupKeep: 3, pathPoints: 0 },
  twist,
  chart: chartFrom({
    places: {
      wick: "Wick @ 590,50 scotland", inverness: "Inverness @ 478,112 scotland", aberdeen: "Aberdeen @ 672,140 scotland port",
      fortwilliam: "Fort William @ 392,175 scotland", glasgow: "Glasgow @ 482,240 scotland", edinburgh: "Edinburgh @ 592,232 scotland",
      stranraer: "Stranraer @ 432,318 scotland", carlisle: "Carlisle @ 560,350 england", newcastle: "Newcastle @ 700,302 england",
      leeds: "Leeds @ 695,392 england", hull: "Hull @ 812,380 england port", liverpool: "Liverpool @ 582,436 england",
      nottingham: "Nottingham @ 748,462 england", birmingham: "Birmingham @ 668,508 england", norwich: "Norwich @ 930,432 england",
      cambridge: "Cambridge @ 842,488 england", bristol: "Bristol @ 632,585 england", london: "London @ 835,570 england port",
      dover: "Dover @ 935,594 england", southampton: "Southampton @ 738,605 england", plymouth: "Plymouth @ 520,604 england",
      penzance: "Penzance @ 398,604 england", holyhead: "Holyhead @ 470,412 wales", aberystwyth: "Aberystwyth @ 482,492 wales",
      cardiff: "Cardiff @ 566,520 wales", londonderry: "Londonderry @ 262,248 ireland", belfast: "Belfast @ 340,300 ireland port",
      sligo: "Sligo @ 160,318 ireland", dublin: "Dublin @ 328,420 ireland", galway: "Galway @ 88,415 ireland",
      tullamore: "Tullamore @ 212,400 ireland", limerick: "Limerick @ 142,498 ireland", rosslare: "Rosslare @ 310,520 ireland",
      cork: "Cork @ 178,592 ireland port",
    },
    lanes: [
      "inverness wick 3 plum shoal scotland", "aberdeen wick 3 open scotland", "aberdeen edinburgh 3 open scotland",
      "fortwilliam inverness 2 kelp shoal scotland", "fortwilliam glasgow 2 plum shoal scotland", "glasgow stranraer 2 open scotland",
      "glasgow inverness 3 open scotland", "edinburgh glasgow 2 coral scotland", "edinburgh glasgow 2 amber scotland",
      "edinburgh newcastle 3 azure scotland", "edinburgh newcastle 3 open scotland", "edinburgh wick 4 kelp scotland", "carlisle leeds 3 open shoal",
      "carlisle newcastle 4 pearl shoal", "carlisle liverpool 1 kelp", "carlisle stranraer 3 azure shoal scotland", "leeds liverpool 2 azure",
      "leeds liverpool 2 amber", "leeds nottingham 1 kelp", "leeds nottingham 1 coral", "leeds newcastle 1 open shoal", "hull newcastle 3 coral",
      "hull nottingham 2 open", "hull norwich 3 open", "birmingham liverpool 2 open", "birmingham liverpool 2 coral", "birmingham leeds 2 pearl",
      "birmingham southampton 2 amber", "birmingham london 5 plum", "birmingham london 5 kelp", "birmingham bristol 1 open",
      "birmingham nottingham 2 azure", "cambridge london 1 azure", "cambridge london 1 open", "cambridge nottingham 2 amber",
      "cambridge norwich 2 coral", "cambridge hull 2 pearl", "cambridge dover 4 open", "bristol southampton 2 kelp", "bristol cardiff 2 azure wales",
      "bristol cardiff 2 plum wales", "bristol plymouth 3 amber", "london southampton 2 open", "london southampton 2 coral", "dover london 2 pearl",
      "penzance rosslare 3 open ireland ferry", "penzance plymouth 3 coral shoal", "holyhead liverpool 2 plum wales",
      "aberystwyth rosslare 4 open wales ireland ferry", "aberystwyth holyhead 1 open shoal wales", "aberystwyth cardiff 1 kelp shoal wales",
      "aberystwyth penzance 4 amber wales", "cardiff liverpool 1 pearl wales", "cardiff plymouth 2 open wales",
      "londonderry sligo 3 pearl shoal ireland", "londonderry tullamore 4 coral ireland", "belfast stranraer 2 plum ireland scotland ferry",
      "belfast fortwilliam 3 open ireland scotland ferry", "belfast londonderry 2 open ireland", "belfast dublin 3 azure ireland",
      "sligo tullamore 2 amber ireland", "dublin holyhead 3 kelp ireland wales ferry", "dublin holyhead 3 open ireland wales ferry",
      "dublin rosslare 2 pearl ireland", "dublin tullamore 3 plum ireland", "galway limerick 2 amber ireland", "galway sligo 3 open ireland",
      "galway tullamore 2 open ireland", "limerick tullamore 3 pearl ireland", "cork limerick 2 open shoal ireland", "cork rosslare 3 azure ireland",
      "cork penzance 6 open ireland ferry",
    ],
    trips: [
      "edinburgh wick", "birmingham hull", "liverpool southampton", "hull liverpool", "belfast carlisle", "aberdeen glasgow", "holyhead tullamore",
      "dublin limerick", "dover leeds", "holyhead stranraer", "bristol rosslare", "belfast cardiff", "dublin leeds", "newcastle stranraer",
      "birmingham penzance", "carlisle london", "aberystwyth hull", "fortwilliam newcastle", "nottingham stranraer", "galway rosslare",
      "cardiff edinburgh", "london plymouth", "cork sligo", "bristol dublin", "inverness londonderry", "dover newcastle", "glasgow holyhead",
      "liverpool tullamore", "penzance southampton", "edinburgh plymouth", "aberystwyth inverness", "cambridge fortwilliam", "glasgow norwich",
      "galway nottingham", "cambridge londonderry", "dover inverness", "limerick wick", "aberdeen cork", "norwich sligo",
    ],
  }),
};
