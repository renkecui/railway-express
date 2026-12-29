import { CARGOES, type Cargo, type Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, STANDARD, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { PlayerId } from "../types.ts";
import { cheapestWay, isJoined, mostJoined, stillFree, twinOf } from "./france-ways.ts";

/** Markers of each cargo by lane length. Unverified: the published set has 64 pieces, but how they divide is not in its rules. */
export const MARKERS: readonly number[] = [0, 0, 3, 3, 2, 1, 1];
const PAGE = 8;
/** Published: 40 trains against the usual 45. */
const LANTERNS = Math.round((STANDARD.lanterns * 40) / 45);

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

/** With 2 or 3 players only one lane of a pair is ever charted. */
const shutByTwin = (t: T, lane: Lane): boolean => {
  const twin = twinOf(t, lane);
  return t.players.length <= 3 && twin !== undefined && (t.data.charted[twin.id] !== undefined || t.lit[twin.id] !== undefined);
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
    return shutByTwin(t, lane) ? { why: "With 2 or 3 players only one of those twin lanes can be charted.", forever: true } : { why: "Nobody has charted that lane yet." };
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
        id: `${cargo} ${lane.id}`, label: `${name(lane.from)} to ${name(lane.to)}: ${lane.length} ${cargo}`,
        detail: `You hold ${p.hand[cargo]} ${cargo}.${onWay ? " On the way to a commission of yours." : ""}`,
        group: "Chart a lane", at: lane.id, endsTurn: false, worth,
      })),
      ...(more ? [{ id: "more", label: "Show other lanes", group: "Chart a lane", endsTurn: false, worth: -100 }] : []),
    ];
  },
  choose(t, p, id) {
    if (id === "more") { t.data.page++; return; }
    const [cargo, lane] = id.split(" ") as [Cargo, string];
    t.data.charted[lane] = cargo;
    t.data.owing = null;
    const { from, to, length } = t.lane(lane);
    t.note(p.id, `charted ${t.island(from).name} to ${t.island(to).name} for ${length} ${cargo}`);
  },
  final: mostJoined,
  view(t) {
    const open = chartable(t).length;
    return { status: open > 0 ? `${open} lanes can still be charted.` : "No lane is left to chart." };
  },
});

export const france: Expansion = {
  id: "france", name: "Uncharted France", inspiredBy: "Map Collection 6: France",
  blurb: "Most lanes have no cargo until someone charts them, so every card you draw also shapes the map.",
  rules: [
    "Lanes marked as marker lanes start uncharted, with no cargo, and nobody may light them yet. The other lanes are ready from the start.",
    "Each time you draw cards, from the market or the deck, you must then chart one uncharted lane: lay a cargo marker of its length on it. From then on anyone may light it with that cargo.",
    `Each cargo has ${MARKERS[2]} markers of length 2, ${MARKERS[3]} of length 3, ${MARKERS[4]} of length 4, ${MARKERS[5]} of length 5 and ${MARKERS[6]} of length 6. When a marked lane is lit, its marker goes back to the supply.`,
    "You are shown 8 markers at a time, first those on the way to your own commissions. Ask for other lanes to see the rest.",
    "With 2 or 3 players only one lane of a pair can be charted. If no lane can be charted, you skip it.",
    `You start with 8 cards and ${LANTERNS} lanterns. You are dealt 5 commissions and keep at least 3. Later you draw 4 and keep at least 1.`,
    "At the end the longest path scores 10 and whoever joined the most commissions scores 15. Everyone tied for either scores.",
  ],
  players: { min: 2, max: 5 },
  tuning: { lanterns: LANTERNS, startingCards: 8, setupOffer: 5, setupKeep: 3, playOffer: 4 },
  twist,
  chart: chartFrom({
    places: {
      calais: "Calais @ 500,52", lille: "Lille @ 615,70 port", rouen: "Rouen @ 465,160", amiens: "Amiens @ 552,138", lehavre: "Le Havre @ 370,125",
      cherbourg: "Cherbourg @ 255,115", brest: "Brest @ 62,215 port", saintmalo: "Saint-Malo @ 222,215", rennes: "Rennes @ 272,298",
      lorient: "Lorient @ 145,300", nantes: "Nantes @ 238,388", lemans: "Le Mans @ 388,262", paris: "Paris @ 535,228 port", reims: "Reims @ 665,165",
      metz: "Metz @ 795,158", strasbourg: "Strasbourg @ 930,200 port", troyes: "Troyes @ 660,262", orleans: "Orléans @ 495,322",
      tours: "Tours @ 390,372", dijon: "Dijon @ 755,330", mulhouse: "Mulhouse @ 885,300", geneve: "Genève @ 865,415", bourges: "Bourges @ 588,378",
      poitiers: "Poitiers @ 395,462", larochelle: "La Rochelle @ 268,482", limoges: "Limoges @ 490,480", clermont: "Clermont @ 610,480",
      lyon: "Lyon @ 738,435", grenoble: "Grenoble @ 820,505", bordeaux: "Bordeaux @ 330,560", bayonne: "Bayonne @ 215,598",
      toulouse: "Toulouse @ 468,580", montpellier: "Montpellier @ 655,570", marseille: "Marseille @ 768,590 port", nice: "Nice @ 910,570",
    },
    lanes: [
      "calais rouen 2 open marker-lane", "calais lille 3 pearl", "calais lehavre 4 open marker-lane", "lille reims 2 coral", "amiens rouen 1 kelp",
      "amiens paris 1 coral", "amiens lille 2 open", "amiens calais 2 amber", "lehavre rouen 2 open", "cherbourg saintmalo 2 open",
      "cherbourg lehavre 2 open marker-lane", "brest lorient 2 coral", "brest saintmalo 4 open marker-lane", "brest cherbourg 6 open marker-lane",
      "rennes saintmalo 2 azure", "lorient saintmalo 2 kelp", "lorient rennes 3 plum", "lorient nantes 3 open marker-lane",
      "nantes tours 3 open marker-lane", "nantes rennes 2 open marker-lane", "lemans paris 3 open marker-lane", "lemans paris 3 open marker-lane",
      "lemans tours 2 open marker-lane", "lemans rennes 2 open marker-lane", "lemans orleans 3 open marker-lane", "paris troyes 3 open marker-lane",
      "paris troyes 3 open marker-lane", "paris reims 3 open marker-lane", "paris reims 3 open marker-lane", "paris rouen 2 open marker-lane",
      "paris rouen 2 open marker-lane", "reims troyes 2 open", "metz reims 3 open marker-lane", "metz strasbourg 3 open marker-lane",
      "metz mulhouse 4 open shoal marker-lane", "orleans paris 2 open marker-lane", "orleans paris 2 open marker-lane",
      "orleans tours 3 open marker-lane", "orleans tours 3 open marker-lane", "dijon lyon 2 open marker-lane", "dijon lyon 2 open marker-lane",
      "dijon troyes 3 open marker-lane", "dijon mulhouse 3 open marker-lane", "mulhouse strasbourg 2 plum shoal", "geneve grenoble 2 open shoal",
      "geneve mulhouse 2 open shoal marker-lane", "geneve lyon 3 open shoal marker-lane", "bourges dijon 4 open marker-lane",
      "bourges clermont 2 open shoal marker-lane", "bourges orleans 2 open marker-lane", "bourges troyes 3 open marker-lane", "poitiers tours 1 open",
      "larochelle nantes 2 amber", "larochelle poitiers 3 open marker-lane", "limoges poitiers 2 amber", "limoges toulouse 2 open",
      "clermont lyon 3 open shoal marker-lane", "clermont lyon 3 open shoal marker-lane", "clermont montpellier 2 open shoal",
      "clermont limoges 2 kelp shoal", "lyon marseille 3 open marker-lane", "grenoble marseille 2 azure shoal",
      "grenoble lyon 2 open shoal marker-lane", "grenoble nice 2 open shoal marker-lane", "bordeaux limoges 4 open marker-lane",
      "bordeaux larochelle 2 pearl", "bordeaux poitiers 2 open marker-lane", "bordeaux toulouse 3 open marker-lane", "bayonne bordeaux 2 azure",
      "bayonne larochelle 3 open marker-lane", "bayonne nantes 5 open marker-lane", "montpellier toulouse 5 open marker-lane",
      "marseille montpellier 2 open marker-lane", "marseille montpellier 2 open marker-lane", "marseille nice 4 open marker-lane",
    ],
    trips: [
      "nantes poitiers", "lehavre paris", "rennes tours", "clermont toulouse", "marseille nice", "brest saintmalo", "metz mulhouse", "orleans rouen",
      "amiens bourges", "bayonne tours", "limoges lyon", "calais cherbourg", "grenoble strasbourg", "reims strasbourg", "bayonne lemans",
      "clermont reims", "limoges troyes", "bordeaux lorient", "lyon orleans", "dijon lille", "marseille orleans", "bordeaux bourges", "amiens limoges",
      "lille lyon", "calais dijon", "lehavre tours", "poitiers troyes", "larochelle paris", "dijon toulouse", "geneve reims", "bourges larochelle",
      "lemans montpellier", "montpellier rouen", "nantes strasbourg", "brest metz", "cherbourg grenoble", "nice rennes", "geneve saintmalo",
      "lorient mulhouse",
    ],
  }),
};
