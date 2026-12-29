/** Heart of Africa: terrain cards, kept face up, double the points of lanes that cross their terrain. */
import { CARGOES, type Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, LANE_POINTS, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { Choice, PaymentOption, PlayerId } from "../types.ts";

const TERRAINS = ["savanna", "forest", "mountain"] as const;
type Terrain = (typeof TERRAINS)[number];
const NAMES: Record<Terrain, string> = { savanna: "Savanna", forest: "Forest", mountain: "Mountain" };
/** As published: red, yellow and orange; green, blue and purple; then white, black and the lanes of any one cargo. */
const BY_CARGO: Record<string, Terrain> = { coral: "savanna", amber: "savanna", copper: "savanna", kelp: "forest", azure: "forest", plum: "forest" };
const terrainFor = (cargo: string | null): Terrain => (cargo && BY_CARGO[cargo]) || "mountain";
const cargoesOf = (terrain: Terrain) => CARGOES.filter((c) => terrainFor(c) === terrain).join(", ");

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
    "abeche bangui 4 plum", "bangassou juba 6 kelp", "addis nairobi 6 pearl", "abeche malakal 6 pearl",
    "mombasa dar 1 plum", "pointenoire luanda 1 azure", "ndjamena ngaoundere 2 pearl shoal", "dodoma mbeya 2 open",
    "dodoma mbeya 2 open", "ouesso mbandaka 2 azure shoal", "dar mtwara 2 open", "kampala juba 2 plum shoal",
    "luanda benguela 2 amber", "kalemie kigali 2 plum", "kalemie kigali 2 open", "ngaoundere yaounde 2 azure",
    "kigali kampala 2 coral", "douala yaounde 2 kelp", "douala yaounde 2 open", "nairobi dodoma 2 plum",
    "ouesso kinshasa 2 open shoal", "yaounde ouesso 2 kelp", "luanda huambo 3 pearl", "juba malakal 3 open shoal",
    "lubumbashi lusaka 3 amber", "kampala nairobi 3 open", "kampala nairobi 3 azure", "bangui mbandaka 3 coral",
    "bangui mbandaka 3 open", "mbeya lilongwe 3 plum", "libreville pointenoire 3 kelp", "yaounde libreville 3 open",
    "bangassou kisangani 3 open shoal", "lubumbashi kalemie 3 azure", "lubumbashi kalemie 3 kelp", "pointenoire kinshasa 3 open",
    "kalemie mbeya 3 coral", "bangui ouesso 3 open shoal", "huambo luena 3 open", "nairobi mombasa 3 open",
    "douala libreville 3 azure", "ngaoundere douala 3 amber", "benguela huambo 3 open", "kinshasa luanda 3 kelp shoal",
    "kisangani kigali 3 kelp", "kisangani kigali 3 azure", "bangui bangassou 4 azure", "bangui bangassou 4 open",
    "ngaoundere bangui 4 pearl", "mbandaka kananga 4 kelp shoal", "mombasa mogadishu 4 plum", "abeche bangassou 4 amber",
    "kananga luena 4 amber", "dodoma dar 4 coral", "lilongwe mtwara 4 open shoal", "mbandaka kisangani 4 open",
    "mbandaka kisangani 4 plum", "lusaka mbeya 4 plum", "lusaka lilongwe 4 open", "kinshasa mbandaka 4 open shoal",
    "nairobi mogadishu 4 coral", "kananga lubumbashi 5 open", "ndjamena abeche 5 coral", "ndjamena bangui 5 amber",
    "luena lubumbashi 5 pearl", "kinshasa kananga 5 azure", "kinshasa kananga 5 coral", "kananga kalemie 6 open",
    "kananga kalemie 6 open", "addis mogadishu 6 open", "malakal addis 6 amber",
  ],
  trips: [
    "juba yaounde", "luena dodoma", "lilongwe benguela", "ndjamena huambo", "mbandaka mtwara", "pointenoire malakal",
    "kampala douala", "luanda kigali", "kalemie addis", "kananga nairobi", "mbeya abeche", "mombasa kinshasa",
    "lusaka ngaoundere", "libreville kisangani", "lubumbashi bangui", "mbeya bangassou", "kalemie dar", "kigali mogadishu",
    "ouesso lubumbashi", "luanda ndjamena", "benguela ngaoundere", "lusaka juba", "ouesso huambo", "malakal bangassou",
    "kisangani luena", "pointenoire abeche", "nairobi mbandaka", "bangui libreville", "dar mogadishu", "lilongwe dodoma",
    "yaounde kinshasa", "kampala mombasa", "mtwara mogadishu", "bangui douala", "ouesso kananga", "kigali bangassou",
    "lilongwe mombasa", "libreville ngaoundere", "dodoma kampala", "kisangani kalemie", "luena benguela", "mbeya nairobi",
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
  /** Who has taken one terrain card and has a second card to draw. */
  second: PlayerId | null;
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
 * What doubling the lane takes: moonlight stands in for terrain cards the player is short of, either to pay or to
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
  blurb: "Gather terrain cards and spend them to double the points of lanes across savanna, forest and mountain.",
  rules: [
    `Every lane has a terrain, set by its cargo. Savanna: ${cargoesOf("savanna")}. Forest: ${cargoesOf("forest")}. Mountain: ${cargoesOf("mountain")}, and all lanes that take any one cargo.`,
    "Everyone starts with 1 terrain card, and two more lie face up. On your turn you may draw terrain cards instead of cargo: take one, face up or from the deck, then a second terrain card or one cargo card from the deck. That is your turn.",
    "Players keep their terrain cards face up, so all can see who holds what. There are 15 of each terrain, and spent ones are used again.",
    "When you light a lane, you may spend cards of its terrain to double the lane's points: 1 card for a lane of length 1 to 3, or 2 cards for a lane of length 4 or more. Choose this when you pay.",
    "You may do so only if you hold at least as many cards of that terrain as every rival. A tie is enough.",
    "Moonlight can stand in for terrain cards, one for one, both to pay and to match your rivals. Moonlight used this way is spent.",
    "Whenever you take commissions, you draw 4 and keep at least 1.",
    "At the end, whoever has completed the most commissions scores 10, and so does everyone tied with them. There is no bonus for the longest path, and unspent terrain cards score nothing.",
  ],
  players: { min: 2, max: 5 },
  chart,
  tuning: { playOffer: 4, pathPoints: 0 },
  twist: defineTwist<Data>({
    setup(t) {
      const data: Data = {
        deck: t.shuffle(TERRAINS.flatMap((terrain) => Array<Terrain>(CARDS_EACH).fill(terrain))), used: [], open: [], second: null,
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
        const spent = [price.cards > 0 && cardsOf(price.cards, terrain), price.moon > 0 && `${price.moon} more moonlight`].filter(Boolean).join(" and ");
        return [{
          ...o, with: DOUBLED,
          label: [o.label, `and ${spent} to double the points`].filter(Boolean).join(", "),
          // What is kept might double a better lane later, and moonlight has other uses.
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
      const spent = [price.cards > 0 && cardsOf(price.cards, terrain), price.moon > 0 && `${price.moon} moonlight`].filter(Boolean).join(" and ");
      t.note(p.id, `spent ${spent} to double a lane`);
      return true;
    },
    waiting: ({ data: { second } }) => (second === null ? [] : [second]),
    choices({ data, players }, p) {
      const held = data.held[p.id]!, more = data.second === p.id;
      const total = TERRAINS.reduce((sum, terrain) => sum + held[terrain], 0);
      // Two or three cards are enough to double something; beyond that they mostly go unspent.
      const worth = (terrain: Terrain) =>
        total < 2 && players.every((q) => data.held[q.id]![terrain] <= held[terrain] + 1) ? 4 : 1;
      const offered = { group: "Terrain cards", endsTurn: true, detail: more ? "Your second card" : "Your first card of two" };
      const list: Choice[] = [...new Set(data.open)].map((terrain) => ({ ...offered, id: terrain, label: `Take the ${terrain} card`, worth: worth(terrain) }));
      if (data.deck.length + data.used.length > 0) list.push({ ...offered, id: "deck", label: "Draw a terrain card from the deck", worth: 0.9 });
      if (more) list.push({ ...offered, id: "cargo", label: "Draw a cargo card from the deck", worth: 1.5 });
      return list;
    },
    choose(t, p, id) {
      const { data } = t;
      data.second = data.second === null ? p.id : null;
      if (id === "cargo") {
        const card = t.draw();
        if (card) t.gain(p, card);
        t.note(p.id, "drew a cargo card");
        return;
      }
      const at = data.open.indexOf(id as Terrain);
      const card = at < 0 ? turnUp(t, data) : data.open.splice(at, 1)[0];
      if (!card) return;
      data.held[p.id]![card]++;
      layOut(t, data);
      t.note(p.id, `took a ${card} card`);
    },
    final(t) {
      const done = new Map(t.players.map((p) => [p.id, p.commissions.map(t.commission).filter((c) =>
        [c, ...(c.options ?? [])].some(({ to }) => t.joined(p.id, c.from, to))).length]));
      const most = Math.max(...done.values());
      return t.players.map((p) => ({ player: p.id, label: "Most commissions", points: most > 0 && done.get(p.id) === most ? MOST_COMMISSIONS : 0 }));
    },
    view: ({ data, players }) => ({
      tallies: players.flatMap((p) => TERRAINS.map((terrain) => ({ player: p.id, label: NAMES[terrain], value: data.held[p.id]![terrain] }))),
    }),
  }),
};
