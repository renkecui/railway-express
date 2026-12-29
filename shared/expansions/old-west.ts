import { CARGOES, type Lane } from "../chart.ts";
import { chartFrom, wayLength } from "../charting.ts";
import { defineTwist, LANE_POINTS, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import { CARD_NAMES, type Card, type Choice, type PlayerId } from "../types.ts";

const chart = chartFrom({
  places: {
    seattle: "Seattle @ 134,67 port",
    portland: "Portland @ 112,176",
    eureka: "Eureka @ 66,282",
    sanfrancisco: "San Francisco @ 93,390 port",
    fresno: "Fresno @ 200,414",
    losangeles: "Los Angeles @ 276,492",
    sandiego: "San Diego @ 288,600 port",
    yuma: "Yuma @ 379,536",
    reno: "Reno @ 210,304",
    boise: "Boise @ 321,196",
    spokane: "Spokane @ 283,87",
    helena: "Helena @ 454,108",
    billings: "Billings @ 562,143",
    elko: "Elko @ 322,307",
    saltlake: "Salt Lake City @ 433,334",
    pocatello: "Pocatello @ 441,218",
    lasvegas: "Las Vegas @ 358,416",
    flagstaff: "Flagstaff @ 460,459",
    tucson: "Tucson @ 488,567",
    santafe: "Santa Fe @ 669,455 port",
    elpaso: "El Paso @ 604,569",
    roswell: "Roswell @ 713,555 light",
    fortworth: "Fort Worth @ 915,539",
    denver: "Denver @ 647,346",
    durango: "Durango @ 565,421",
    moab: "Moab @ 541,314",
    casper: "Casper @ 624,236",
    cheyenne: "Cheyenne @ 729,274",
    deadwood: "Deadwood @ 710,164",
    bismarck: "Bismarck @ 817,127",
    dodge: "Dodge City @ 837,371",
    amarillo: "Amarillo @ 781,467",
    omaha: "Omaha @ 940,280 port",
  },
  lanes: [
    "losangeles sandiego 2 azure", "fresno losangeles 2 open", "cheyenne denver 2 azure",
    "roswell santafe 2 open", "durango santafe 2 open", "fresno sanfrancisco 2 amber",
    "elpaso roswell 2 pearl", "fresno reno 2 open", "pocatello saltlake 2 plum",
    "pocatello saltlake 2 amber", "flagstaff lasvegas 2 plum", "denver moab 2 copper",
    "denver moab 2 jet", "helena pocatello 2 azure", "moab saltlake 2 open",
    "moab saltlake 2 coral", "amarillo dodge 2 coral", "boise elko 2 open",
    "elko saltlake 2 jet", "elko saltlake 2 copper", "denver durango 2 kelp",
    "denver durango 2 plum", "portland seattle 2 kelp", "amarillo roswell 2 amber",
    "sandiego yuma 2 open", "eureka sanfrancisco 2 open ferry ferry1", "flagstaff tucson 2 jet",
    "cheyenne deadwood 3 amber", "durango flagstaff 3 coral", "durango flagstaff 3 open",
    "casper cheyenne 2 copper", "flagstaff yuma 3 copper", "billings casper 3 jet",
    "lasvegas losangeles 3 plum", "bismarck deadwood 3 copper", "losangeles yuma 3 pearl",
    "elko reno 3 coral", "casper deadwood 3 open", "casper denver 3 pearl",
    "casper denver 3 amber", "amarillo santafe 3 copper", "tucson yuma 3 open",
    "billings helena 3 open", "casper moab 3 azure", "casper moab 3 plum",
    "lasvegas saltlake 3 pearl", "lasvegas saltlake 3 amber", "elko lasvegas 3 kelp",
    "elko lasvegas 3 azure", "boise spokane 3 open", "eureka portland 3 open ferry ferry1",
    "elpaso tucson 3 open", "boise pocatello 3 coral", "elpaso santafe 3 kelp",
    "dodge omaha 3 jet", "moab pocatello 4 copper", "billings pocatello 4 pearl",
    "reno sanfrancisco 4 plum", "eureka reno 3 pearl", "billings deadwood 4 azure",
    "seattle spokane 5 azure", "amarillo fortworth 4 open", "boise helena 5 open",
    "elko fresno 5 open", "durango tucson 5 open", "helena spokane 5 jet",
    "bismarck cheyenne 5 open", "dodge fortworth 4 plum", "portland spokane 6 amber",
    "fortworth roswell 5 open", "cheyenne omaha 6 kelp", "bismarck omaha 6 coral",
    "sandiego sanfrancisco 6 open ferry ferry2", "flagstaff lasvegas 2 open", "lasvegas losangeles 3 jet",
    "helena pocatello 2 kelp", "billings deadwood 4 open", "flagstaff yuma 3 kelp",
    "cheyenne denver 2 coral", "durango santafe 2 jet",
  ],
  trips: [
    "denver santafe", "elko pocatello", "eureka fresno", "boise reno", "denver pocatello",
    "boise moab", "billings saltlake", "casper helena", "losangeles elko", "cheyenne saltlake",
    "flagstaff roswell", "lasvegas santafe", "omaha roswell", "flagstaff moab", "losangeles pocatello",
    "deadwood saltlake", "durango elko", "flagstaff reno", "durango fortworth", "eureka lasvegas",
    "amarillo cheyenne", "moab tucson", "boise portland", "elko santafe", "casper reno",
    "flagstaff spokane", "casper tucson", "helena portland", "fresno helena", "durango reno",
    "dodge lasvegas", "cheyenne losangeles", "portland pocatello", "billings fresno", "fortworth yuma",
    "dodge saltlake", "billings elpaso", "helena sanfrancisco", "seattle yuma", "yuma billings",
    "cheyenne eureka", "deadwood sandiego", "roswell sanfrancisco", "yuma omaha", "bismarck sandiego",
    "deadwood seattle", "amarillo spokane", "omaha spokane", "eureka omaha", "bismarck seattle",
  ],
});

/** Where the alien waits for its first visitor. Nobody may own this town. */
const LIGHT = "roswell";
const CAPTURE_POINTS = 10;
const HOLDER_POINTS = 10;
/** The Globetrotter bonus. */
const MOST_COMMISSIONS_POINTS = 15;
/** The first town is the player's home. */
const MAX_TOWNS = 3;
/** As published. */
const LANTERNS = 40;

interface West {
  /** place -> owner */
  towns: Record<string, PlayerId>;
  home: Record<PlayerId, string>;
  /** Points scored in towns for lanes that rivals lit. */
  visitors: Record<PlayerId, number>;
  /** The lane just lit, while its owner decides whether to claim a town. */
  asking: { player: PlayerId; lane: string } | null;
  /** Who has just captured the alien and must choose where to take it. */
  moving: PlayerId | null;
  light: { at: string; holder: PlayerId | null };
  captures: Record<PlayerId, number>;
}
type T = Table<West>;

const ends = (lane: Lane) => [lane.from, lane.to];
const townsOf = (t: T, player: PlayerId) => t.chart.islands.filter((i) => t.data.towns[i.id] === player);
const owners = (t: T, lane: Lane) => ends(lane).flatMap((place) => t.data.towns[place] ?? []);
const darkAt = (t: T, place: string) => t.lanesAt(place).filter((l) => t.lit[l.id] === undefined).length;

/** The next player to choose a home, once everyone has kept commissions. The last in turn order chooses first. */
function settler(t: T): PlayerState | undefined {
  if (t.phase !== "setup" || t.players.some((p) => p.offer)) return undefined;
  const n = t.players.length, start = t.players.indexOf(t.current);
  return t.players.map((_, i) => t.players[(start + n - 1 - i) % n]!).find((p) => !t.data.home[p.id]);
}

/** Every free city, best first: where commissions start or end, close to the others, with plenty of ways out. */
function homesFor(t: T, p: PlayerState): Choice[] {
  const trips = p.commissions.map((id) => t.commission(id));
  const goals = trips.flatMap((c) => [c.from, c.to]);
  return t.chart.islands.filter((i) => i.id !== LIGHT && !t.data.towns[i.id]).map(({ id, name }): Choice => {
    const ways = t.lanesAt(id).length;
    const here = trips.filter((c) => c.from === id || c.to === id).length;
    const away = goals.reduce((sum, g) => sum + wayLength(t.chart.lanes, id, g), 0) / Math.max(1, goals.length);
    return {
      id: `home:${id}`, label: `Start in ${name}`, at: id, group: "Choose your starting city", endsTurn: false,
      detail: `${ways} routes meet here${here > 0 ? `, and ${here === 1 ? "one" : here} of your tickets` : ""}`,
      worth: 6 + 4 * here + ways - 0.6 * away,
    };
  }).sort((a, b) => b.worth - a.worth);
}

/** Pairs of cards the player could pay with. Moons stand in where a pair is short. */
function pairs(p: PlayerState): Card[][] {
  return [
    ...CARGOES.filter((c) => p.hand[c] >= 2).map((c): Card[] => [c, c]),
    ...CARGOES.filter((c) => p.hand[c] === 1 && p.hand.moon >= 1).map((c): Card[] => [c, "moon"]),
    ...(p.hand.moon >= 2 ? [["moon", "moon"] as Card[]] : []),
  ];
}

/** Spaces of a ferry that take a moon each; 0 for any other lane. */
const moonSpaces = (lane: Lane) => (lane.tags?.includes("ferry2") ? 2 : lane.tags?.includes("ferry1") ? 1 : 0);

const claimable = (t: T, p: PlayerState, lane: Lane) =>
  townsOf(t, p.id).length >= MAX_TOWNS ? [] : ends(lane).filter((place) => place !== LIGHT && !t.data.towns[place]);

function townChoices(t: T, p: PlayerState, lane: Lane): Choice[] {
  return [
    ...claimable(t, p, lane).flatMap((place) => pairs(p).map(([a, b]): Choice => ({
      id: `town:${place}:${a}:${b}`, at: place, group: `Control ${t.island(place).name}`, endsTurn: false,
      label: a === b ? `Pay 2 ${a === "moon" ? "locomotives" : `${CARD_NAMES[a!]} cards`}` : `Pay 1 ${CARD_NAMES[a!]} card and 1 locomotive`,
      worth: 1.4 * (darkAt(t, place) - 2.5) - (b === "moon" ? 2 : 0) - (a === "moon" ? 2 : 0) + 0.1 * p.hand[a!],
    }))),
    { id: "no-town", label: "Place no marker", endsTurn: false, worth: 0 },
  ];
}

/** The alien may go to any town its captor owns; the hardest one to reach is best. */
const refuges = (t: T, p: PlayerState) => townsOf(t, p.id).map(({ id, name }): Choice => ({
  id: `take:${id}`, label: `Take the alien to ${name}`, at: id, group: "You captured the alien", endsTurn: false,
  detail: `${darkAt(t, id)} unclaimed routes lead there`, worth: 20 - darkAt(t, id),
}));

function take(t: T, p: PlayerState, place: string): void {
  t.data.moving = null;
  t.data.light.at = place;
  t.note(p.id, `took the alien to ${t.island(place).name}`);
}
/** With a single town there is nothing to choose. */
function takeToOnly(t: T, p: PlayerState): void {
  const [only, ...others] = townsOf(t, p.id);
  if (t.data.moving === p.id && only && others.length === 0) take(t, p, only.id);
}

const capturesLight = (t: T, p: PlayerState, lane: Lane) => t.data.light.holder !== p.id && ends(lane).includes(t.data.light.at);

function done(t: T, p: PlayerState): number {
  return p.commissions.map((id) => t.commission(id))
    .filter((c) => [c.to, ...(c.options ?? []).map((o) => o.to)].some((to) => t.joined(p.id, c.from, to))).length;
}

const twist = defineTwist<West>({
  setup: () => ({ towns: {}, home: {}, visitors: {}, asking: null, moving: null, light: { at: LIGHT, holder: null }, captures: {} }),

  waiting(t) {
    const next = settler(t)?.id ?? t.data.asking?.player ?? t.data.moving ?? undefined;
    return next === undefined ? [] : [next];
  },
  choices(t, p) {
    if (settler(t)?.id === p.id) return homesFor(t, p);
    const { asking } = t.data;
    if (asking) return asking.player === p.id ? townChoices(t, p, t.lane(asking.lane)) : [];
    return t.data.moving === p.id ? refuges(t, p) : [];
  },
  choose(t, p, id) {
    const [kind, place = "", ...cards] = id.split(":");
    if (kind === "take") return take(t, p, place);
    t.data.asking = null;
    if (kind === "no-town") return takeToOnly(t, p);
    t.data.towns[place] = p.id;
    if (kind === "home") t.data.home[p.id] = place;
    for (const card of cards) t.spend(p, card as Card, 1);
    t.note(p.id, kind === "home" ? `chose ${t.island(place).name} as starting city` : `took control of ${t.island(place).name}`);
    takeToOnly(t, p);
  },

  blocked(t, p, lane) {
    const home = t.data.home[p.id];
    if (home === undefined || ends(lane).includes(home)) return null;
    const groups = t.groups(p.id);
    if (groups.some((g) => ends(lane).some((place) => g.has(place)))) return null;
    return { why: groups.length > 0 ? "Your routes must grow from your own network." : `Your first route must start at your starting city, ${t.island(home).name}.` };
  },
  payments(t, p, lane, options) {
    const moons = moonSpaces(lane);
    if (moons > 0) {
      options = options.map((o) => {
        const cargoCount = Math.min(o.cargoCount, lane.length - moons);
        return { ...o, cargoCount, moonCount: lane.length - cargoCount };
      });
    }
    const points = LANE_POINTS[lane.length]!;
    const all = owners(t, lane);
    const own = all.filter((o) => o === p.id).length;
    const worth = (all.length > 0 ? (own - 1) * points - 0.4 * (all.length - own) * points : 0)
      + (capturesLight(t, p, lane) ? CAPTURE_POINTS + 0.5 * HOLDER_POINTS : 0);
    return worth === 0 ? options : options.map((o) => ({ ...o, worth: (o.worth ?? 0) + worth }));
  },
  points(t, p, lane, _payment, points) {
    const all = owners(t, lane);
    return all.length === 0 ? points : points * all.filter((o) => o === p.id).length;
  },
  lit(t, p, lane) {
    const points = LANE_POINTS[lane.length]!;
    for (const place of ends(lane)) {
      const owner = t.data.towns[place];
      if (owner === undefined || owner === p.id) continue;
      t.player(owner).lanePoints += points;
      t.data.visitors[owner] = (t.data.visitors[owner] ?? 0) + points;
      t.note(owner, `scored ${points} for the route into ${t.island(place).name}`);
    }
    if (capturesLight(t, p, lane)) {
      p.lanePoints += CAPTURE_POINTS;
      t.data.light.holder = p.id;
      t.data.moving = p.id;
      t.data.captures[p.id] = (t.data.captures[p.id] ?? 0) + 1;
      t.note(p.id, `captured the alien for ${CAPTURE_POINTS} points`);
    }
    if (claimable(t, p, lane).length > 0 && pairs(p).length > 0) t.data.asking = { player: p.id, lane: lane.id };
    else takeToOnly(t, p);
  },

  final(t) {
    const counts = t.players.map((p) => done(t, p));
    const most = Math.max(...counts);
    return t.players.flatMap((p, i) => [
      { player: p.id, label: "Most tickets completed", points: most > 0 && counts[i] === most ? MOST_COMMISSIONS_POINTS : 0 },
      { player: p.id, label: "Holding the alien", points: t.data.light.holder === p.id ? HOLDER_POINTS : 0 },
    ]);
  },
  view(t, you) {
    const { light, home, towns, visitors, captures, asking, moving } = t.data;
    const next = settler(t);
    const at = t.island(light.at).name;
    const status = next
      ? (next.id === you ? "Choose your starting city. Your first route must start there." : `${next.name} is choosing a starting city.`)
      : t.phase !== "playing" ? null
      : asking?.player === you ? "You may place a marker in a city at either end of your new route."
      : moving === you ? "You captured the alien. Choose which of your cities to take it to."
      : light.holder === you ? `You hold the alien in ${at}, worth ${HOLDER_POINTS} at the end.`
      : `The alien is in ${at}. Claim a route there to capture it for ${CAPTURE_POINTS} points.`;
    return {
      status,
      tallies: t.players.flatMap((p) => [
        ...(home[p.id] ? [{ player: p.id, label: "Cities", value: `${townsOf(t, p.id).length} of ${MAX_TOWNS}` }] : []),
        ...(visitors[p.id] ? [{ player: p.id, label: "From visitors", value: visitors[p.id]! }] : []),
        ...(captures[p.id] ? [{ player: p.id, label: "Alien captured", value: captures[p.id]! * CAPTURE_POINTS }] : []),
      ]),
      marks: [
        ...Object.entries(towns).map(([place, owner]) => {
          const isHome = home[owner] === place, lit = light.at === place && light.holder === owner;
          const whose = owner === you ? "Your" : `${t.player(owner).name}'s`;
          return { at: place, text: `${isHome ? "S" : "C"}${lit ? " Alien" : ""}`, title: `${whose} ${isHome ? "starting city" : "city"}${lit ? ", with the alien" : ""}`, owner };
        }),
        ...(light.holder === null ? [{ at: LIGHT, text: "Alien", title: `The alien: ${CAPTURE_POINTS} points for the first route to ${at}` }] : []),
      ],
    };
  },
});

export const oldWest: Expansion = {
  id: "old-west", name: "Old West", inspiredBy: "Map Collection 6: Old West",
  blurb: "Grow outwards from one starting city, take control of others, and score the routes your rivals build to them.",
  rules: [
    `Everyone has ${LANTERNS} trains. You are dealt 5 tickets and keep at least 3. Later you draw 4 and keep at least 1.`,
    `Starting city: once everyone has kept tickets, you each place the first of your ${MAX_TOWNS} city markers, the last in turn order first. Any city that is still free will do, except Roswell.`,
    "Growing: your first route must start at your starting city, and every later route must touch your own network.",
    `Controlling cities: after claiming a route you may place a marker in one of its two cities by paying two cards of the same colour. Locomotives may stand in for one or both. Each city takes one marker, and markers never move.`,
    "Scoring: when a route touches a controlled city, the player who controls the city scores its points instead of the player who claimed it. If two players control its two cities, both score. If one player controls both, that player scores twice.",
    "Ferries: a space with a locomotive on it must be paid with a locomotive.",
    `The alien starts in Roswell, which nobody may control. Claim a route to the city where it is, and you capture it: you score ${CAPTURE_POINTS} points at once and take it to any city you control. You cannot capture it from yourself. Whoever holds it at the end scores ${HOLDER_POINTS} more.`,
    `The player with the most completed tickets scores ${MOST_COMMISSIONS_POINTS}; if tied, each of them does. There is no bonus for the longest path.`,
  ],
  players: { min: 2, max: 5 }, tuning: { lanterns: LANTERNS, setupOffer: 5, setupKeep: 3, playOffer: 4, playKeep: 1, pathPoints: 0 }, chart, twist,
};
