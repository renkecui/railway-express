import type { Chart, Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { PlayerId } from "../types.ts";

const chart = chartFrom({
  places: {
    germany: "Germany @ 95,290 country",
    czechia: "Czechia @ 262,492 country",
    slovakia: "Slovakia @ 560,590 country",
    ukraine: "Ukraine @ 850,455 country",
    belarus: "Belarus @ 868,262 country",
    lithuania: "Lithuania @ 875,85 country",
    russia: "Russia @ 640,86 country",
    szczecin: "Szczecin @ 188,201 port",
    koszalin: "Koszalin @ 292,123",
    gdansk: "Gdańsk @ 471,111 port",
    olsztyn: "Olsztyn @ 606,176",
    suwalki: "Suwałki @ 760,130",
    bialystok: "Białystok @ 775,216",
    bydgoszcz: "Bydgoszcz @ 428,215",
    pila: "Piła @ 322,205",
    poznan: "Poznań @ 348,285 port",
    gorzow: "Gorzów @ 205,285",
    zielona: "Zielona Góra @ 235,368",
    plock: "Płock @ 537,244",
    warszawa: "Warszawa @ 635,305 port",
    siedlce: "Siedlce @ 722,290",
    kalisz: "Kalisz @ 440,302",
    lodz: "Łódź @ 552,351",
    lublin: "Lublin @ 748,370",
    kielce: "Kielce @ 639,406",
    wroclaw: "Wrocław @ 351,400",
    opole: "Opole @ 398,482",
    czestochowa: "Częstochowa @ 465,388",
    katowice: "Katowice @ 480,480",
    krakow: "Kraków @ 596,498 port",
    rzeszow: "Rzeszów @ 704,478",
  },
  lanes: [
    "germany gorzow 2 coral", "germany gorzow 2 azure", "germany szczecin 3 open",
    "czechia wroclaw 3 pearl", "czechia wroclaw 3 amber", "czechia opole 4 open",
    "czechia zielona 3 open", "slovakia krakow 2 kelp", "slovakia krakow 2 coral",
    "slovakia katowice 4 open", "ukraine rzeszow 3 open", "ukraine rzeszow 3 copper",
    "ukraine lublin 3 coral", "belarus bialystok 2 open", "belarus bialystok 2 plum",
    "belarus siedlce 3 open", "lithuania suwalki 3 plum", "lithuania suwalki 3 jet",
    "russia olsztyn 2 open", "russia olsztyn 2 amber", "russia gdansk 3 open",
    "katowice opole 1 plum", "pila poznan 1 kelp", "lublin siedlce 1 azure",
    "gorzow szczecin 1 amber", "bialystok suwalki 1 open", "koszalin pila 1 pearl",
    "bydgoszcz kalisz 1 open", "gorzow zielona 1 open", "siedlce warszawa 1 amber",
    "czestochowa kalisz 1 plum", "bialystok siedlce 1 copper", "czestochowa katowice 2 amber",
    "kalisz poznan 2 open", "opole wroclaw 2 copper", "czestochowa lodz 2 open",
    "lodz warszawa 2 copper", "olsztyn plock 2 coral", "kielce rzeszow 2 azure",
    "kielce warszawa 2 jet", "kielce krakow 2 copper", "kielce lodz 2 open",
    "bydgoszcz poznan 2 plum", "bydgoszcz pila 2 open", "lodz plock 2 pearl",
    "krakow rzeszow 2 jet", "bydgoszcz gdansk 3 pearl", "bydgoszcz plock 3 open",
    "kalisz plock 3 kelp", "czestochowa wroclaw 3 jet", "kielce lublin 3 amber",
    "poznan wroclaw 3 azure", "plock warszawa 3 amber", "czestochowa opole 3 open",
    "lublin rzeszow 3 plum", "katowice krakow 3 azure", "wroclaw zielona 3 kelp",
    "kalisz lodz 3 coral", "koszalin szczecin 3 kelp", "lublin warszawa 4 copper",
    "olsztyn warszawa 4 azure", "kalisz wroclaw 4 open", "pila szczecin 3 plum",
    "poznan zielona 3 open", "gorzow pila 4 open", "gorzow poznan 3 copper",
    "katowice lodz 4 pearl", "gdansk plock 4 open", "gdansk olsztyn 5 coral",
    "krakow lodz 5 amber", "olsztyn suwalki 4 copper", "olsztyn siedlce 4 pearl",
    "bydgoszcz koszalin 4 azure", "bialystok olsztyn 6 kelp", "gdansk koszalin 5 open",
    "olsztyn plock 2 jet", "olsztyn warszawa 4 plum", "lodz warszawa 2 kelp",
    "kielce krakow 2 pearl", "czestochowa lodz 2 azure", "lublin siedlce 1 kelp",
    "lodz plock 2 plum", "bialystok olsztyn 6 open", "gorzow pila 4 jet",
    "siedlce warszawa 1 pearl", "gorzow szczecin 1 pearl", "kielce warszawa 2 coral",
    "czestochowa wroclaw 3 coral", "lublin warszawa 4 jet", "katowice krakow 3 open",
    "bialystok siedlce 1 jet",
  ],
  trips: [
    "poznan lodz", "zielona kalisz", "plock poznan", "czestochowa zielona", "katowice warszawa",
    "rzeszow kalisz", "siedlce bydgoszcz", "czestochowa szczecin", "katowice koszalin", "koszalin lodz",
    "bialystok kalisz", "wroclaw kielce", "wroclaw warszawa", "bydgoszcz krakow", "plock opole",
    "opole warszawa", "siedlce gdansk", "wroclaw rzeszow", "olsztyn krakow", "lublin bydgoszcz",
    "szczecin gdansk", "gorzow plock", "katowice olsztyn", "pila siedlce", "gdansk bialystok",
    "opole olsztyn", "pila lublin", "bialystok pila", "kielce zielona", "suwalki poznan",
    "koszalin lublin", "gorzow rzeszow", "lublin gorzow", "suwalki gorzow", "szczecin suwalki",
  ],
});

/** The cards on each neighbour's stack, best first: 20 in all, as published. The values noted as read are shown in the published rules. */
const STACKS = {
  germany: { name: "Germany", cards: [7, 4, 3] }, // all read
  czechia: { name: "Czechia", cards: [10, 7, 4, 2] }, // 10 and 7 read; the rest unverified
  slovakia: { name: "Slovakia", cards: [6, 4, 2] }, // 4 read; the rest unverified
  ukraine: { name: "Ukraine", cards: [6, 4, 2] }, // 4 read; the rest unverified
  belarus: { name: "Belarus", cards: [6, 4, 2] }, // 6 and 4 read; the last unverified
  lithuania: { name: "Lithuania", cards: [7] }, // unverified
  russia: { name: "Russia", cards: [7, 4, 2] }, // 7 and 4 read; the last unverified
} as const;
/** As published. */
const LANTERNS = 35;
/** From this many players on, both lanes of a pair inside Poland may be used. */
const TWIN_SEATS = 4;
type Neighbour = keyof typeof STACKS;
const NEIGHBOURS = Object.keys(STACKS) as Neighbour[];
/** Every neighbour is one place on the chart, with the same id. */
const isNeighbour = (place: string): place is Neighbour => place in STACKS;

interface Borders {
  stacks: Record<Neighbour, number[]>;
  /** Neighbours each player has already joined to another one. */
  met: Record<PlayerId, Neighbour[]>;
  /** The cards each player has taken. */
  cards: Record<PlayerId, number[]>;
}
type T = Table<Borders>;

/** Neighbours that give a card for this network: all of them if it joins two or more and one is new to the player. */
function giving(t: T, player: PlayerId, network: ReadonlySet<string>): Neighbour[] {
  const joined = [...network].filter(isNeighbour);
  return joined.length >= 2 && joined.some((n) => !t.data.met[player]!.includes(n)) ? joined : [];
}

/** The lane beside this one, if that closes it: pairs that reach a neighbour are open to everyone at any number of players. */
const twinInPoland = (chart: Chart, lane: Lane) => (lane.side === undefined || isNeighbour(lane.from) || isNeighbour(lane.to) ? undefined
  : chart.lanes.find((l) => l.id !== lane.id && l.from === lane.from && l.to === lane.to));

/** The player's network around a lane, as if it were lit. */
function networkWith(t: T, p: PlayerState, lane: Lane): Set<string> {
  const joined = t.groups(p.id).filter((g) => g.has(lane.from) || g.has(lane.to));
  return new Set([lane.from, lane.to, ...joined.flatMap((g) => [...g])]);
}

function collect(t: T, p: PlayerState): void {
  for (const network of t.groups(p.id)) {
    const giver = giving(t, p.id, network);
    if (giver.length === 0) continue;
    t.data.met[p.id] = [...new Set([...t.data.met[p.id]!, ...giver])];
    const taken = giver.flatMap((n) => {
      const value = t.data.stacks[n].shift();
      if (value === undefined) return [];
      t.data.cards[p.id]!.push(value);
      return [`${STACKS[n].name} ${value}`];
    });
    if (taken.length > 0) t.note(p.id, `took country cards: ${taken.join(", ")}`);
  }
}

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

const twist = defineTwist<Borders>({
  setup: (t) => ({
    stacks: Object.fromEntries(NEIGHBOURS.map((n) => [n, [...STACKS[n].cards]])) as Record<Neighbour, number[]>,
    met: Object.fromEntries(t.players.map((p) => [p.id, []])),
    cards: Object.fromEntries(t.players.map((p) => [p.id, []])),
  }),
  blocked(t, _p, lane) {
    if (t.players.length >= TWIN_SEATS) return null;
    const twin = twinInPoland(t.chart, lane);
    return twin && t.lit[twin.id] !== undefined
      ? { why: `With fewer than ${TWIN_SEATS} players only one route of a double inside Poland can be claimed.`, forever: true } : null;
  },
  payments(t, p, lane, options) {
    if (options.length === 0) return options;
    let worth = sum(giving(t, p.id, networkWith(t, p, lane)).map((n) => t.data.stacks[n][0] ?? 0));
    // A first foot in a neighbour's land is half the work of joining two.
    if (worth === 0) worth = 0.5 * sum([lane.from, lane.to].filter(isNeighbour).filter((n) => !t.data.met[p.id]!.includes(n)).map((n) => t.data.stacks[n][0] ?? 0));
    return worth === 0 ? options : options.map((o) => ({ ...o, worth: (o.worth ?? 0) + worth }));
  },
  lit: (t, p) => collect(t, p),
  // Add-ons may change who owns a lane in other ways.
  turnEnd: (t, p) => collect(t, p),
  final: (t) => t.players.map((p) => ({ player: p.id, label: "Country cards", points: sum(t.data.cards[p.id]!) })),
  view: (t) => ({
    status: null,
    tallies: t.players.map((p) => ({ player: p.id, label: "Country cards", value: sum(t.data.cards[p.id]!) })),
    marks: NEIGHBOURS.flatMap((n) => {
      const [top, ...rest] = t.data.stacks[n];
      return top === undefined ? [] : [{ at: n, text: String(top), title: `${STACKS[n].name}: the next card is worth ${top}${rest.length > 0 ? `, then ${rest.join(", ")}` : ", and it is the last"}` }];
    }),
  }),
});

export const poland: Expansion = {
  id: "poland", name: "Poland", inspiredBy: "Map Collection 6½: Poland",
  blurb: "Join the countries around Poland and take their cards before your rivals do.",
  rules: [
    `Everyone has ${LANTERNS} trains. You are dealt 4 tickets and keep at least 2. Later you draw 3 and keep at least 1.`,
    "Countries: seven countries surround Poland, each of them one place on the map. Each has a stack of cards, best on top. The number beside it is the value of the next card.",
    "Taking cards: when you reach a country with a network that also holds at least one other country, you take the top card of every country in that network, even those you have cards from already. Each country can set this off only once for you. An empty stack gives nothing.",
    "Linking two networks brings no cards if you have already taken cards for every country in them.",
    `The stacks: ${NEIGHBOURS.map((n) => `${STACKS[n].name} ${STACKS[n].cards.join(", ")}`).join("; ")}. Your cards score their value at the end.`,
    `Double routes: with 2 or 3 players only one route of a double inside Poland can be claimed. Doubles that reach another country are always open to two different players.`,
    "There is no bonus for the longest path.",
  ],
  players: { min: 2, max: 4 }, tuning: { lanterns: LANTERNS, setupOffer: 4, setupKeep: 2, pathPoints: 0, twinSeats: 2 }, chart, twist,
};
