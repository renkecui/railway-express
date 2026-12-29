/** Caravan Alliance: two sides of two partners, who build one network and share a rack of cards. */
import { CARGOES, type Cargo, type Chart, type Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import { CARD_NAMES, type Card, type Choice } from "../types.ts";

const chart: Chart = chartFrom({
  places: {
    istanbul: "Istanbul @ 48,177 port",
    ankara: "Ankara @ 111,284",
    tbilisi: "Tbilisi @ 228,117",
    baku: "Baku @ 362,173",
    astrakhan: "Astrakhan @ 333,52",
    tabriz: "Tabriz @ 228,241",
    damascus: "Damascus @ 127,425",
    baghdad: "Baghdad @ 239,364",
    basra: "Basra @ 234,488",
    medina: "Medina @ 176,598",
    isfahan: "Isfahan @ 361,418",
    tehran: "Tehran @ 342,295",
    shiraz: "Shiraz @ 346,541",
    hormuz: "Bandar Abbas @ 471,475 port",
    muscat: "Muscat @ 456,598",
    mashhad: "Mashhad @ 461,331",
    khiva: "Khiva @ 454,89",
    bukhara: "Bukhara @ 487,209",
    samarkand: "Samarkand @ 631,168 port",
    tashkent: "Tashkent @ 586,52",
    herat: "Herat @ 566,412",
    mazar: "Mazar-i-Sharif @ 586,283",
    kabul: "Kabul @ 710,392",
    karachi: "Karachi @ 592,592",
    lahore: "Lahore @ 687,512",
    kashgar: "Kashgar @ 710,266 port",
    almaty: "Almaty @ 743,116",
    hotan: "Hotan @ 817,356",
    kuqa: "Kuqa @ 822,212",
    turpan: "Turpan @ 902,117",
    dunhuang: "Dunhuang @ 952,235 port",
  },
  lanes: [
    "kabul lahore 3 coral", "hormuz herat 3 jet", "hormuz herat 3 coral", "samarkand almaty 2 open",
    "tbilisi astrakhan 2 open", "samarkand mazar 3 copper", "samarkand mazar 3 pearl", "kabul kashgar 3 open",
    "isfahan hormuz 3 copper", "isfahan hormuz 3 open", "shiraz muscat 3 coral", "basra shiraz 2 azure",
    "isfahan shiraz 3 pearl", "hormuz muscat 3 amber", "baghdad tehran 3 kelp", "tbilisi tabriz 3 open",
    "baghdad basra 3 jet", "istanbul ankara 3 amber", "damascus basra 3 coral", "karachi lahore 2 copper",
    "kuqa turpan 2 copper", "tehran mashhad 2 amber", "tehran mashhad 2 copper", "almaty kuqa 3 open",
    "kashgar kuqa 3 open", "basra medina 3 open", "samarkand tashkent 3 plum", "baku astrakhan 2 azure",
    "khiva bukhara 2 pearl", "khiva bukhara 2 coral", "kabul hotan 2 plum", "isfahan tehran 3 plum",
    "isfahan tehran 3 open", "baku khiva 3 amber", "herat mazar 3 open", "herat mazar 3 plum",
    "ankara tabriz 3 kelp", "mashhad bukhara 3 open", "mashhad bukhara 3 kelp", "tabriz tehran 2 pearl",
    "astrakhan khiva 3 open", "damascus baghdad 3 pearl", "turpan dunhuang 3 open", "baku bukhara 3 plum",
    "baku bukhara 3 open", "kuqa dunhuang 3 amber", "baghdad isfahan 3 coral", "mashhad mazar 2 open",
    "mashhad mazar 2 jet", "muscat karachi 3 kelp", "khiva tashkent 3 azure", "kashgar hotan 3 open",
    "ankara damascus 3 azure", "hormuz mashhad 3 plum", "hormuz mashhad 3 azure", "tbilisi baku 3 open",
    "bukhara samarkand 3 azure", "bukhara samarkand 3 jet", "ankara baghdad 4 plum", "mazar kabul 4 amber",
    "mazar kabul 4 kelp", "kashgar almaty 3 pearl", "herat lahore 3 open", "herat lahore 3 open",
    "almaty turpan 3 azure", "hormuz karachi 3 open", "tashkent almaty 3 open", "medina shiraz 4 copper",
    "damascus medina 4 open", "hotan dunhuang 4 jet", "herat karachi 4 open", "istanbul tbilisi 4 open",
    "istanbul tabriz 4 jet", "lahore hotan 4 pearl",
  ],
  trips: [
    "damascus medina", "bukhara tashkent", "samarkand turpan", "tbilisi khiva", "mashhad karachi", "isfahan muscat",
    "hotan kuqa", "basra tehran", "kabul almaty", "lahore kashgar", "baghdad mazar", "istanbul baku",
    "tabriz hormuz", "ankara shiraz", "lahore dunhuang", "tbilisi isfahan", "istanbul mashhad", "baghdad karachi",
    "tehran almaty", "tabriz herat", "tashkent kabul", "astrakhan mazar", "herat dunhuang", "astrakhan damascus",
    "hormuz kashgar", "muscat samarkand", "baku kuqa", "shiraz hotan", "basra khiva", "ankara kabul",
    "damascus lahore", "medina bukhara", "tbilisi kashgar", "muscat tashkent", "istanbul karachi", "baku medina",
    "shiraz dunhuang", "ankara turpan",
  ],
});

interface Alliance {
  /**
   * Cards on each side's shared rack, by the seat of its first partner. They are counted in both partners' hands, so that either
   * can pay with them; settle takes a spent one out of the other hand. Cards of one's own are always spent first.
   */
  racks: Record<Card, number>[];
  /** Hands when the turn began, to tell which cards were drawn. */
  before: PlayerState["hand"][];
  /** Drawn cards, of which the player must now put one on the rack. */
  placing: { player: string; cards: Card[] } | null;
  /** Tickets each player has shown to their partner. */
  shown: Record<string, string[]>;
  /** Tickets each player held when they last showed one. More than that means they owe their partner a look. */
  held: Record<string, number>;
}
type Camp = Table<Alliance>;

const CARDS: readonly Card[] = [...CARGOES, "moon"];
const noCards = () => Object.fromEntries(CARDS.map((c) => [c, 0])) as Record<Card, number>;
const snapshot = (t: Table<unknown>) => t.players.map((p) => ({ ...p.hand }));

/** Partners sit opposite each other. */
const partnerOf = (t: Table<unknown>, id: string): PlayerState | undefined =>
  t.players.length === 4 ? t.players[(t.players.findIndex((p) => p.id === id) + 2) % 4] : undefined;
const rackOf = (t: Camp, id: string) => t.data.racks[t.players.findIndex((p) => p.id === id) % 2]!;

/** Someone who holds fewer cards than the rack has paid with some of it: they leave the rack and the partner's hand. */
function settle(t: Camp): void {
  for (const p of t.players) {
    const partner = partnerOf(t, p.id);
    if (!partner) return;
    const rack = rackOf(t, p.id);
    for (const card of CARDS) {
      const used = Math.max(0, rack[card] - p.hand[card]);
      rack[card] -= used;
      partner.hand[card] -= Math.min(used, partner.hand[card]);
    }
  }
}

/** Tickets this player could show, if they owe their partner a look. */
function owed(t: Camp, p: PlayerState): string[] {
  if (p.offer || !partnerOf(t, p.id) || p.commissions.length <= (t.data.held[p.id] ?? 0)) return [];
  return p.commissions.filter((id) => !t.data.shown[p.id]!.includes(id));
}

/** Shown to this player's partner, still held and not yet connected. */
const shownBy = (t: Camp, p: PlayerState) =>
  t.data.shown[p.id]!.filter((id) => p.commissions.includes(id)).map((id) => t.commission(id)).filter((c) => !t.joined(p.id, c.from, c.to));

/** Unclaimed routes on the shortest way between two cities for this side. */
function wayFor(t: Camp, side: string[], from: string, to: string): Lane[] {
  const far = new Map([[from, 0]]);
  const via = new Map<string, Lane>();
  const queue = [from];
  while (queue.length > 0) {
    queue.sort((a, b) => far.get(a)! - far.get(b)!);
    const here = queue.shift()!;
    if (here === to) break;
    for (const lane of t.lanesAt(here)) {
      const owner = t.lit[lane.id];
      if (owner !== undefined && !side.includes(owner)) continue;
      const next = lane.from === here ? lane.to : lane.from;
      const cost = far.get(here)! + (owner === undefined ? lane.length : 0);
      if (cost < (far.get(next) ?? Infinity)) { far.set(next, cost); via.set(next, lane); queue.push(next); }
    }
  }
  const way: Lane[] = [];
  for (let at = to; at !== from;) {
    const lane = via.get(at);
    if (!lane) return [];
    if (t.lit[lane.id] === undefined) way.push(lane);
    at = lane.from === at ? lane.to : lane.from;
  }
  return way;
}

function cardsFor(t: Camp, side: string[], tickets: readonly { from: string; to: string }[]): Record<Card, number> {
  const need = noCards();
  for (const lane of new Set(tickets.flatMap((c) => wayFor(t, side, c.from, c.to)))) if (lane.cargo) need[lane.cargo] += lane.length;
  return need;
}

const ticketName = (t: Camp, c: { from: string; to: string }) => `${t.island(c.from).name} to ${t.island(c.to).name}`;

const twist = defineTwist<Alliance>({
  setup: (t) => ({
    racks: [noCards(), noCards()], before: snapshot(t), placing: null,
    shown: Object.fromEntries(t.players.map((p) => [p.id, []])), held: Object.fromEntries(t.players.map((p) => [p.id, 0])),
  }),
  teams: (t) => (t.players.length === 4 ? [0, 1].map((i) => [t.players[i]!.id, t.players[i + 2]!.id]) : []),
  shared(t, player) {
    const partner = partnerOf(t, player);
    return partner ? Object.keys(t.lit).filter((lane) => t.lit[lane] === partner.id) : [];
  },
  /** Reckons a route higher if it helps with what the partner has shown. Only this player is told. */
  payments(t, p, lane, options) {
    const partner = partnerOf(t, p.id);
    if (!partner || options.length === 0) return options;
    const helps = shownBy(t, partner).some((c) => wayFor(t, [p.id, partner.id], c.from, c.to).includes(lane));
    return helps ? options.map((o) => ({ ...o, worth: (o.worth ?? 0) + 2 })) : options;
  },
  lit: settle,
  drew(t, p) {
    if (!partnerOf(t, p.id)) return;
    const before = t.data.before[t.players.indexOf(p)]!;
    const cards = CARDS.flatMap((c) => Array<Card>(Math.max(0, p.hand[c] - before[c])).fill(c));
    if (cards.length > 0) t.data.placing = { player: p.id, cards };
  },
  waiting: (t) => [
    ...(t.data.placing ? [t.data.placing.player] : []),
    ...t.players.filter((p) => owed(t, p).length > 0).map((p) => p.id),
  ],
  choices(t, p) {
    const partner = partnerOf(t, p.id);
    if (!partner) return [];
    const { placing } = t.data;
    if (placing?.player === p.id) {
      const side = [p.id, partner.id];
      const mine = cardsFor(t, side, p.commissions.map((id) => t.commission(id)));
      const theirs = cardsFor(t, side, shownBy(t, partner));
      const put = [...new Set(placing.cards)].map((card): Choice => ({
        id: `put:${card}`, group: "Put one card on the shared rack", label: `Share the ${CARD_NAMES[card]} card`,
        endsTurn: false, worth: 1 + (Math.min(theirs[card], 4) - Math.min(mine[card], 4)) / 10,
      }));
      return placing.cards.length > 1 ? put
        : [...put, { id: "keep", group: "Put one card on the shared rack", label: "Keep it for yourself", endsTurn: false, worth: 1 }];
    }
    return owed(t, p).map((id) => t.commission(id)).map((c): Choice => ({
      id: `show:${c.id}`, group: `Show ${partner.name} a ticket`, label: ticketName(t, c),
      detail: `Worth ${c.value}. Only your partner sees it.`, endsTurn: false, worth: c.value / 10,
    }));
  },
  choose(t, p, id) {
    const partner = partnerOf(t, p.id)!;
    const cut = id.indexOf(":");
    const what = id.slice(cut + 1);
    if (id.startsWith("show:")) {
      t.data.shown[p.id]!.push(what);
      t.data.held[p.id] = p.commissions.length;
      t.note(p.id, `showed ${partner.name} a ticket`);
      return;
    }
    t.data.placing = null;
    if (id === "keep") return;
    rackOf(t, p.id)[what as Card]++;
    partner.hand[what as Card]++;
    t.note(p.id, "put a card on the shared rack");
  },
  turnEnd(t) {
    settle(t);
    t.data.before = snapshot(t);
    for (const p of t.players) t.data.held[p.id] = Math.min(t.data.held[p.id]!, p.commissions.length);
  },
  view(t, you) {
    const partner = partnerOf(t, you);
    if (!partner) return {};
    const rack = rackOf(t, you);
    const cards = CARDS.filter((c) => rack[c] > 0).map((c) => `${rack[c]} ${CARD_NAMES[c]}${c === "moon" && rack[c] > 1 ? "s" : ""}`).join(", ");
    const seen = shownBy(t, partner);
    return {
      status: `${partner.name} is your partner. Your hand includes the shared rack: ${cards || "empty so far"}.`,
      tallies: seen.length === 0 ? [] : [{ player: partner.id, label: "Needs", value: seen.map((c) => `${ticketName(t, c)} (${c.value})`).join(", ") }],
      marks: seen.flatMap((c) => [c.from, c.to].map((at) => ({ at, text: String(c.value), title: `${partner.name} needs ${ticketName(t, c)}`, owner: partner.id }))),
    };
  },
});

export const teamAsia: Expansion = {
  id: "team-asia", name: "Caravan Alliance", inspiredBy: "Map Collection 1: Team Asia",
  blurb: "Two pairs of partners link the caravan cities, sharing routes and a rack of cards.",
  rules: [
    "This map is for exactly four players in two sides. Your partner sits opposite you: the first and third seats play together, and so do the second and fourth. Each of you has 27 trains.",
    "Your partner's routes count as yours for connecting cities. A ticket scores as soon as the routes of the two of you together connect it.",
    "Each side has a shared rack of cards. After you draw two cards, put one of them on the rack and keep the other. If you drew only one, choose where it goes. The cards you start with are your own.",
    "Both partners may pay with cards from the rack, on their own turn. They are counted in your hand. Your own cards are spent first. The other side sees that a card was shared, but not which.",
    "Whenever you keep tickets, at the start and later, show your partner one ticket they have not seen. They see it from then on. Your other tickets stay secret, even from your partner.",
    "You may claim the second route of a double when your partner owns the first.",
    "At the end the points of both partners are added up, and the side with more wins together. The longest path is measured on each player's own routes and scores 10 as usual.",
  ],
  // Unverified, from memory: 27 trains each. Unverified: whether the published longest path is measured per player or per side.
  players: { min: 4, max: 4 }, tuning: { lanterns: 27 }, chart, twist,
};
