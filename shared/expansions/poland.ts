import type { Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { PlayerId } from "../types.ts";

const chart = chartFrom({
  places: {
    stralsund: "Stralsund @ 88,126 germany",
    berlin: "Berlin @ 109,275 germany",
    dresden: "Dresden @ 128,393 germany",
    praha: "Praha @ 179,476 czechia",
    olomouc: "Olomouc @ 375,515 czechia",
    zilina: "Žilina @ 472,574 slovakia",
    kosice: "Košice @ 652,590 slovakia",
    lviv: "Lviv @ 843,499 ukraine",
    lutsk: "Lutsk @ 933,420 ukraine",
    brest: "Brest @ 824,311 belarus",
    hrodna: "Hrodna @ 848,201 belarus",
    alytus: "Alytus @ 885,112 lithuania",
    kaunas: "Kaunas @ 810,52 lithuania",
    chernyakhovsk: "Chernyakhovsk @ 702,92 russia",
    kaliningrad: "Kaliningrad @ 580,86 russia",
    szczecin: "Szczecin @ 188,201 port",
    koszalin: "Koszalin @ 303,135",
    gdansk: "Gdańsk @ 472,122 port",
    olsztyn: "Olsztyn @ 606,176",
    suwalki: "Suwałki @ 771,141",
    bialystok: "Białystok @ 759,238",
    bydgoszcz: "Bydgoszcz @ 428,225",
    poznan: "Poznań @ 350,284 port",
    zielona: "Zielona Góra @ 254,325",
    plock: "Płock @ 537,245",
    warszawa: "Warszawa @ 638,299 port",
    lodz: "Łódź @ 550,341",
    lublin: "Lublin @ 743,379",
    kielce: "Kielce @ 623,405",
    wroclaw: "Wrocław @ 358,391",
    czestochowa: "Częstochowa @ 465,385",
    katowice: "Katowice @ 478,478",
    krakow: "Kraków @ 592,503 port",
    rzeszow: "Rzeszów @ 704,478",
  },
  lanes: [
    "berlin dresden 3 open", "praha olomouc 6 open", "alytus kaunas 2 open shoal",
    "lviv lutsk 3 coral", "czestochowa katowice 2 open", "czestochowa lodz 2 coral",
    "czestochowa lodz 2 pearl", "bialystok hrodna 2 kelp", "chernyakhovsk suwalki 1 open",
    "lodz plock 2 plum", "lodz plock 2 open", "katowice zilina 2 open shoal",
    "kielce lodz 2 open", "kielce lodz 2 coral", "kaunas suwalki 2 open",
    "katowice krakow 2 kelp", "kaliningrad olsztyn 2 open shoal", "lodz warszawa 2 amber shoal",
    "lodz warszawa 2 kelp", "olsztyn plock 2 coral", "hrodna suwalki 2 azure shoal",
    "bialystok suwalki 2 open shoal", "bialystok brest 2 pearl", "bydgoszcz poznan 2 azure",
    "kielce krakow 2 plum", "poznan zielona 2 kelp shoal", "brest lublin 2 open shoal",
    "lublin rzeszow 2 coral shoal", "kielce warszawa 2 azure", "kielce warszawa 2 azure",
    "czestochowa wroclaw 2 kelp", "czestochowa wroclaw 2 plum", "poznan wroclaw 2 pearl",
    "poznan wroclaw 2 open", "berlin szczecin 2 pearl", "kielce rzeszow 2 open",
    "bydgoszcz plock 2 plum", "bydgoszcz plock 2 kelp", "bydgoszcz gdansk 3 coral",
    "chernyakhovsk olsztyn 3 pearl", "plock warszawa 3 amber", "plock warszawa 3 pearl",
    "katowice olomouc 2 open", "alytus suwalki 3 open", "kosice krakow 2 open",
    "kielce lublin 3 amber", "krakow rzeszow 2 amber", "wroclaw zielona 3 open",
    "kosice rzeszow 2 kelp", "gdansk kaliningrad 3 kelp", "stralsund szczecin 2 kelp",
    "olomouc wroclaw 2 open", "olsztyn warszawa 3 kelp", "lublin warszawa 3 open",
    "koszalin szczecin 3 plum", "bialystok warszawa 4 coral", "krakow zilina 4 pearl",
    "gdansk plock 3 azure", "szczecin zielona 3 open", "lviv rzeszow 3 plum",
    "dresden zielona 4 pearl", "gdansk olsztyn 3 open", "katowice lodz 4 azure shoal",
    "berlin zielona 5 open", "bydgoszcz koszalin 4 pearl", "katowice wroclaw 4 amber",
    "lublin lviv 5 open", "koszalin poznan 4 coral shoal", "czestochowa plock 4 open",
    "bialystok chernyakhovsk 4 open", "bydgoszcz czestochowa 4 open", "bialystok olsztyn 5 plum",
    "praha zielona 5 azure", "gdansk koszalin 4 amber", "poznan szczecin 5 amber",
    "lublin lutsk 5 plum", "praha wroclaw 6 coral shoal", "koszalin stralsund 6 azure",
  ],
  trips: [
    "lodz olsztyn", "czestochowa krakow", "bialystok kaunas", "dresden zielona", "brest suwalki",
    "chernyakhovsk plock", "hrodna warszawa", "dresden poznan", "suwalki warszawa", "bialystok lodz",
    "lutsk rzeszow", "czestochowa olsztyn", "kielce suwalki", "lublin zilina", "olomouc plock",
    "chernyakhovsk czestochowa", "lublin wroclaw", "olsztyn szczecin", "kaliningrad wroclaw", "katowice szczecin",
    "gdansk kaunas", "dresden plock", "brest zilina", "chernyakhovsk katowice", "rzeszow zielona",
    "koszalin rzeszow", "alytus bydgoszcz", "kielce praha", "kaliningrad stralsund", "gdansk praha",
    "bydgoszcz lutsk", "lviv poznan", "kaunas lviv", "hrodna zielona", "kosice stralsund",
    "alytus olomouc", "koszalin lutsk", "berlin kosice", "berlin brest",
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
/** The published 35 of 45 trains, on this game's scale of 30. */
const LANTERNS = 23;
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
    if (taken.length > 0) t.note(p.id, `took neighbour cards: ${taken.join(", ")}`);
  }
}

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

const twist = defineTwist<Borders>({
  setup: (t) => ({
    stacks: Object.fromEntries(NEIGHBOURS.map((n) => [n, [...STACKS[n].cards]])) as Record<Neighbour, number[]>,
    met: Object.fromEntries(t.players.map((p) => [p.id, []])),
    cards: Object.fromEntries(t.players.map((p) => [p.id, []])),
  }),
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
  final: (t) => t.players.map((p) => ({ player: p.id, label: "Neighbour cards", points: sum(t.data.cards[p.id]!) })),
  view: (t) => ({
    status: null,
    tallies: t.players.map((p) => ({ player: p.id, label: "Neighbour cards", value: sum(t.data.cards[p.id]!) })),
    marks: [...neighbourOf].flatMap(([place, n]) => {
      const [top, ...rest] = t.data.stacks[n];
      return top === undefined ? [] : [{ at: place, text: String(top), title: `${STACKS[n].name}: the next card is worth ${top}${rest.length > 0 ? `, then ${rest.join(", ")}` : ", and it is the last"}` }];
    }),
  }),
});

export const poland: Expansion = {
  id: "poland", name: "Poland", inspiredBy: "Map Collection 6½: Poland",
  blurb: "Join the lands around Poland and take their cards before your rivals do.",
  rules: [
    "Neighbours: seven lands surround Poland, and each has two or three places on the edge of the chart. Each land has a stack of cards, best on top. The number beside its places is the value of the next card.",
    "Taking cards: when a lane joins a neighbour to a network of yours that holds at least one other neighbour, you take the top card from every neighbour in that network, even those you have cards from already. Each neighbour can set this off only once for you. An empty stack gives nothing.",
    "Places in the same land count as one neighbour. Linking two networks brings no cards if you have already taken cards for every neighbour in them.",
    `The stacks: ${NEIGHBOURS.map((n) => `${STACKS[n].name} ${STACKS[n].cards.join(", ")}`).join("; ")}. Your cards score their value at the end.`,
    `Everyone starts with ${LANTERNS} lanterns. There is no bonus for the longest path.`,
  ],
  players: { min: 2, max: 4 }, tuning: { lanterns: LANTERNS, pathPoints: 0 }, chart, twist,
};
