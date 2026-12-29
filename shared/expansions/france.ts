import { CARGOES, type Cargo, type Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import { CARD_NAMES, type PlayerId } from "../types.ts";
import { cheapestWay, isJoined, mostJoined, stillFree, twinOf } from "./france-ways.ts";

/** Track pieces of each colour by length: 8 in all, 64 for the eight colours as published. Unverified: how they divide by length. */
export const MARKERS: readonly number[] = [0, 0, 2, 3, 1, 1, 1];
const PAGE = 8;

interface Data {
  /** lane id -> the marker laid there. It stays on record when the lane is lit, but is back in the supply. */
  charted: Record<string, Cargo>;
  owing: PlayerId | null;
  /** How far the player has leafed through the list. */
  page: number;
}
type T = Table<Data>;

const isMarkerLane = (lane: Lane) => lane.tags?.includes("marker-lane") ?? false;

export function markersLeft(t: Pick<T, "data" | "lit" | "lane">, cargo: Cargo, length: number): number {
  const out = Object.entries(t.data.charted).filter(([id, c]) => c === cargo && t.lit[id] === undefined && t.lane(id).length === length);
  return MARKERS[length]! - out.length;
}

/** With 2 or 3 players only one route of a double is ever built. */
const shutByTwin = (t: T, lane: Lane): boolean => {
  const twin = twinOf(t, lane);
  return t.players.length < t.tuning.twinSeats && twin !== undefined && (t.data.charted[twin.id] !== undefined || t.lit[twin.id] !== undefined);
};

function chartable(t: T): { lane: Lane; cargoes: Cargo[] }[] {
  const free = t.chart.lanes.filter((l) => isMarkerLane(l) && t.data.charted[l.id] === undefined && t.lit[l.id] === undefined && !shutByTwin(t, l));
  const left = new Map<number, Cargo[]>();
  return free.flatMap((lane) => {
    if (!left.has(lane.length)) left.set(lane.length, CARGOES.filter((c) => markersLeft(t, c, lane.length) > 0));
    const cargoes = left.get(lane.length)!;
    return cargoes.length > 0 ? [{ lane, cargoes }] : [];
  });
}

interface Idea { lane: Lane; cargo: Cargo; worth: number; onWay: boolean }

/** Every marker the player could lay, the most useful to them first. */
function ideas(t: T, p: PlayerState): Idea[] {
  const use = new Map<string, number>();
  const wants = new Map<Cargo, number>(); // cards already spoken for by charted lanes on their ways
  for (const id of p.commissions) {
    const c = t.commission(id);
    if (isJoined(t, p.id, c)) continue;
    const way = cheapestWay(t, c.from, c.to, (l) => (t.lit[l.id] === p.id ? 0 : stillFree(t, p.id, l) && !(isMarkerLane(l) && !t.data.charted[l.id] && shutByTwin(t, l)) ? l.length + 0.6 : Infinity));
    if (!way || way.cost > p.lanterns + 4) continue;
    for (const l of way.lanes) {
      if (t.lit[l.id] === p.id) continue;
      use.set(l.id, (use.get(l.id) ?? 0) + c.value / way.cost);
      const cargo = t.data.charted[l.id] ?? l.cargo;
      if (cargo) wants.set(cargo, Math.max(wants.get(cargo) ?? 0, l.length));
    }
  }
  const near = new Set(t.owned(p.id).flatMap((l) => [l.from, l.to]));
  const spare = (c: Cargo) => p.hand[c] - 0.7 * (wants.get(c) ?? 0);
  return chartable(t).flatMap(({ lane, cargoes }) => {
    const onWay = use.has(lane.id);
    const value = (use.get(lane.id) ?? 0) * 3 + (near.has(lane.from) || near.has(lane.to) ? 0.6 : 0) + 0.25 * lane.length;
    return [...cargoes].sort((a, b) => spare(b) - spare(a)).map((cargo, rank) => ({
      lane, cargo, onWay, worth: value + 0.5 * Math.min(lane.length, Math.max(0, spare(cargo))) - 1.6 * rank,
    }));
  }).sort((a, b) => b.worth - a.worth);
}

/** A page of the list; the first holds at most two cargoes for any lane and always a few lanes off the player's ways. */
function shortlist(t: T, p: PlayerState): { page: Idea[]; more: boolean } {
  const all = ideas(t, p);
  const first: Idea[] = [];
  const add = (from: Idea[], limit: number) => {
    for (const idea of from) {
      if (first.length >= limit) return;
      if (!first.includes(idea) && first.filter((i) => i.lane === idea.lane).length < 2) first.push(idea);
    }
  };
  add(all.filter((i) => i.onWay), PAGE - 2);
  add(all.filter((i) => !i.onWay && !first.some((f) => f.lane === i.lane)), PAGE);
  add(all, PAGE);
  const ordered = [...first, ...all.filter((i) => !first.includes(i))];
  const pages = Math.ceil(ordered.length / PAGE);
  const at = pages > 0 ? t.data.page % pages : 0;
  return { page: ordered.slice(at * PAGE, (at + 1) * PAGE), more: pages > 1 };
}

const waiting = (t: T) => t.data.owing !== null && chartable(t).length > 0;

const twist = defineTwist<Data>({
  setup: () => ({ charted: {}, owing: null, page: 0 }),
  cargo: (t, lane) => t.data.charted[lane.id],
  blocked(t, _p, lane) {
    if (!isMarkerLane(lane) || t.data.charted[lane.id]) return null;
    return shutByTwin(t, lane) ? { why: "With 2 or 3 players only one route of a double can be built.", forever: true } : { why: "Nobody has built that track yet." };
  },
  drew(t, p) {
    t.data.owing = chartable(t).length > 0 ? p.id : null;
    t.data.page = 0;
  },
  waiting: (t) => (waiting(t) ? [t.data.owing!] : []),
  choices(t, p) {
    if (t.data.owing !== p.id) return [];
    const { page, more } = shortlist(t, p);
    const name = (id: string) => t.island(id).name;
    return [
      ...page.map(({ lane, cargo, worth, onWay }) => ({
        id: `${cargo} ${lane.id}`, label: `${name(lane.from)} to ${name(lane.to)}: ${lane.length} ${CARD_NAMES[cargo]}`,
        detail: `You hold ${p.hand[cargo]} ${CARD_NAMES[cargo]}.${onWay ? " On the way for a ticket of yours." : ""}`,
        group: "Build a track", at: lane.id, endsTurn: false, worth,
      })),
      ...(more ? [{ id: "more", label: "Show other tracks", group: "Build a track", endsTurn: false, worth: -100 }] : []),
    ];
  },
  choose(t, p, id) {
    if (id === "more") { t.data.page++; return; }
    const [cargo, lane] = id.split(" ") as [Cargo, string];
    t.data.charted[lane] = cargo;
    t.data.owing = null;
    const { from, to, length } = t.lane(lane);
    t.note(p.id, `built ${t.island(from).name} to ${t.island(to).name}: ${length} ${CARD_NAMES[cargo]}`);
  },
  final: mostJoined,
  view(t) {
    const open = chartable(t).length;
    return { status: open > 0 ? `${open} track${open === 1 ? "" : "s"} can still be built.` : "No track is left to build." };
  },
});

export const france: Expansion = {
  id: "france", name: "Uncharted France", inspiredBy: "Map Collection 6: France",
  blurb: "Most routes have no colour until someone builds their track, so every card you draw also shapes the map.",
  rules: [
    "The pale, dashed routes are track beds. Nobody may claim one until its track is built. The other routes are ready from the start.",
    "Each time you draw cards, you must then build one track: lay a track piece of the same length on a track bed. Its colour becomes the colour of the route, and anyone may claim it from then on.",
    `Each colour has ${MARKERS[2]} pieces of 2 spaces, ${MARKERS[3]} of 3, and ${MARKERS[4]} each of 4, 5 and 6: 64 pieces in all. When a route is claimed, its piece goes back to the supply.`,
    "You are shown 8 possible tracks at a time, first those on the way for your own tickets. Ask for other tracks to see the rest.",
    "With 2 or 3 players only one route of a double can be built. If no track can be built, you skip it.",
    "Everyone has 40 trains and starts with 8 cards. You are dealt 5 tickets and keep at least 3. Later you draw 4 and keep at least 1.",
    "At the end the longest path scores 10 and whoever completed the most tickets scores 15. Everyone tied for either scores.",
  ],
  players: { min: 2, max: 5 },
  tuning: { lanterns: 40, startingCards: 8, setupOffer: 5, setupKeep: 3, playOffer: 4 },
  twist,
  chart: chartFrom({
    places: {
      calais: "Calais @ 500,52", lille: "Lille @ 615,70 port", rouen: "Rouen @ 465,160", amiens: "Amiens @ 552,138", lehavre: "Le Havre @ 370,125",
      cherbourg: "Cherbourg @ 255,115", brest: "Brest @ 62,215 port", saintmalo: "Saint-Malo @ 222,215", rennes: "Rennes @ 272,298",
      lorient: "Lorient @ 145,300", nantes: "Nantes @ 238,388", lemans: "Le Mans @ 388,262", paris: "Paris @ 549,216 port", reims: "Reims @ 665,165",
      metz: "Metz @ 795,158", strasbourg: "Strasbourg @ 930,200 port", troyes: "Troyes @ 660,262", orleans: "Orléans @ 495,322",
      tours: "Tours @ 390,372", dijon: "Dijon @ 755,330", mulhouse: "Mulhouse @ 885,300", geneve: "Genève @ 865,415", bourges: "Bourges @ 588,378",
      poitiers: "Poitiers @ 389,456", larochelle: "La Rochelle @ 278,482", limoges: "Limoges @ 497,474", clermont: "Clermont @ 613,473",
      lyon: "Lyon @ 738,435", grenoble: "Grenoble @ 820,505", bordeaux: "Bordeaux @ 330,560", bayonne: "Bayonne @ 215,598",
      toulouse: "Toulouse @ 468,580", montpellier: "Montpellier @ 655,570", marseille: "Marseille @ 768,590 port", nice: "Nice @ 910,570",
    },
    lanes: [
      "calais rouen 2 open marker-lane", "calais lille 3 pearl", "calais lehavre 4 open marker-lane", "lille reims 2 amber", "amiens rouen 1 pearl",
      "amiens paris 1 azure", "amiens lille 2 open", "amiens calais 2 kelp", "lehavre rouen 2 open", "cherbourg saintmalo 2 open",
      "cherbourg lehavre 2 open marker-lane", "brest lorient 2 jet", "brest saintmalo 4 open marker-lane", "brest cherbourg 6 open marker-lane",
      "rennes saintmalo 2 amber", "lorient saintmalo 2 plum", "lorient rennes 3 azure", "lorient nantes 3 open marker-lane",
      "nantes tours 3 open marker-lane", "nantes rennes 2 open marker-lane", "lemans paris 3 open marker-lane", "lemans paris 3 open marker-lane",
      "lemans tours 2 open marker-lane", "lemans rennes 2 open marker-lane", "lemans orleans 3 open marker-lane", "paris troyes 3 open marker-lane",
      "paris troyes 3 open marker-lane", "paris reims 3 open marker-lane", "paris reims 3 open marker-lane", "paris rouen 2 open marker-lane",
      "paris rouen 2 open marker-lane", "reims troyes 2 open", "metz reims 3 open marker-lane", "metz strasbourg 3 open marker-lane",
      "metz mulhouse 4 open marker-lane", "orleans paris 2 open marker-lane", "orleans paris 2 open marker-lane", "orleans tours 3 open marker-lane",
      "orleans tours 3 open marker-lane", "dijon lyon 2 open marker-lane", "dijon lyon 2 open marker-lane", "dijon troyes 3 open marker-lane",
      "dijon mulhouse 3 open marker-lane", "mulhouse strasbourg 2 coral", "geneve grenoble 2 open", "geneve mulhouse 2 open marker-lane",
      "geneve lyon 3 open marker-lane", "bourges dijon 4 open marker-lane", "bourges clermont 2 open marker-lane",
      "bourges orleans 2 open marker-lane", "bourges troyes 3 open marker-lane", "poitiers tours 1 open", "larochelle nantes 2 kelp",
      "larochelle poitiers 3 open marker-lane", "limoges poitiers 2 copper", "limoges toulouse 2 open", "clermont lyon 3 open marker-lane",
      "clermont lyon 3 open marker-lane", "clermont montpellier 2 open", "clermont limoges 2 jet", "lyon marseille 3 open marker-lane",
      "grenoble marseille 2 copper", "grenoble lyon 2 open marker-lane", "grenoble nice 2 open marker-lane", "bordeaux limoges 4 open marker-lane",
      "bordeaux larochelle 2 coral", "bordeaux poitiers 2 open marker-lane", "bordeaux toulouse 3 open marker-lane", "bayonne bordeaux 2 plum",
      "bayonne larochelle 3 open marker-lane", "bayonne nantes 5 open marker-lane", "montpellier toulouse 5 open marker-lane",
      "marseille montpellier 2 open marker-lane", "marseille montpellier 2 open marker-lane", "marseille nice 4 open marker-lane",
    ],
    trips: [
      "nantes poitiers", "lehavre paris", "rennes tours", "clermont toulouse", "marseille nice", "brest saintmalo", "metz mulhouse", "orleans rouen",
      "amiens bourges", "bayonne tours", "limoges lyon", "calais cherbourg", "grenoble strasbourg", "reims strasbourg", "bayonne lemans",
      "clermont reims", "limoges troyes", "bordeaux lorient", "lyon orleans", "dijon lille", "marseille orleans", "bordeaux bourges", "rouen lorient",
      "amiens limoges", "lille lyon", "calais dijon", "lehavre tours", "poitiers troyes", "larochelle paris", "dijon toulouse", "geneve reims",
      "bourges larochelle", "lemans montpellier", "montpellier rouen", "nantes montpellier", "lehavre poitiers", "grenoble lille", "calais bordeaux",
      "marseille amiens", "bordeaux geneve", "poitiers mulhouse", "metz cherbourg", "brest clermont", "troyes bayonne", "metz nantes",
      "larochelle nice", "toulouse lehavre", "grenoble rennes", "saintmalo marseille", "larochelle mulhouse", "nantes strasbourg", "brest metz",
      "cherbourg grenoble", "nice rennes", "geneve saintmalo", "lorient mulhouse", "nice cherbourg", "brest strasbourg",
    ],
  }),
};
