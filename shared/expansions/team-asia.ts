/** Caravan Alliance: two sides of two partners, who build one network between them. */
import { CARGOES, type Cargo, type Chart, type Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { Card, Choice } from "../types.ts";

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
    "kabul lahore 3 open", "hormuz herat 3 open shoal", "samarkand almaty 2 plum", "tbilisi astrakhan 2 open",
    "samarkand mazar 3 pearl", "samarkand mazar 3 azure", "kabul kashgar 3 azure", "isfahan hormuz 3 azure",
    "isfahan hormuz 3 amber", "shiraz muscat 3 pearl", "basra shiraz 2 open", "isfahan shiraz 3 kelp",
    "hormuz muscat 3 coral shoal", "baghdad tehran 3 open", "tbilisi tabriz 3 azure", "baghdad basra 3 plum shoal",
    "istanbul ankara 3 open shoal", "damascus basra 3 coral shoal", "karachi lahore 2 coral", "kuqa turpan 2 open",
    "tehran mashhad 2 kelp", "tehran mashhad 2 amber", "almaty kuqa 3 kelp", "kashgar kuqa 3 coral",
    "basra medina 3 azure", "samarkand tashkent 3 kelp", "baku astrakhan 2 pearl shoal", "khiva bukhara 2 pearl shoal",
    "kabul hotan 2 open", "isfahan tehran 3 coral", "isfahan tehran 3 plum", "baku khiva 3 kelp shoal",
    "herat mazar 3 open", "herat mazar 3 plum", "ankara tabriz 3 amber", "mashhad bukhara 3 open",
    "mashhad bukhara 3 open", "tabriz tehran 2 open", "astrakhan khiva 3 coral shoal", "damascus baghdad 3 amber",
    "turpan dunhuang 3 plum shoal", "baku bukhara 3 plum shoal", "kuqa dunhuang 3 azure", "baghdad isfahan 3 pearl",
    "mashhad mazar 2 open", "mashhad mazar 2 coral", "muscat karachi 3 amber shoal", "khiva tashkent 3 open",
    "kashgar hotan 3 open", "ankara damascus 3 open", "hormuz mashhad 3 plum", "hormuz mashhad 3 open",
    "tbilisi baku 3 coral shoal", "bukhara samarkand 3 amber", "bukhara samarkand 3 open", "ankara baghdad 4 azure",
    "mazar kabul 4 plum", "mazar kabul 4 kelp", "kashgar almaty 3 amber", "herat lahore 3 amber",
    "almaty turpan 3 open", "hormuz karachi 3 open", "tashkent almaty 3 open", "medina shiraz 4 open",
    "damascus medina 4 kelp", "hotan dunhuang 4 open", "herat karachi 4 pearl", "istanbul tbilisi 4 open",
    "istanbul tabriz 4 pearl", "lahore hotan 4 open",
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
  /** Commissions each player has shown to their partner. */
  shown: Record<string, string[]>;
  /** The player whose turn it is has already helped their partner. */
  helped: boolean;
}
type Camp = Table<Alliance>;

/** Partners sit opposite each other. */
const partnerOf = (t: Table<unknown>, id: string): PlayerState | undefined =>
  t.players.length === 4 ? t.players[(t.players.findIndex((p) => p.id === id) + 2) % 4] : undefined;

const bundle = (p: PlayerState, card: Card) => (card === "moon" ? Math.min(1, p.hand.moon) : Math.min(2, p.hand[card]));
const cardName = (card: Card) => (card === "moon" ? "moonlight" : card);

/** Shown to this player's partner, still held and not yet joined. */
const shownBy = (t: Camp, p: PlayerState) =>
  (t.data.shown[p.id] ?? []).filter((id) => p.commissions.includes(id)).map((id) => t.commission(id)).filter((c) => !t.joined(p.id, c.from, c.to));

/** Dark lanes on the shortest way between two places for this side. */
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

function cargoFor(t: Camp, side: string[], commissions: readonly { from: string; to: string }[]): Record<Cargo, number> {
  const need = Object.fromEntries(CARGOES.map((c) => [c, 0])) as Record<Cargo, number>;
  const lanes = new Set(commissions.flatMap((c) => wayFor(t, side, c.from, c.to)));
  for (const lane of lanes) if (lane.cargo) need[lane.cargo] += lane.length;
  return need;
}

const twist = defineTwist<Alliance>({
  setup: (t) => ({ shown: Object.fromEntries(t.players.map((p) => [p.id, []])), helped: false }),
  teams: (t) => (t.players.length === 4 ? [0, 1].map((i) => [t.players[i]!.id, t.players[i + 2]!.id]) : []),
  shared(t, player) {
    const partner = partnerOf(t, player);
    return partner ? Object.keys(t.lit).filter((lane) => t.lit[lane] === partner.id) : [];
  },
  /** Reckons a lane higher if it helps with what the partner has shown. Only this player is told. */
  payments(t, p, lane, options) {
    const partner = partnerOf(t, p.id);
    if (!partner || options.length === 0) return options;
    const helps = shownBy(t, partner).some((c) => wayFor(t, [p.id, partner.id], c.from, c.to).includes(lane));
    return helps ? options.map((o) => ({ ...o, worth: (o.worth ?? 0) + 2 })) : options;
  },
  choices(t, p) {
    const partner = partnerOf(t, p.id);
    if (!partner || t.phase !== "playing" || t.data.helped) return [];
    const side = [p.id, partner.id];
    const mine = cargoFor(t, side, p.commissions.map((id) => t.commission(id)));
    const theirs = cargoFor(t, side, shownBy(t, partner));
    const show = p.commissions
      .filter((id) => !(t.data.shown[p.id] ?? []).includes(id))
      .map((id) => t.commission(id))
      .filter((c) => !t.joined(p.id, c.from, c.to))
      .map((c): Choice => ({
        id: `show:${c.id}`, group: `Show ${partner.name} a commission`,
        label: `${t.island(c.from).name} to ${t.island(c.to).name}`, detail: `Worth ${c.value}. Only your partner sees it.`,
        endsTurn: false, worth: 0.5 + c.value / 40,
      }));
    const send = ([...CARGOES, "moon"] as Card[]).filter((card) => bundle(p, card) > 0).map((card): Choice => {
      const spare = card !== "moon" && p.hand[card] - 2 >= mine[card] && p.hand[card] >= 3;
      return {
        id: `send:${card}`, group: `Send ${partner.name} cards`,
        label: `${bundle(p, card)} ${cardName(card)}`,
        endsTurn: false, worth: spare && theirs[card as Cargo] >= 2 ? 0.4 : -1,
      };
    });
    return [...show, ...send];
  },
  choose(t, p, id) {
    const partner = partnerOf(t, p.id)!;
    const cut = id.indexOf(":");
    const what = id.slice(cut + 1);
    if (id.slice(0, cut) === "show") {
      (t.data.shown[p.id] ??= []).push(what);
      t.note(p.id, `showed ${partner.name} a commission`);
    } else {
      const count = bundle(p, what as Card);
      p.hand[what as Card] -= count;
      partner.hand[what as Card] += count;
      t.note(p.id, `sent ${partner.name} ${count} card${count === 1 ? "" : "s"}`);
    }
    t.data.helped = true;
  },
  turnEnd(t) { t.data.helped = false; },
  view(t, you) {
    const partner = partnerOf(t, you);
    if (!partner) return {};
    const seen = shownBy(t, partner);
    return {
      status: `You and ${partner.name} are partners: your lanes count for each other.`,
      tallies: seen.length === 0 ? [] : [{ player: partner.id, label: "Needs", value: seen.map((c) => `${t.island(c.from).name} to ${t.island(c.to).name} (${c.value})`).join(", ") }],
      marks: seen.flatMap((c) => [c.from, c.to].map((at) => ({
        at, text: String(c.value), title: `${partner.name} needs ${t.island(c.from).name} to ${t.island(c.to).name}`, owner: partner.id,
      }))),
    };
  },
});

export const teamAsia: Expansion = {
  id: "team-asia", name: "Caravan Alliance", inspiredBy: "Map Collection 1: Team Asia",
  blurb: "Two pairs of partners link the caravan cities, sharing lanes and cards.",
  rules: [
    "This chart is for exactly four players in two sides. Your partner sits opposite you: the first and third seats play together, and so do the second and fourth.",
    "Your partner's lanes count as yours for joining places. A commission scores as soon as the lanes of the two of you together join it.",
    "Once per turn, before your action, you may help your partner. Either send them 2 cards of one cargo (1 if you have only 1, and never more than 1 moonlight), or show them one of your unfinished commissions. The other side sees that you helped, but not which cards or which commission.",
    "Each of you has your own lanterns, cards and commissions. You may light the twin of a lane your partner owns.",
    "At the end the points of both partners are added up, and the side with more wins together. The longest path is measured on each player's own lanes and scores 10 as usual.",
  ],
  // Unverified: whether the published longest-path bonus is measured per player or per side.
  players: { min: 4, max: 4 }, chart, twist,
};
