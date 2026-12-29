import type { Chart, Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { PlayerId } from "../types.ts";

const chart = chartFrom({
  places: {
    stralsund: "Stralsund @ 88,126 germany",
    berlin: "Berlin @ 109,275 germany",
    dresden: "Dresden @ 115,419 germany",
    praha: "Praha @ 179,476 czechia",
    olomouc: "Olomouc @ 375,515 czechia",
    zilina: "Žilina @ 472,574 slovakia",
    kosice: "Košice @ 652,590 slovakia",
    lviv: "Lviv @ 843,499 ukraine",
    lutsk: "Lutsk @ 933,418 ukraine",
    brest: "Brest @ 824,311 belarus",
    hrodna: "Hrodna @ 850,200 belarus",
    alytus: "Alytus @ 892,134 lithuania",
    kaunas: "Kaunas @ 805,45 lithuania",
    chernyakhovsk: "Chernyakhovsk @ 702,92 russia",
    kaliningrad: "Kaliningrad @ 580,86 russia",
    szczecin: "Szczecin @ 188,201 port",
    koszalin: "Koszalin @ 292,123",
    gdansk: "Gdańsk @ 471,111 port",
    olsztyn: "Olsztyn @ 606,176",
    suwalki: "Suwałki @ 775,144",
    bialystok: "Białystok @ 759,238",
    bydgoszcz: "Bydgoszcz @ 428,215",
    poznan: "Poznań @ 348,285 port",
    zielona: "Zielona Góra @ 254,325",
    plock: "Płock @ 537,244",
    warszawa: "Warszawa @ 635,305 port",
    lodz: "Łódź @ 552,351",
    lublin: "Lublin @ 747,366",
    kielce: "Kielce @ 639,406",
    wroclaw: "Wrocław @ 351,400",
    czestochowa: "Częstochowa @ 465,384",
    katowice: "Katowice @ 478,478",
    krakow: "Kraków @ 596,498 port",
    rzeszow: "Rzeszów @ 704,478",
  },
  lanes: [
    "berlin dresden 3 open", "praha olomouc 6 amber", "alytus kaunas 2 azure",
    "lviv lutsk 3 plum", "czestochowa katowice 2 kelp", "czestochowa lodz 2 jet",
    "czestochowa lodz 2 coral", "bialystok hrodna 2 coral", "chernyakhovsk suwalki 1 amber",
    "lodz plock 2 copper", "lodz plock 2 open", "katowice zilina 2 amber",
    "kielce lodz 2 kelp", "kielce lodz 2 azure", "kaunas suwalki 2 copper",
    "katowice krakow 2 jet", "kaliningrad olsztyn 2 plum", "lodz warszawa 2 pearl",
    "lodz warszawa 2 plum", "olsztyn plock 2 azure", "hrodna suwalki 2 azure",
    "bialystok suwalki 2 open", "bialystok brest 2 jet", "bydgoszcz poznan 2 open",
    "kielce krakow 2 pearl", "poznan zielona 2 plum", "brest lublin 2 open",
    "lublin rzeszow 2 kelp", "kielce warszawa 2 open", "kielce warszawa 2 amber",
    "czestochowa wroclaw 2 open", "czestochowa wroclaw 2 copper", "poznan wroclaw 2 amber",
    "poznan wroclaw 2 pearl", "berlin szczecin 2 open", "kielce rzeszow 2 open",
    "bydgoszcz plock 2 kelp", "bydgoszcz plock 2 jet", "bydgoszcz gdansk 3 open",
    "chernyakhovsk olsztyn 3 jet", "plock warszawa 3 azure", "plock warszawa 3 coral",
    "katowice olomouc 2 coral", "alytus suwalki 3 open", "kosice krakow 2 copper",
    "kielce lublin 3 open", "krakow rzeszow 2 amber", "wroclaw zielona 3 kelp",
    "kosice rzeszow 2 open", "gdansk kaliningrad 3 coral", "stralsund szczecin 2 pearl",
    "olomouc wroclaw 2 azure", "olsztyn warszawa 3 open", "lublin warszawa 3 open",
    "koszalin szczecin 3 amber", "bialystok warszawa 4 kelp", "krakow zilina 4 plum",
    "gdansk plock 3 plum", "szczecin zielona 3 open", "lviv rzeszow 3 azure",
    "dresden zielona 4 copper", "gdansk olsztyn 3 copper", "katowice lodz 4 open",
    "berlin zielona 5 jet", "bydgoszcz koszalin 4 pearl", "katowice wroclaw 4 plum",
    "lublin lviv 5 open", "koszalin poznan 4 jet", "czestochowa plock 4 pearl",
    "bialystok chernyakhovsk 4 open", "bydgoszcz czestochowa 4 open", "bialystok olsztyn 5 open",
    "praha zielona 5 azure", "gdansk koszalin 4 kelp", "poznan szczecin 5 open",
    "lublin lutsk 5 copper", "praha wroclaw 6 open", "koszalin stralsund 6 coral",
    "berlin szczecin 2 coral", "lviv rzeszow 3 pearl", "katowice zilina 2 open",
    "chernyakhovsk olsztyn 3 kelp", "kaliningrad olsztyn 2 open", "katowice krakow 2 pearl",
    "gdansk olsztyn 3 amber",
  ],
  trips: [
    "lodz olsztyn", "czestochowa krakow", "bialystok kaunas", "brest suwalki", "chernyakhovsk plock",
    "hrodna warszawa", "dresden poznan", "suwalki warszawa", "bialystok lodz", "lutsk rzeszow",
    "czestochowa olsztyn", "kielce suwalki", "olomouc plock", "chernyakhovsk czestochowa", "lublin wroclaw",
    "olsztyn szczecin", "kaliningrad wroclaw", "katowice szczecin", "dresden plock", "brest zilina",
    "chernyakhovsk katowice", "rzeszow zielona", "alytus bydgoszcz", "koszalin rzeszow", "kielce praha",
    "kaliningrad stralsund", "gdansk praha", "bydgoszcz lutsk", "lviv poznan", "kaunas lviv",
    "hrodna zielona", "kosice stralsund", "berlin kosice", "alytus olomouc", "koszalin lutsk",
  ],
});

/** The cards on each neighbour's stack, best first: 20 in all, as published. */
const STACKS = {
  germany: { name: "Germany", cards: [7, 4, 3] },
  // Unverified: the cards after the first.
  czechia: { name: "Czechia", cards: [10, 7, 4, 2] },
  // Unverified: all three.
  slovakia: { name: "Slovakia", cards: [6, 4, 2] },
  // Unverified: all three.
  ukraine: { name: "Ukraine", cards: [6, 4, 2] },
  // Unverified: the last card.
  belarus: { name: "Belarus", cards: [6, 4, 2] },
  // Unverified: its value.
  lithuania: { name: "Lithuania", cards: [7] },
  // Unverified: the last card.
  russia: { name: "Russia", cards: [7, 4, 2] },
} as const;
/** As published. */
const LANTERNS = 35;
/** From this many players on, both lanes of a pair inside Poland may be used. */
const TWIN_SEATS = 4;
type Neighbour = keyof typeof STACKS;
const NEIGHBOURS = Object.keys(STACKS) as Neighbour[];
const neighbourOf = new Map(chart.islands.flatMap((i) => {
  const found = NEIGHBOURS.find((n) => i.tags?.includes(n));
  return found ? [[i.id, found] as const] : [];
}));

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
  const joined = [...new Set([...network].flatMap((place) => neighbourOf.get(place) ?? []))];
  return joined.length >= 2 && joined.some((n) => !t.data.met[player]!.includes(n)) ? joined : [];
}

/** The lane beside this one, if that closes it: pairs that reach a neighbour are open to everyone at any number of players. */
const twinInPoland = (chart: Chart, lane: Lane) => (lane.side === undefined || neighbourOf.has(lane.from) || neighbourOf.has(lane.to) ? undefined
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
    const fresh = [lane.from, lane.to].flatMap((place) => neighbourOf.get(place) ?? []).some((n) => !t.data.met[p.id]!.includes(n));
    if (worth === 0 && fresh) worth = 1.5;
    return worth === 0 ? options : options.map((o) => ({ ...o, worth: (o.worth ?? 0) + worth }));
  },
  lit: (t, p) => collect(t, p),
  // Add-ons may change who owns a lane in other ways.
  turnEnd: (t, p) => collect(t, p),
  final: (t) => t.players.map((p) => ({ player: p.id, label: "Country cards", points: sum(t.data.cards[p.id]!) })),
  view: (t) => ({
    status: null,
    tallies: t.players.map((p) => ({ player: p.id, label: "Country cards", value: sum(t.data.cards[p.id]!) })),
    marks: [...neighbourOf].flatMap(([place, n]) => {
      const [top, ...rest] = t.data.stacks[n];
      return top === undefined ? [] : [{ at: place, text: String(top), title: `${STACKS[n].name}: the next card is worth ${top}${rest.length > 0 ? `, then ${rest.join(", ")}` : ", and it is the last"}` }];
    }),
  }),
});

export const poland: Expansion = {
  id: "poland", name: "Poland", inspiredBy: "Map Collection 6½: Poland",
  blurb: "Join the countries around Poland and take their cards before your rivals do.",
  rules: [
    `Everyone has ${LANTERNS} trains. You are dealt 4 tickets and keep at least 2. Later you draw 3 and keep at least 1.`,
    "Countries: seven countries surround Poland, and each has two or three cities on the edge of the map. Each country has a stack of cards, best on top. The number beside its cities is the value of the next card.",
    "Taking cards: when you reach a country with a network that also holds at least one other country, you take the top card of every country in that network, even those you have cards from already. Each country can set this off only once for you. An empty stack gives nothing.",
    "Cities in the same country count as one. Linking two networks brings no cards if you have already taken cards for every country in them.",
    `The stacks: ${NEIGHBOURS.map((n) => `${STACKS[n].name} ${STACKS[n].cards.join(", ")}`).join("; ")}. Your cards score their value at the end.`,
    `Double routes: with 2 or 3 players only one route of a double inside Poland can be claimed. Doubles that reach another country are always open to two different players.`,
    "There is no bonus for the longest path.",
  ],
  players: { min: 2, max: 4 }, tuning: { lanterns: LANTERNS, setupOffer: 4, setupKeep: 2, pathPoints: 0, twinSeats: 2 }, chart, twist,
};
