/** Iberia: commissions are drafted twice, and festival cards that turn up are collected in sets. */
import { chartFrom } from "../charting.ts";
import type { Lane } from "../chart.ts";
import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerId } from "../types.ts";
import { draftChoices, draftChoose, draftStatus, draftWaiting, startDraft, type Drafting } from "./iberia-draft.ts";

const chart = chartFrom({
  places: {
    coruna: "A Coruña @ 118,62",
    gijon: "Gijón @ 293,55",
    santander: "Santander @ 400,55",
    bilbao: "Bilbao @ 485,78 port festival",
    pamplona: "Pamplona @ 562,112 festival",
    leon: "León @ 290,138",
    burgos: "Burgos @ 418,145",
    porto: "Porto @ 98,232 festival",
    salamanca: "Salamanca @ 285,245",
    valladolid: "Valladolid @ 350,200",
    zaragoza: "Zaragoza @ 612,200",
    girona: "Girona @ 865,125",
    barcelona: "Barcelona @ 808,195 port festival",
    tarragona: "Tarragona @ 728,242",
    madrid: "Madrid @ 425,285 port festival",
    coimbra: "Coimbra @ 118,318 festival",
    lisboa: "Lisboa @ 72,408 port festival",
    caceres: "Cáceres @ 247,335",
    badajoz: "Badajoz @ 190,420",
    toledo: "Toledo @ 385,365",
    cuenca: "Cuenca @ 525,315",
    teruel: "Teruel @ 618,295",
    valencia: "Valencia @ 655,380 port festival",
    ibiza: "Ibiza @ 770,440",
    palma: "Palma @ 845,372",
    mao: "Maó @ 940,320",
    albacete: "Albacete @ 540,410",
    alicante: "Alicante @ 658,470",
    cordoba: "Córdoba @ 344,457",
    sevilla: "Sevilla @ 255,505 festival",
    faro: "Faro @ 138,528",
    cadiz: "Cádiz @ 220,592 festival",
    malaga: "Málaga @ 372,575 festival",
    granada: "Granada @ 458,505",
    almeria: "Almería @ 545,575",
    cartagena: "Cartagena @ 625,545",
  },
  lanes: [
    "coruna gijon 5 azure shoal",
    "gijon santander 2 plum shoal",
    "santander bilbao 1 open shoal",
    "coruna leon 5 kelp",
    "gijon leon 1 coral",
    "bilbao pamplona 1 pearl",
    "coruna porto 5 amber shoal",
    "santander burgos 1 azure",
    "bilbao burgos 2 coral",
    "pamplona burgos 4 amber",
    "leon porto 5 azure",
    "leon salamanca 2 pearl",
    "leon salamanca 2 amber",
    "leon valladolid 1 plum",
    "pamplona zaragoza 2 azure",
    "burgos valladolid 1 pearl",
    "porto salamanca 5 open",
    "salamanca valladolid 1 open",
    "porto coimbra 1 open shoal",
    "girona barcelona 1 open shoal",
    "valladolid madrid 3 azure",
    "valladolid madrid 3 kelp",
    "zaragoza tarragona 3 kelp",
    "barcelona tarragona 2 amber",
    "salamanca caceres 2 coral",
    "salamanca caceres 2 open",
    "zaragoza cuenca 4 pearl",
    "zaragoza teruel 2 open",
    "zaragoza teruel 2 coral",
    "coimbra lisboa 2 plum shoal",
    "coimbra caceres 4 amber",
    "madrid toledo 1 amber",
    "coimbra badajoz 3 open",
    "madrid cuenca 2 open",
    "lisboa badajoz 3 kelp",
    "tarragona teruel 3 amber",
    "caceres badajoz 2 pearl",
    "caceres badajoz 2 open",
    "barcelona palma 6 pearl",
    "caceres toledo 4 open",
    "girona mao 5 coral shoal",
    "cuenca teruel 2 plum",
    "cuenca teruel 2 open",
    "teruel valencia 2 kelp",
    "caceres cordoba 5 open",
    "valencia palma 5 coral",
    "cuenca albacete 2 coral",
    "cuenca albacete 2 open",
    "lisboa faro 4 open shoal",
    "ibiza palma 2 open",
    "toledo cordoba 2 plum",
    "toledo cordoba 2 open",
    "badajoz sevilla 2 open",
    "valencia albacete 3 plum",
    "valencia albacete 3 pearl",
    "badajoz faro 3 coral",
    "palma mao 2 azure",
    "valencia alicante 1 open",
    "ibiza alicante 3 pearl",
    "albacete alicante 4 azure",
    "cordoba sevilla 2 kelp",
    "sevilla faro 3 open shoal",
    "albacete granada 3 open",
    "sevilla cadiz 2 azure",
    "cordoba malaga 3 pearl",
    "albacete almeria 5 kelp",
    "faro cadiz 2 amber",
    "cordoba granada 3 coral",
    "cordoba granada 3 open",
    "sevilla malaga 4 open",
    "albacete cartagena 5 plum",
    "alicante cartagena 1 kelp shoal",
    "cadiz malaga 5 plum shoal",
    "malaga granada 2 open",
    "granada almeria 3 plum",
    "almeria cartagena 1 amber shoal",
  ],
  trips: [
    "bilbao valladolid",
    "gijon burgos",
    "girona tarragona",
    "valencia almeria",
    "badajoz cadiz",
    "bilbao salamanca",
    "madrid albacete",
    "valencia ibiza",
    "cordoba faro",
    "cuenca granada",
    "pamplona leon",
    "santander caceres",
    "teruel almeria",
    "bilbao caceres",
    "gijon porto",
    "girona mao",
    "toledo cadiz",
    "zaragoza cartagena",
    "burgos teruel",
    "coimbra cordoba",
    "faro malaga",
    "leon zaragoza",
    "madrid alicante",
    "santander badajoz",
    "valencia mao",
    "valladolid sevilla",
    "coruna lisboa",
    "ibiza granada",
    "pamplona toledo",
    "salamanca albacete",
    "tarragona palma",
    "cuenca cadiz",
    "porto toledo",
    "teruel sevilla",
    "valladolid tarragona",
    "zaragoza palma",
    "badajoz albacete",
    "madrid lisboa",
    "salamanca valencia",
    "burgos cartagena",
    "coruna cuenca",
    "santander granada",
    "bilbao malaga",
    "pamplona faro",
    "gijon almeria",
    "leon girona",
    "barcelona caceres",
    "mao cordoba",
    "porto alicante",
    "coimbra ibiza",
  ],
});

/** Dealt to each player in a draft, and how many of those they keep, as published. */
const PACKET = 6;
const KEEP = 4;

interface Festival { name: string; places: string[]; cards: number; /** Points by cards held; the last holds for more. */ points: number[] }
/**
 * Published: 54 festival cards in all, a set of 3 from Sevilla scores 6, a set of 6 or more from Valencia scores 22,
 * and Porto and Coimbra share their cards.
 */
// Unverified: every other value of this row (the printed cards could not be read), and that all but Porto and Coimbra share it.
const USUAL = [0, 1, 3, 6, 10, 15, 22];
// Unverified: read from a small picture of the card.
const PORTO = [0, 4, 8, 12];
// Unverified: which other places hold festivals, and how many cards each has.
export const FESTIVALS: Festival[] = [
  { name: "Valencia", places: ["valencia"], cards: 8, points: USUAL },
  { name: "Sevilla", places: ["sevilla"], cards: 6, points: USUAL },
  { name: "Pamplona", places: ["pamplona"], cards: 6, points: USUAL },
  { name: "Madrid", places: ["madrid"], cards: 6, points: USUAL },
  { name: "Lisboa", places: ["lisboa"], cards: 6, points: USUAL },
  { name: "Barcelona", places: ["barcelona"], cards: 6, points: USUAL },
  { name: "Málaga", places: ["malaga"], cards: 5, points: USUAL },
  { name: "Bilbao", places: ["bilbao"], cards: 4, points: USUAL },
  { name: "Cádiz", places: ["cadiz"], cards: 4, points: USUAL },
  { name: "Porto and Coimbra", places: ["porto", "coimbra"], cards: 3, points: PORTO },
];
const ALL_CARDS = FESTIVALS.reduce((sum, f) => sum + f.cards, 0);
/** Festival cards are shuffled among this many cargo cards, as published. */
const CARGO_CARDS = 110;
/** How far down the deck the second draft lies, by number of players, as published. */
const draftDepth = (players: number) => (players === 2 ? 1 / 2 : players === 3 ? 2 / 3 : 3 / 4);

/** What lies in the deck of festival cards: an index into FESTIVALS, a cargo card, or the second draft. */
export const CARGO = -1, DRAFT = -2;

export interface Data {
  draft: Drafting | null;
  /** The commission pile, out of reach until the second draft; null after it. */
  reserve: string[] | null;
  /** The end is the top. */
  coming: number[];
  /** Cards in each player's hand when last counted. */
  hands: Record<PlayerId, number>;
  /** Cards waiting at each festival, and those that players hold. */
  out: number[];
  held: Record<PlayerId, number[]>;
  /** A player who must say which of two festivals to visit. */
  visit: { player: PlayerId; festivals: number[] } | null;
}

const setPoints = (festival: number, n: number) => {
  const { points } = FESTIVALS[festival]!;
  return points[Math.min(n, points.length - 1)]!;
};
const festivalPoints = (d: Data, p: PlayerId) => d.held[p]!.reduce((sum, n, i) => sum + setPoints(i, n), 0);
/** Festivals with cards waiting that the lane touches. */
const reached = (d: Data, lane: Lane) =>
  FESTIVALS.flatMap((f, i) => (d.out[i]! > 0 && f.places.some((id) => id === lane.from || id === lane.to) ? [i] : []));
const visitGain = (d: Data, p: PlayerId, i: number) => setPoints(i, d.held[p]![i]! + d.out[i]!) - setPoints(i, d.held[p]![i]!);
const cards = (n: number) => `${n} festival ${n === 1 ? "card" : "cards"}`;
const handSizes = (t: Pick<Table, "players">) => Object.fromEntries(t.players.map((p) => [p.id, Object.values(p.hand).reduce((a, b) => a + b, 0)]));

function visit(t: Table<Data>, p: PlayerId, i: number): void {
  const n = t.data.out[i]!;
  t.data.held[p]![i]! += n;
  t.data.out[i] = 0;
  t.note(p, `took ${cards(n)} from ${FESTIVALS[i]!.name}`);
}

/** Turns over the deck until a cargo card comes, as if the festival cards lay among them. */
function turnUp(t: Table<Data>): void {
  for (let card = t.data.coming.pop(); card !== undefined && card !== CARGO; card = t.data.coming.pop()) {
    if (card === DRAFT) secondDraft(t);
    else {
      t.data.out[card]!++;
      t.note(null, `A festival card turned up at ${FESTIVALS[card]!.name}.`);
    }
  }
}

function secondDraft(t: Table<Data>): void {
  const reserve = t.data.reserve!;
  const size = Math.min(PACKET, Math.floor(reserve.length / t.players.length));
  if (size > PACKET - KEEP && t.players.every((p) => p.lanterns > t.tuning.endLanterns)) {
    t.data.draft = startDraft(t, reserve, size, size - (PACKET - KEEP), false);
    t.note(null, "The second draft of commissions begins.");
  }
  t.pile.push(...reserve);
  t.data.reserve = null;
}

const scale = (points: number[]) => points.slice(1).map((n, i) => `${i + 1}${i === points.length - 2 ? " or more" : ""} score ${n}`).join(", ");

export const iberia: Expansion = {
  id: "iberia",
  name: "The Tiled Peninsula",
  inspiredBy: "Map Collection 8: Iberia",
  blurb: "Draft your commissions, and reach the festivals of Spain and Portugal when their cards are out.",
  rules: [
    `Commissions are drafted. At the start everyone is dealt ${PACKET}, picks one in secret and passes the rest to the left, until all are picked. Then you return two and keep exactly ${KEEP}.`,
    `${ALL_CARDS} festival cards are hidden among the cargo cards. As cards are taken, festival cards turn up and are laid at their places. They do not count as cards you draw. The badge at a place shows how many are waiting.`,
    "When you light a lane that touches a festival, you take every card waiting there. If the lane joins two festivals with cards, you choose one of them. Porto and Coimbra share their cards.",
    `At the end each festival's cards score as a set. By number of cards: ${scale(USUAL)}. Porto and Coimbra: ${scale(PORTO)}.`,
    `The festivals and their cards: ${FESTIVALS.map((f) => `${f.name} ${f.cards}`).join(", ")}.`,
    `A second draft of ${PACKET} each is hidden in the deck too: halfway down with 2 players, two thirds with 3, three quarters with 4 or 5. Packets are passed to the right, and again you keep exactly ${KEEP}. If the pile is short, everyone gets fewer and still returns two. It is left out once somebody has 2 lanterns or fewer.`,
    "Nobody can take commissions on their turn before the second draft.",
    "You have 35 lanterns. There are no points for the longest path.",
  ],
  players: { min: 2, max: 5 },
  chart,
  tuning: { lanterns: 35, setupOffer: 0, pathPoints: 0 },
  twist: defineTwist<Data>({
    setup(t) {
      const reserve = t.pile.splice(0);
      const deck = t.shuffle([...FESTIVALS.flatMap((f, i) => Array<number>(f.cards).fill(i)), ...Array<number>(CARGO_CARDS).fill(CARGO)]);
      deck.splice(Math.round(deck.length * (1 - draftDepth(t.players.length))), 0, DRAFT);
      return {
        draft: startDraft(t, reserve, PACKET, KEEP, true), reserve, coming: deck, hands: handSizes(t),
        out: FESTIVALS.map(() => 0), held: Object.fromEntries(t.players.map((p) => [p.id, FESTIVALS.map(() => 0)])), visit: null,
      };
    },
    drew(t, p) {
      const now = handSizes(t);
      const taken = now[p.id]! - t.data.hands[p.id]!;
      t.data.hands = now;
      for (let i = 0; i < taken; i++) turnUp(t);
    },
    waiting: ({ data: { draft, visit: v } }) => (draft ? draftWaiting(draft) : v ? [v.player] : []),
    choices(t, p) {
      const { draft, visit: v } = t.data;
      if (draft) return draftChoices(t, p, draft);
      if (v?.player !== p.id) return [];
      return v.festivals.map((i) => ({
        id: `visit-${i}`, label: `Take ${cards(t.data.out[i]!)} from ${FESTIVALS[i]!.name}`,
        detail: `You hold ${t.data.held[p.id]![i]!} from there. Adds ${visitGain(t.data, p.id, i)} points.`,
        group: "Choose one festival", at: FESTIVALS[i]!.places[0]!, endsTurn: false, worth: visitGain(t.data, p.id, i),
      }));
    },
    choose(t, p, id) {
      const { draft } = t.data;
      if (!draft) {
        t.data.visit = null;
        visit(t, p.id, Number(id.slice("visit-".length)));
      } else if (draftChoose(t, p, draft, id, t.data.reserve ?? t.pile)) {
        t.data.draft = null;
        if (t.data.reserve) t.data.reserve = t.shuffle(t.data.reserve);
      }
    },
    payments(t, p, lane, options) {
      const gain = Math.max(0, ...reached(t.data, lane).map((i) => visitGain(t.data, p.id, i)));
      return gain > 0 ? options.map((o) => ({ ...o, worth: (o.worth ?? 0) + gain })) : options;
    },
    lit(t, p, lane) {
      const festivals = reached(t.data, lane);
      if (festivals.length > 1) t.data.visit = { player: p.id, festivals };
      else if (festivals.length === 1) visit(t, p.id, festivals[0]!);
    },
    turnEnd(t) { t.data.hands = handSizes(t); },
    final: (t) => t.players.map((p) => ({ player: p.id, label: "Festivals", points: festivalPoints(t.data, p.id) })),
    view(t, you) {
      const { draft, held, out, reserve } = t.data;
      const sets = held[you]!.flatMap((n, i) => (n > 0 ? [`${FESTIVALS[i]!.name} ${n}`] : []));
      const parts = [
        sets.length > 0 ? `Your festival cards: ${sets.join(", ")}. They score ${festivalPoints(t.data, you)}.` : "",
        reserve ? "The second draft is still to come." : "",
      ];
      return {
        status: draft ? draftStatus(t, draft, you) : parts.filter(Boolean).join(" ") || null,
        tallies: t.players.map((p) => ({ player: p.id, label: "Festival cards", value: held[p.id]!.reduce((a, b) => a + b, 0) })),
        marks: FESTIVALS.flatMap((f, i) => (out[i]! > 0
          ? f.places.map((at) => ({ at, text: String(out[i]), title: `${cards(out[i]!)} waiting at ${f.name}` })) : [])),
      };
    },
  }),
};
