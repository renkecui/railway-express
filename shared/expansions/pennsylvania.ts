import type { Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerId } from "../types.ts";
import { ferryPayments, mostJoined } from "./france-ways.ts";

interface Company { tag: string; name: string; shares: number; /** Points for the largest holder, the second and so on. */ pays: number[] }
/** Share counts are those of the published rulebook. Company names are our own. */
export const COMPANIES: readonly Company[] = [
  { tag: "keystone", name: "Keystone Trunk", shares: 15, pays: [30, 21, 14, 9, 6] },
  { tag: "potomac", name: "Potomac Western", shares: 10, pays: [20, 14, 9, 6, 4] }, // Unverified: the last two places
  { tag: "lakes", name: "Lakes and Hudson", shares: 8, pays: [16, 11, 7, 4] }, // Unverified: all but the first
  { tag: "anthracite", name: "Anthracite Lines", shares: 7, pays: [14, 9, 6] }, // Unverified
  { tag: "susquehanna", name: "Susquehanna Valley", shares: 6, pays: [12, 8, 5] }, // Unverified
  { tag: "northern", name: "Northern Tier", shares: 5, pays: [10, 7, 4] }, // Unverified
  { tag: "mountain", name: "Mountain Coal", shares: 4, pays: [8, 5] }, // Unverified
  { tag: "shore", name: "Shore Line", shares: 3, pays: [6, 4] }, // Unverified
  { tag: "oil", name: "Oil Creek", shares: 2, pays: [4, 2] }, // Unverified
];
const company = (tag: string) => COMPANIES.find((c) => c.tag === tag)!;
const word = (tag: string) => tag[0]!.toUpperCase() + tag.slice(1);

/** Stands in as a third investor when two play. */
export const ESTATE = "";
interface Share { by: PlayerId; /** Estate shares only: those with the lowest lots are revealed at the end. */ lot?: number }
interface Data {
  /** company tag -> its shares in the order they were taken */
  taken: Record<string, Share[]>;
  owing: { player: PlayerId; from: string[]; estate: boolean } | null;
}
type T = Table<Data>;

const left = (t: T, tag: string) => company(tag).shares - t.data.taken[tag]!.length;
const onOffer = (t: T, lane: Lane) => COMPANIES.filter((c) => lane.tags?.includes(c.tag) && left(t, c.tag) > 0).map((c) => c.tag);

/** What each holder of a company earns: most shares first, and between equals whoever invested first. */
function dividends({ pays }: Company, shares: readonly Share[]): Map<PlayerId, number> {
  const holders = [...new Set(shares.map((s) => s.by))]; // in order of first investment
  const count = (who: PlayerId) => shares.filter((s) => s.by === who).length;
  return new Map(holders.sort((a, b) => count(b) - count(a)).map((who, i) => [who, pays[i] ?? 0]));
}

/** All shares that count at the end: the estate reveals half of its own, rounded up, drawn by lot. */
function revealed(t: T): Record<string, Share[]> {
  const lots = Object.values(t.data.taken).flat().flatMap((s) => (s.lot === undefined ? [] : [s.lot])).sort((a, b) => a - b);
  const limit = lots[Math.ceil(lots.length / 2) - 1] ?? -1;
  return Object.fromEntries(Object.entries(t.data.taken).map(([tag, shares]) => [tag, shares.filter((s) => s.lot === undefined || s.lot <= limit)]));
}

/** How a further share would change the player's earnings from that company as things stand. */
function change(t: T, tag: string, taker: PlayerId, player: PlayerId): number {
  const now = t.data.taken[tag]!;
  const earned = (shares: readonly Share[]) => dividends(company(tag), shares).get(player) ?? 0;
  return earned([...now, { by: taker }]) - earned(now);
}
/** Early leads rarely last, so a bot counts half; a share always strengthens a holding a little. */
const worthOf = (t: T, tag: string, player: PlayerId) => 0.5 + 0.5 * change(t, tag, player, player) + 0.02 * left(t, tag);

function take(t: T, player: PlayerId, tag: string, estate: boolean): void {
  t.data.taken[tag]!.push(estate ? { by: ESTATE, lot: t.random() } : { by: player });
  t.note(player, estate ? `put a ${company(tag).name} share in the estate` : `took a share of ${company(tag).name}`);
}

/** Takes the only share there is, or asks which. */
function ask(t: T, player: PlayerId, from: string[], estate: boolean): void {
  t.data.owing = null;
  if (from.length > 1) t.data.owing = { player, from, estate };
  else if (from.length === 1) settle(t, player, from, from[0]!, estate);
}
function settle(t: T, player: PlayerId, from: string[], tag: string, estate: boolean): void {
  take(t, player, tag, estate);
  if (estate || t.players.length > 2) t.data.owing = null;
  else ask(t, player, from.filter((f) => left(t, f) > 0), true);
}

const twist = defineTwist<Data>({
  setup: () => ({ taken: Object.fromEntries(COMPANIES.map((c) => [c.tag, []])), owing: null }),
  payments: (t, p, lane, options) => {
    const worth = Math.max(0, ...onOffer(t, lane).map((tag) => worthOf(t, tag, p.id)));
    return (lane.tags?.includes("ferry") ? ferryPayments(options) : options).map((o) => ({ ...o, worth: (o.worth ?? 0) + worth }));
  },
  lit: (t, p, lane) => {
    const from = onOffer(t, lane);
    ask(t, p.id, from, false);
  },
  waiting: (t) => (t.data.owing ? [t.data.owing.player] : []),
  choices(t, p) {
    const { owing } = t.data;
    if (owing?.player !== p.id) return [];
    return owing.from.map((tag) => {
      const c = company(tag);
      const yours = t.data.taken[tag]!.filter((s) => s.by === p.id).length;
      return {
        id: tag, label: c.name, group: owing.estate ? "Put a share in the estate" : "Take a share",
        detail: `${left(t, tag)} of ${c.shares} left, you hold ${yours}. Pays ${c.pays.join(", ")}.`,
        endsTurn: false, worth: owing.estate ? change(t, tag, ESTATE, p.id) : worthOf(t, tag, p.id),
      };
    });
  },
  choose(t, p, tag) {
    const { from, estate } = t.data.owing!;
    settle(t, p.id, from, tag, estate);
  },
  final(t) {
    const shares = revealed(t);
    const paid = COMPANIES.map((c) => dividends(c, shares[c.tag]!));
    return [
      ...t.players.map((p) => ({ player: p.id, label: "Shares", points: paid.reduce((sum, d) => sum + (d.get(p.id) ?? 0), 0) })),
      ...mostJoined(t),
    ];
  },
  view(t, you) {
    const count = (tag: string, who: PlayerId) => t.data.taken[tag]!.filter((s) => s.by === who).length;
    const holdings = (who: PlayerId) => COMPANIES.filter((c) => count(c.tag, who) > 0).map((c) => `${word(c.tag)} ${count(c.tag, who)}`).join(", ");
    // Shares lie face down until the end, so others see only how many there are.
    const total = (who: PlayerId) => COMPANIES.reduce((sum, c) => sum + count(c.tag, who), 0);
    const shown = (who: PlayerId) => (t.phase === "over" || who === you || total(who) === 0 ? holdings(who) || "none" : `${total(who)} face down`);
    const remaining = COMPANIES.map((c) => `${word(c.tag)} ${left(t, c.tag)}`).join(", ");
    return {
      status: `Shares left: ${remaining}.${t.players.length === 2 && total(ESTATE) > 0 ? ` The estate holds ${shown(ESTATE)}.` : ""}`,
      tallies: t.players.map((p) => ({ player: p.id, label: "Shares", value: shown(p.id) })),
    };
  },
});

export const pennsylvania: Expansion = {
  id: "pennsylvania", name: "Gilded Shares", inspiredBy: "Map Collection 5: Pennsylvania",
  blurb: "Every route you claim earns a share in a company, and the largest holders collect at the end.",
  rules: [
    "Most routes name one or two companies. When you claim one, take the top share of one of its companies that has any left. You choose if there are two. A few routes name none.",
    "Shares lie face down: during the game the others see only how many you hold.",
    `At the end each company pays its holders, the largest first. ${COMPANIES.map((c) => `${c.name}: ${c.shares} shares, paying ${c.pays.join(", ")}`).join(". ")}.`,
    "Between players with equally many shares of a company, whoever took their first one earlier ranks higher. Holders beyond the last paying place score nothing.",
    "With 2 players there is also an estate. Each time you take a share, you put another share from the same route's companies in the estate, if one is left. At the end half of the estate's shares, rounded up and drawn by lot, count when holders are ranked, but its points go to nobody.",
    "The ferries to Ontario have a locomotive on one space: one of the cards you pay must be a locomotive. The two places in Ontario are not connected.",
    "Whoever completed the most tickets scores 15. Everyone tied for it scores.",
    "You are dealt 5 tickets and keep at least 3. Later you draw 4 and keep at least 1.",
    "There is no bonus for the longest path.",
  ],
  players: { min: 2, max: 5 },
  tuning: { setupOffer: 5, setupKeep: 3, playOffer: 4, pathPoints: 0 },
  twist,
  chart: chartFrom({
    places: {
      ontariowest: "Ontario West @ 65,50", ontarioeast: "Ontario East @ 190,48", erie: "Erie @ 130,130", buffalo: "Buffalo @ 300,55 port", warren: "Warren @ 262,182", bradford: "Bradford @ 365,148",
      coudersport: "Coudersport @ 455,205", elmira: "Elmira @ 585,100", binghamton: "Binghamton @ 730,75", towanda: "Towanda @ 645,185",
      scranton: "Scranton @ 750,235", stroudsburg: "Stroudsburg @ 818,323", williamsport: "Williamsport @ 555,290", oilcity: "Oil City @ 195,265",
      youngstown: "Youngstown @ 70,335", dubois: "DuBois @ 330,300", lewistown: "Lewistown @ 470,385", altoona: "Altoona @ 378,440",
      johnstown: "Johnstown @ 288,472", pittsburgh: "Pittsburgh @ 161,411 port", morgantown: "Morgantown @ 190,565", wheeling: "Wheeling @ 70,510",
      cumberland: "Cumberland @ 340,585", sunbury: "Sunbury @ 604,370", harrisburg: "Harrisburg @ 570,470", chambersburg: "Chambersburg @ 465,540",
      baltimore: "Baltimore @ 610,600 port", lancaster: "Lancaster @ 668,520", reading: "Reading @ 710,440", allentown: "Allentown @ 814,430",
      philadelphia: "Philadelphia @ 800,525 port", hazleton: "Hazleton @ 715,335", newyork: "New York @ 937,383 port",
      atlanticcity: "Atlantic City @ 925,585", wilmington: "Wilmington @ 730,600", portjervis: "Port Jervis @ 890,215",
    },
    lanes: [
      "erie warren 3 amber lakes keystone", "erie warren 3 coral keystone", "erie oilcity 3 kelp keystone lakes",
      "buffalo warren 3 coral keystone lakes", "buffalo warren 3 open keystone", "buffalo erie 4 open northern keystone",
      "buffalo erie 4 copper keystone", "bradford coudersport 2 open mountain oil", "bradford warren 2 pearl keystone oil",
      "bradford buffalo 2 plum keystone", "coudersport williamsport 4 coral northern susquehanna", "coudersport elmira 4 azure",
      "elmira towanda 2 open susquehanna lakes", "binghamton towanda 3 azure susquehanna", "binghamton elmira 3 jet lakes susquehanna",
      "binghamton scranton 4 open lakes susquehanna", "towanda williamsport 3 pearl susquehanna northern", "scranton stroudsburg 3 pearl lakes",
      "scranton stroudsburg 3 plum lakes", "scranton towanda 2 open lakes susquehanna", "oilcity pittsburgh 4 open keystone lakes",
      "oilcity warren 2 azure keystone oil", "oilcity youngstown 3 copper lakes", "dubois lewistown 4 copper keystone potomac",
      "dubois pittsburgh 5 open potomac keystone", "dubois pittsburgh 5 amber keystone", "dubois warren 3 open keystone potomac",
      "lewistown sunbury 3 kelp keystone", "lewistown williamsport 3 open keystone susquehanna", "altoona johnstown 2 jet keystone mountain",
      "altoona johnstown 2 amber keystone potomac", "altoona lewistown 2 open keystone", "altoona lewistown 2 amber keystone mountain",
      "altoona chambersburg 3 coral keystone potomac", "altoona cumberland 4 azure mountain potomac", "johnstown pittsburgh 2 copper potomac",
      "johnstown pittsburgh 2 plum potomac keystone", "johnstown morgantown 3 coral potomac keystone", "pittsburgh wheeling 3 kelp potomac keystone",
      "pittsburgh youngstown 3 azure northern", "morgantown wheeling 3 copper", "wheeling youngstown 4 open potomac northern",
      "cumberland johnstown 3 open potomac mountain", "cumberland morgantown 3 open potomac", "sunbury williamsport 2 open susquehanna keystone",
      "sunbury williamsport 2 amber anthracite northern", "harrisburg lancaster 2 jet anthracite keystone", "harrisburg lancaster 2 azure anthracite",
      "harrisburg reading 3 amber anthracite keystone", "harrisburg sunbury 2 coral anthracite susquehanna",
      "chambersburg harrisburg 3 open keystone anthracite", "chambersburg harrisburg 3 pearl anthracite", "chambersburg cumberland 3 plum potomac",
      "baltimore lancaster 2 plum keystone anthracite", "baltimore wilmington 2 kelp potomac keystone",
      "baltimore harrisburg 3 open keystone anthracite", "baltimore harrisburg 3 pearl anthracite", "lancaster reading 1 open",
      "lancaster wilmington 2 amber keystone anthracite", "reading sunbury 2 open anthracite keystone", "allentown newyork 3 jet shore lakes",
      "allentown newyork 3 open shore", "allentown reading 2 coral anthracite shore", "allentown stroudsburg 2 kelp shore lakes",
      "allentown philadelphia 2 open shore anthracite", "philadelphia wilmington 2 open potomac", "hazleton reading 2 pearl anthracite susquehanna",
      "hazleton scranton 2 azure susquehanna lakes", "hazleton scranton 2 kelp lakes anthracite", "hazleton stroudsburg 2 open shore",
      "hazleton sunbury 3 jet anthracite susquehanna", "newyork philadelphia 4 jet shore keystone", "newyork philadelphia 4 kelp keystone shore",
      "newyork portjervis 4 open lakes", "newyork portjervis 4 copper lakes", "atlanticcity philadelphia 3 plum keystone shore",
      "atlanticcity philadelphia 3 pearl shore", "atlanticcity wilmington 4 open keystone potomac", "atlanticcity newyork 6 plum",
      "portjervis stroudsburg 3 open lakes", "portjervis scranton 3 jet lakes susquehanna", "erie ontariowest 2 open ferry",
      "erie ontariowest 2 open ferry", "buffalo ontarioeast 2 open ferry", "buffalo ontarioeast 2 open ferry",
    ],
    trips: [
      "harrisburg wilmington", "binghamton scranton", "philadelphia reading", "allentown scranton", "dubois oilcity", "cumberland pittsburgh",
      "johnstown wheeling", "bradford williamsport", "binghamton williamsport", "lewistown cumberland", "atlanticcity stroudsburg",
      "morgantown youngstown", "portjervis reading", "allentown towanda", "warren williamsport", "elmira reading", "altoona lancaster",
      "dubois harrisburg", "lewistown wheeling", "baltimore towanda", "chambersburg philadelphia", "altoona scranton", "johnstown lancaster",
      "lewistown newyork", "buffalo sunbury", "hazleton johnstown", "elmira ontarioeast", "chambersburg coudersport", "coudersport portjervis",
      "johnstown ontariowest", "oilcity sunbury", "pittsburgh towanda", "sunbury youngstown", "cumberland stroudsburg", "bradford wilmington",
      "portjervis bradford", "elmira pittsburgh", "allentown warren", "atlanticcity altoona", "morgantown stroudsburg", "warren baltimore",
      "binghamton morgantown", "erie hazleton", "baltimore oilcity", "newyork buffalo", "wilmington erie", "erie philadelphia",
      "atlanticcity buffalo", "newyork youngstown", "portjervis wheeling",
    ],
  }),
};
