/** Iberia: commissions are drafted twice, and festival cards that turn up are collected in sets. */
import { chartFrom } from "../charting.ts";
import type { Lane } from "../chart.ts";
import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { Choice, PlayerId } from "../types.ts";
import { cheapestWay, lengthOf } from "./iberia-ways.ts";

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
    caceres: "Cáceres @ 252,345",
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
    cordoba: "Córdoba @ 352,465",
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
export const KEEP = 4;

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
/** The second draft comes once this share of the festival cards has turned up: as far down the deck as published. */
const laterDraft = (players: number) => Math.ceil(ALL_CARDS * (players === 2 ? 1 / 2 : players === 3 ? 2 / 3 : 3 / 4));

interface Drafting {
  packets: Record<PlayerId, string[]>;
  /** Picks stay here, unseen, until everyone has made theirs. */
  picks: Record<PlayerId, string | null>;
  drafted: Record<PlayerId, string[]>;
}
interface Data {
  draft: Drafting | null;
  /** After a draft: what players who still have commissions to return have drafted. */
  trim: Record<PlayerId, string[]>;
  /** How many commissions each keeps from the draft in progress. */
  keep: number;
  /** The pile, out of reach until the second draft; null after it. */
  reserve: string[] | null;
  /** Festival cards still to turn up, as indexes into FESTIVALS. The end is the top. */
  coming: number[];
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

function visit(t: Table<Data>, p: PlayerId, i: number): void {
  const n = t.data.out[i]!;
  t.data.held[p]![i]! += n;
  t.data.out[i] = 0;
  t.note(p, `took ${cards(n)} from ${FESTIVALS[i]!.name}`);
}

const tripName = (t: Table<Data>, id: string) => {
  const c = t.commission(id);
  return `${t.island(c.from).name} to ${[c.to, ...(c.options ?? []).map((o) => o.to)].map((to) => t.island(to).name).join(" or ")}`;
};

function deal(t: Pick<Table, "players">, pile: string[], size: number): Drafting {
  const each = <T>(make: () => T) => Object.fromEntries(t.players.map((p) => [p.id, make()]));
  return { packets: each(() => pile.splice(0, size)), picks: each(() => null), drafted: each(() => []) };
}

/** Everyone has picked: hand over the picks and pass the packets on. The last card of each packet is no choice at all. */
function passOn(t: Table<Data>, draft: Drafting): void {
  const ids = t.players.map((p) => p.id);
  for (const id of ids) {
    const pick = draft.picks[id]!;
    draft.drafted[id]!.push(pick);
    draft.packets[id] = draft.packets[id]!.filter((c) => c !== pick);
    draft.picks[id] = null;
  }
  const packets = ids.map((id) => draft.packets[id]!);
  const from = t.phase === "setup" ? ids.length - 1 : 1; // to the left at first, to the right later
  ids.forEach((id, seat) => { draft.packets[id] = packets[(seat + from) % ids.length]!; });
  if (packets[0]!.length > 1) return;
  for (const id of ids) draft.drafted[id]!.push(...draft.packets[id]!);
  t.data.draft = null;
  t.data.trim = draft.drafted;
}

function release(t: Table<Data>): void {
  t.pile.push(...t.data.reserve ?? []);
  t.data.reserve = null;
}

/** What a commission is likely to bring this player from here, given others they also want. */
function estimate(t: Table<Data>, p: PlayerState, id: string, others: readonly string[]): number {
  const { from, to, value } = t.commission(id);
  const way = cheapestWay(t, p.id, from, to);
  if (!way) return -value;
  const wanted = others.map((other) => t.commission(other));
  const busy = wanted.reduce((sum, c) => sum + 0.6 * lengthOf(cheapestWay(t, p.id, c.from, c.to) ?? []), 0);
  const cost = lengthOf(way);
  // Commissions that lie close together share lanes.
  const ends = [t.island(from), t.island(to)];
  const near = Math.min(200, ...wanted.flatMap((c) => [t.island(c.from), t.island(c.to)]).flatMap((a) => ends.map((b) => Math.hypot(a.x - b.x, a.y - b.y))));
  return (busy + cost <= p.lanterns * 0.85 ? value - 0.5 * cost : -value) - near / 60;
}

function draftChoices(t: Table<Data>, p: PlayerState, draft: Drafting): Choice[] {
  const mine = [...p.commissions, ...draft.drafted[p.id]!];
  return draft.packets[p.id]!.map((id) => ({
    id: `pick-${id}`, label: tripName(t, id), detail: `Worth ${t.commission(id).value} points`,
    group: `Pick one, then pass the rest to the ${t.phase === "setup" ? "left" : "right"}`,
    at: t.commission(id).from, endsTurn: false, worth: estimate(t, p, id, mine),
  }));
}

function trimChoices(t: Table<Data>, p: PlayerState, drafted: readonly string[]): Choice[] {
  return drafted.map((id) => ({
    id: `return-${id}`, label: `Return ${tripName(t, id)}`, detail: `Worth ${t.commission(id).value} points`,
    group: `Return ${drafted.length - t.data.keep} of the commissions you drafted`, at: t.commission(id).from, endsTurn: false,
    worth: -estimate(t, p, id, [...p.commissions, ...drafted.filter((c) => c !== id)]),
  }));
}

function returnOne(t: Table<Data>, p: PlayerState, id: string): void {
  const { trim, keep } = t.data;
  trim[p.id] = trim[p.id]!.filter((c) => c !== id);
  // Returned cards go under the pile, or into the reserve while that is out of reach.
  (t.phase === "setup" ? t.data.reserve! : t.pile).push(id);
  if (trim[p.id]!.length > keep) return;
  p.commissions.push(...trim[p.id]!);
  delete trim[p.id];
  t.note(p.id, `kept ${keep} commissions`);
  if (t.phase === "setup" && Object.keys(trim).length === 0) t.data.reserve = t.shuffle(t.data.reserve!);
}

export const iberia: Expansion = {
  id: "iberia",
  name: "The Tiled Peninsula",
  inspiredBy: "Map Collection 8: Iberia",
  blurb: "Draft your commissions, and reach the festivals of Spain and Portugal when their cards are out.",
  rules: [
    `Commissions are drafted. At the start everyone is dealt ${PACKET}, picks one in secret and passes the rest to the left, until all are picked. Then you return two and keep exactly ${KEEP}.`,
    `There are ${ALL_CARDS} festival cards. Each time a player takes cards from the market or the deck, one festival card turns up and is laid at its place. The badge there shows how many are waiting.`,
    "When you light a lane that touches a festival, you take every card waiting there. If the lane joins two festivals with cards, you choose one of them. Porto and Coimbra share their cards.",
    `At the end each festival's cards score as a set. By number of cards: ${USUAL.slice(1).map((points, i) => `${i + 1}${i === USUAL.length - 2 ? " or more" : ""} score ${points}`).join(", ")}. Porto and Coimbra: ${PORTO.slice(1).map((points, i) => `${i + 1} score ${points}`).join(", ")}.`,
    `The festivals and their cards: ${FESTIVALS.map((f) => `${f.name} ${f.cards}`).join(", ")}.`,
    `A second draft of ${PACKET} each, passed to the right, starts when ${laterDraft(2)} festival cards have turned up with 2 players, ${laterDraft(3)} with 3, or ${laterDraft(4)} with 4 or 5. Again you keep exactly ${KEEP}. It is left out once somebody has 5 lanterns or fewer. If the pile is short, everyone gets fewer cards and still returns two.`,
    "Nobody can take commissions on their turn before the second draft.",
    "There are no points for the longest path.",
  ],
  players: { min: 2, max: 5 },
  chart,
  tuning: { setupOffer: 0, pathPoints: 0 },
  twist: defineTwist<Data>({
    setup(t) {
      const reserve = t.pile.splice(0);
      return {
        draft: deal(t, reserve, PACKET), trim: {}, keep: KEEP, reserve,
        coming: t.shuffle(FESTIVALS.flatMap((f, i) => Array<number>(f.cards).fill(i))),
        out: FESTIVALS.map(() => 0),
        held: Object.fromEntries(t.players.map((p) => [p.id, FESTIVALS.map(() => 0)])),
        visit: null,
      };
    },
    drew(t) {
      const { coming, out } = t.data;
      const turned = coming.pop();
      if (turned === undefined) return;
      out[turned]!++;
      t.note(null, `A festival card turned up at ${FESTIVALS[turned]!.name}.`);
      if (!t.data.reserve || ALL_CARDS - coming.length < laterDraft(t.players.length)) return;
      const size = Math.min(PACKET, Math.floor(t.data.reserve.length / t.players.length));
      if (size > PACKET - KEEP && t.players.every((p) => p.lanterns > 5)) {
        t.data.draft = deal(t, t.data.reserve, size);
        t.data.keep = size - (PACKET - KEEP);
        t.note(null, "The second draft of commissions begins.");
      }
      release(t);
    },
    waiting({ data: { draft, trim, visit: v } }) {
      if (draft) return Object.keys(draft.picks).filter((id) => draft.picks[id] === null);
      return v ? [v.player] : Object.keys(trim);
    },
    choices(t, p) {
      const { draft, trim, visit: v } = t.data;
      if (draft) return draft.picks[p.id] === null ? draftChoices(t, p, draft) : [];
      if (v) {
        return v.player !== p.id ? [] : v.festivals.map((i) => ({
          id: `visit-${i}`, label: `Take ${cards(t.data.out[i]!)} from ${FESTIVALS[i]!.name}`,
          detail: `You hold ${t.data.held[p.id]![i]!} from there. Adds ${visitGain(t.data, p.id, i)} points.`,
          group: "Choose one festival", at: FESTIVALS[i]!.places[0]!, endsTurn: false, worth: visitGain(t.data, p.id, i),
        }));
      }
      return trim[p.id] ? trimChoices(t, p, trim[p.id]!) : [];
    },
    choose(t, p, id) {
      const { draft } = t.data;
      if (draft) {
        draft.picks[p.id] = id.slice("pick-".length);
        if (Object.values(draft.picks).every((pick) => pick !== null)) passOn(t, draft);
      } else if (t.data.visit) {
        t.data.visit = null;
        visit(t, p.id, Number(id.slice("visit-".length)));
      } else returnOne(t, p, id.slice("return-".length));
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
    final: (t) => t.players.map((p) => ({ player: p.id, label: "Festivals", points: festivalPoints(t.data, p.id) })),
    view(t, you) {
      const { draft, trim, held, out, reserve } = t.data;
      const drafted = [...(draft?.drafted[you] ?? trim[you] ?? []), ...(draft?.picks[you] ? [draft.picks[you]] : [])];
      const sets = held[you]!.flatMap((n, i) => (n > 0 ? [`${FESTIVALS[i]!.name} ${n}`] : []));
      const parts = draft || trim[you]
        ? [`You have drafted ${drafted.length > 0 ? drafted.map((id) => tripName(t, id)).join(", ") : "nothing yet"}.`]
        : [
          sets.length > 0 ? `Your festival cards: ${sets.join(", ")}. They score ${festivalPoints(t.data, you)}.` : "",
          reserve && t.phase === "playing" ? `Second draft after ${laterDraft(t.players.length) - (ALL_CARDS - t.data.coming.length)} more festival cards.` : "",
        ];
      return {
        status: parts.filter(Boolean).join(" ") || null,
        tallies: t.players.map((p) => ({ player: p.id, label: "Festival cards", value: held[p.id]!.reduce((a, b) => a + b, 0) })),
        marks: FESTIVALS.flatMap((f, i) => (out[i]! > 0
          ? f.places.map((at) => ({ at, text: String(out[i]), title: `${cards(out[i]!)} waiting at ${f.name}` })) : [])),
      };
    },
  }),
};
