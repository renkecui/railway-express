/** Heart of Africa: terrain cards, kept face up, double the points of routes that cross their terrain. */
import { CARGOES, type Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, LANE_POINTS, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import { CARD_NAMES, type Choice, type PaymentOption, type PlayerId } from "../types.ts";

const TERRAINS = ["savanna", "forest", "mountain"] as const;
type Terrain = (typeof TERRAINS)[number];
const NAMES: Record<Terrain, string> = { savanna: "Savanna", forest: "Forest", mountain: "Mountain" };
/** As published: red, yellow and orange; green, blue and purple; then white, black and the grey routes. */
const BY_CARGO: Record<string, Terrain> = { coral: "savanna", amber: "savanna", copper: "savanna", kelp: "forest", azure: "forest", plum: "forest" };
const terrainFor = (cargo: string | null): Terrain => (cargo && BY_CARGO[cargo]) || "mountain";
const coloursOf = (terrain: Terrain) => CARGOES.filter((c) => terrainFor(c) === terrain).map((c) => CARD_NAMES[c]).join(", ");

const plain = chartFrom({
  places: {
    ndjamena: "N'Djamena @ 222,58",
    abeche: "Abéché @ 385,70",
    ngaoundere: "Ngaoundéré @ 195,150",
    douala: "Douala @ 72,185 port",
    yaounde: "Yaoundé @ 158,245",
    libreville: "Libreville @ 62,310",
    bangui: "Bangui @ 322,190",
    bangassou: "Bangassou @ 455,185",
    ouesso: "Ouesso @ 255,290",
    pointenoire: "Pointe-Noire @ 120,410",
    kinshasa: "Kinshasa @ 238,395 port",
    mbandaka: "Mbandaka @ 352,300",
    kisangani: "Kisangani @ 492,295",
    luanda: "Luanda @ 155,495",
    benguela: "Benguela @ 120,590",
    huambo: "Huambo @ 245,560",
    kananga: "Kananga @ 410,420",
    luena: "Luena @ 365,550",
    lubumbashi: "Lubumbashi @ 530,520",
    lusaka: "Lusaka @ 610,600",
    kalemie: "Kalemie @ 585,415",
    kigali: "Kigali @ 620,320",
    kampala: "Kampala @ 705,262",
    juba: "Juba @ 630,195",
    malakal: "Malakal @ 650,85",
    addis: "Addis Ababa @ 850,95 port",
    nairobi: "Nairobi @ 800,325",
    mombasa: "Mombasa @ 905,385",
    dodoma: "Dodoma @ 765,425",
    dar: "Dar es Salaam @ 895,475 port",
    mbeya: "Mbeya @ 685,480",
    lilongwe: "Lilongwe @ 750,575",
    mtwara: "Mtwara @ 890,575",
    mogadishu: "Mogadishu @ 935,255",
  },
  lanes: [
    "mombasa dar 1 open", "pointenoire luanda 1 amber", "luanda benguela 2 open", "dar mtwara 2 pearl",
    "dodoma mbeya 2 open", "dodoma mbeya 2 kelp", "nairobi dodoma 2 jet", "douala yaounde 2 azure",
    "douala yaounde 2 open", "kampala juba 2 jet", "kalemie kigali 2 open", "kalemie kigali 2 coral",
    "kigali kampala 2 pearl", "ouesso kinshasa 2 open", "ouesso mbandaka 2 copper", "ouesso mbandaka 2 open",
    "ndjamena ngaoundere 2 amber", "ngaoundere yaounde 2 plum", "yaounde ouesso 2 azure", "bangassou kisangani 3 plum",
    "bangassou kisangani 3 pearl", "bangui mbandaka 3 plum", "bangui mbandaka 3 azure", "bangui ouesso 3 kelp",
    "benguela huambo 3 amber", "douala libreville 3 plum", "ngaoundere douala 3 kelp", "luanda huambo 3 open",
    "huambo luena 3 copper", "huambo luena 3 coral", "juba malakal 3 pearl", "lubumbashi kalemie 3 amber",
    "lubumbashi kalemie 3 copper", "kalemie mbeya 3 jet", "kampala nairobi 3 open", "kampala nairobi 3 azure",
    "kisangani kigali 3 azure", "kisangani kigali 3 kelp", "kinshasa luanda 3 copper", "pointenoire kinshasa 3 plum",
    "libreville pointenoire 3 kelp", "yaounde libreville 3 open", "mbeya lilongwe 3 open", "lubumbashi lusaka 3 open",
    "lubumbashi lusaka 3 coral", "nairobi mombasa 3 jet", "abeche bangassou 4 copper", "abeche bangassou 4 coral",
    "abeche bangui 4 copper", "abeche bangui 4 amber", "bangui bangassou 4 open", "bangui bangassou 4 open",
    "ngaoundere bangui 4 open", "dodoma dar 4 open", "kananga luena 4 copper", "kananga luena 4 amber",
    "mbandaka kananga 4 open", "kinshasa mbandaka 4 kelp", "mbandaka kisangani 4 jet", "mbandaka kisangani 4 open",
    "lusaka lilongwe 4 plum", "lilongwe mtwara 4 jet", "lusaka mbeya 4 pearl", "mombasa mogadishu 4 pearl",
    "nairobi mogadishu 4 open", "ndjamena abeche 5 open", "ndjamena bangui 5 coral", "kinshasa kananga 5 azure",
    "kinshasa kananga 5 open", "kananga lubumbashi 5 plum", "luena lubumbashi 5 open", "abeche malakal 6 amber",
    "malakal addis 6 coral", "addis mogadishu 6 jet", "addis nairobi 6 pearl", "bangassou juba 6 azure",
    "kananga kalemie 6 open", "kananga kalemie 6 kelp",
  ],
  trips: [
    "juba yaounde", "luena dodoma", "lilongwe benguela", "ndjamena huambo", "mbandaka mtwara", "pointenoire malakal",
    "kampala douala", "luanda kigali", "kalemie addis", "kananga nairobi", "mbeya abeche", "mombasa kinshasa",
    "lusaka ngaoundere", "libreville kisangani", "lubumbashi bangui", "mbeya bangassou", "kalemie dar", "kigali mogadishu",
    "ouesso lubumbashi", "luanda ndjamena", "benguela ngaoundere", "lusaka juba", "ouesso huambo", "malakal bangassou",
    "kisangani luena", "pointenoire abeche", "nairobi mbandaka", "bangui libreville", "dar mogadishu", "lilongwe dodoma",
    "yaounde kinshasa", "kampala mombasa", "mtwara mogadishu", "bangui douala", "ouesso kananga", "kigali bangassou",
    "lilongwe mombasa", "libreville ngaoundere", "dodoma kampala", "kisangani kalemie", "luena benguela", "mbeya nairobi",
    "addis kigali", "douala ndjamena", "huambo kinshasa", "malakal mombasa", "lusaka dar", "pointenoire bangui",
  ],
});
/** The terrain is a tag, so that the chart can draw it and name it. */
const chart = { ...plain, lanes: plain.lanes.map((l): Lane => ({ ...l, tags: [terrainFor(l.cargo)] })) };

const CARDS_EACH = 15;
const FACE_UP = 2;
const MOST_COMMISSIONS = 10;
const DOUBLED = "terrain";

interface Data {
  deck: Terrain[]; used: Terrain[]; open: Terrain[];
  held: Record<PlayerId, Record<Terrain, number>>;
}

const terrainOf = (lane: Lane) => TERRAINS.find((t) => lane.tags?.includes(t));
const priceOf = (lane: Lane) => (lane.length >= 4 ? 2 : 1);
const cardsOf = (count: number, terrain: Terrain) => `${count} ${terrain} card${count === 1 ? "" : "s"}`;

/** The top terrain card, or nothing if all of them are in front of players. */
function turnUp(t: Table<unknown>, data: Data): Terrain | undefined {
  if (data.deck.length === 0) {
    data.deck = t.shuffle(data.used);
    data.used = [];
  }
  return data.deck.pop();
}
function layOut(t: Table<unknown>, data: Data): void {
  while (data.open.length < FACE_UP) {
    const card = turnUp(t, data);
    if (!card) return;
    data.open.push(card);
  }
}

/**
 * What doubling the route takes: locomotives stand in for terrain cards the player is short of, either to pay or to
 * match the rival who holds most. Null if the player cannot.
 */
function priceFor({ data, players }: Table<Data>, p: PlayerState, lane: Lane, payment: PaymentOption): { cards: number; moon: number } | null {
  const terrain = terrainOf(lane);
  if (!terrain) return null;
  const held = data.held[p.id]![terrain], price = priceOf(lane);
  const most = Math.max(...players.map((q) => data.held[q.id]![terrain]));
  const moon = Math.max(0, price - held, most - held);
  const left = p.hand.moon - payment.moonCount - (payment.cargo === "moon" ? payment.cargoCount : 0);
  return moon <= left ? { moon, cards: Math.max(0, price - moon) } : null;
}

export const heartOfAfrica: Expansion = {
  id: "heart-of-africa", name: "Heart of Africa", inspiredBy: "Map Collection 3: The Heart of Africa",
  blurb: "Gather terrain cards and spend them to double the points of routes across savanna, forest and mountain.",
  rules: [
    `Every route has a terrain, set by its colour. Savanna: ${coloursOf("savanna")}. Forest: ${coloursOf("forest")}. Mountain: ${coloursOf("mountain")}, and all grey routes.`,
    "Everyone starts with 1 terrain card, and two more lie face up. Each of your two draws may be a terrain card, face up or from the deck, instead of a train card. A face-up locomotive still takes your whole turn.",
    "Players keep their terrain cards face up, so all can see who holds what. There are 15 of each terrain, and spent ones are used again.",
    "When you claim a route, you may spend cards of its terrain to double the route's points: 1 card for a route of length 1 to 3, or 2 cards for a route of length 4 or more. Choose this when you pay.",
    "You may do so only if you hold at least as many cards of that terrain as every rival. A tie is enough.",
    "Locomotives can stand in for terrain cards, one for one, both to pay and to match your rivals. Locomotives used this way are spent.",
    "Whenever you take tickets, you draw 4 and keep at least 1.",
    "At the end, whoever has completed the most tickets scores 10, and so does everyone tied with them. There is no bonus for the longest path, and unspent terrain cards score nothing.",
  ],
  players: { min: 2, max: 5 },
  chart,
  tuning: { playOffer: 4, pathPoints: 0 },
  twist: defineTwist<Data>({
    setup(t) {
      const data: Data = {
        deck: t.shuffle(TERRAINS.flatMap((terrain) => Array<Terrain>(CARDS_EACH).fill(terrain))), used: [], open: [],
        held: Object.fromEntries(t.players.map((p) => [p.id, { savanna: 0, forest: 0, mountain: 0 }])),
      };
      for (const p of t.players) data.held[p.id]![turnUp(t, data)!]++;
      layOut(t, data);
      return data;
    },
    payments(t, p, lane, options) {
      const terrain = terrainOf(lane);
      if (!terrain) return options;
      const doubled = options.filter((o) => o.with === undefined).flatMap((o) => {
        const price = priceFor(t, p, lane, o);
        if (!price) return [];
        const spent = [price.cards > 0 && cardsOf(price.cards, terrain), price.moon > 0 && `${price.moon} more locomotive${price.moon === 1 ? "" : "s"}`].filter(Boolean).join(" and ");
        return [{
          ...o, with: DOUBLED,
          label: [o.label, `and ${spent} to double the points`].filter(Boolean).join(", "),
          // What is kept might double a better lane later, and locomotives have other uses.
          worth: (o.worth ?? 0) + LANE_POINTS[lane.length]! - price.cards - 1.5 * price.moon,
        }];
      });
      return [...options, ...doubled];
    },
    points: (_t, _p, lane, payment, points) => (payment.with === DOUBLED ? points + LANE_POINTS[lane.length]! : points),
    attempt(t, p, lane, payment) {
      if (payment.with !== DOUBLED) return true;
      const terrain = terrainOf(lane)!;
      const price = priceFor(t, p, lane, payment);
      if (!price) return false;
      if (price.moon > 0) t.spend(p, "moon", price.moon);
      t.data.held[p.id]![terrain] -= price.cards;
      for (let i = 0; i < price.cards; i++) t.data.used.push(terrain);
      layOut(t, t.data);
      const spent = [price.cards > 0 && cardsOf(price.cards, terrain), price.moon > 0 && `${price.moon} locomotive${price.moon === 1 ? "" : "s"}`].filter(Boolean).join(" and ");
      t.note(p.id, `spent ${spent} to double a route`);
      return true;
    },
    choices({ data, players, phase, current }, p) {
      if (phase !== "playing" || current.id !== p.id) return [];
      const held = data.held[p.id]!;
      const total = TERRAINS.reduce((sum, terrain) => sum + held[terrain], 0);
      // Two or three cards are enough to double something; beyond that they mostly go unspent.
      const worth = (terrain: Terrain) =>
        total < 2 && players.every((q) => data.held[q.id]![terrain] <= held[terrain] + 1) ? 4 : 1;
      const offered = { group: "Terrain cards", endsTurn: true, draws: true as const, detail: "One of your two draws" };
      const list: Choice[] = [...new Set(data.open)].map((terrain) => ({ ...offered, id: terrain, label: `Take the ${terrain} card`, worth: worth(terrain) }));
      if (data.deck.length + data.used.length > 0) list.push({ ...offered, id: "deck", label: "Draw a terrain card from the deck", worth: 0.9 });
      return list;
    },
    choose(t, p, id) {
      const { data } = t;
      const at = data.open.indexOf(id as Terrain);
      const card = at < 0 ? turnUp(t, data) : data.open.splice(at, 1)[0];
      if (!card) return;
      data.held[p.id]![card]++;
      layOut(t, data);
      t.note(p.id, `drew a ${card} card`);
    },
    final(t) {
      const done = new Map(t.players.map((p) => [p.id, p.commissions.map(t.commission).filter((c) =>
        [c, ...(c.options ?? [])].some(({ to }) => t.joined(p.id, c.from, to))).length]));
      const most = Math.max(...done.values());
      return t.players.map((p) => ({ player: p.id, label: "Most tickets", points: most > 0 && done.get(p.id) === most ? MOST_COMMISSIONS : 0 }));
    },
    view: ({ data, players }) => ({
      tallies: players.flatMap((p) => TERRAINS.map((terrain) => ({ player: p.id, label: NAMES[terrain], value: data.held[p.id]![terrain] }))),
    }),
  }),
};
