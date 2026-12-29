import { CARGOES, type Lane } from "../chart.ts";
import { chartFrom, wayLength } from "../charting.ts";
import { defineTwist, LANE_POINTS, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { Card, Choice, PlayerId } from "../types.ts";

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
    saltlake: "Salt Lake City @ 431,328",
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
    bismarck: "Bismarck @ 809,112",
    dodge: "Dodge City @ 840,373",
    amarillo: "Amarillo @ 781,467",
    omaha: "Omaha @ 940,280 port",
  },
  lanes: [
    "losangeles sandiego 2 plum shoal", "fresno losangeles 2 amber", "cheyenne denver 2 pearl",
    "roswell santafe 2 kelp", "durango santafe 2 pearl", "fresno sanfrancisco 2 open",
    "elpaso roswell 2 plum", "fresno reno 2 kelp", "pocatello saltlake 2 plum",
    "pocatello saltlake 2 azure shoal", "flagstaff lasvegas 2 open", "denver moab 2 plum",
    "denver moab 2 open", "helena pocatello 2 pearl", "moab saltlake 2 pearl shoal",
    "moab saltlake 2 coral", "amarillo dodge 2 azure", "boise elko 2 amber shoal",
    "elko saltlake 2 open", "elko saltlake 2 kelp", "denver durango 2 coral shoal",
    "denver durango 2 azure", "portland seattle 2 amber", "amarillo roswell 2 open",
    "sandiego yuma 2 open", "eureka sanfrancisco 2 plum", "flagstaff tucson 2 pearl",
    "cheyenne deadwood 3 open", "durango flagstaff 3 plum", "durango flagstaff 3 open shoal",
    "casper cheyenne 2 open", "flagstaff yuma 3 open shoal", "billings casper 3 open",
    "lasvegas losangeles 3 coral", "bismarck deadwood 3 open", "losangeles yuma 3 azure shoal",
    "elko reno 3 open shoal", "casper deadwood 3 open", "casper denver 3 open",
    "casper denver 3 amber", "amarillo santafe 3 coral", "tucson yuma 3 open",
    "billings helena 3 kelp", "casper moab 3 open", "casper moab 3 kelp",
    "lasvegas saltlake 3 open", "lasvegas saltlake 3 amber", "elko lasvegas 3 azure",
    "elko lasvegas 3 pearl", "boise spokane 3 kelp", "eureka portland 3 open",
    "elpaso tucson 3 kelp", "boise pocatello 3 coral", "elpaso santafe 3 open",
    "dodge omaha 3 kelp", "moab pocatello 4 kelp", "billings pocatello 4 amber",
    "reno sanfrancisco 4 pearl", "eureka reno 3 open", "billings deadwood 4 azure shoal",
    "seattle spokane 5 pearl", "amarillo fortworth 4 open", "boise helena 5 plum",
    "elko fresno 5 plum", "durango tucson 5 amber", "helena spokane 5 open",
    "bismarck cheyenne 5 coral shoal", "dodge fortworth 4 amber shoal", "portland spokane 6 coral",
    "fortworth roswell 5 open", "cheyenne omaha 6 open", "bismarck omaha 6 azure",
    "sandiego sanfrancisco 6 open",
  ],
  trips: [
    "denver santafe", "elko pocatello", "eureka fresno", "boise reno", "denver pocatello",
    "boise moab", "billings saltlake", "casper helena", "flagstaff roswell", "lasvegas santafe",
    "omaha roswell", "flagstaff moab", "losangeles pocatello", "deadwood saltlake", "durango elko",
    "flagstaff reno", "durango fortworth", "eureka lasvegas", "amarillo cheyenne", "moab tucson",
    "boise portland", "elko santafe", "casper reno", "helena portland", "fresno helena",
    "dodge lasvegas", "cheyenne losangeles", "billings fresno", "fortworth yuma", "dodge saltlake",
    "billings elpaso", "seattle yuma", "deadwood sandiego", "roswell sanfrancisco", "bismarck sandiego",
    "amarillo spokane", "omaha spokane", "eureka omaha", "bismarck seattle",
  ],
});

/** Where the strange light waits for its first visitor. Nobody may own this town. */
const LIGHT = "roswell";
const CAPTURE_POINTS = 10;
const HOLDER_POINTS = 10;
const MOST_COMMISSIONS_POINTS = 15;
/** The first town is the player's home. */
const MAX_TOWNS = 3;
/** The published 40 of 45 trains, on this game's scale of 30. */
const LANTERNS = 27;
const HOMES_OFFERED = 8;

interface West {
  /** place -> owner */
  towns: Record<string, PlayerId>;
  home: Record<PlayerId, string>;
  /** Points scored in towns for lanes that rivals lit. */
  visitors: Record<PlayerId, number>;
  /** The lane just lit, while its owner decides whether to claim a town. */
  asking: { player: PlayerId; lane: string } | null;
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

/** Good homes for this player: where commissions start or end, close to the others, with plenty of ways out. */
function homesFor(t: T, p: PlayerState): Choice[] {
  const trips = p.commissions.map((id) => t.commission(id));
  const goals = trips.flatMap((c) => [c.from, c.to]);
  return t.chart.islands.filter((i) => i.id !== LIGHT && !t.data.towns[i.id]).map(({ id, name }): Choice => {
    const ways = t.lanesAt(id).length;
    const here = trips.filter((c) => c.from === id || c.to === id).length;
    const away = goals.reduce((sum, g) => sum + wayLength(t.chart.lanes, id, g), 0) / Math.max(1, goals.length);
    return {
      id: `home:${id}`, label: `Settle in ${name}`, at: id, group: "Choose your home", endsTurn: false,
      detail: `${ways} lanes meet here${here > 0 ? `, and ${here === 1 ? "one" : here} of your commissions` : ""}`,
      worth: 6 + 4 * here + ways - 0.6 * away,
    };
  }).sort((a, b) => b.worth - a.worth).slice(0, HOMES_OFFERED);
}

/** Pairs of cards the player could pay with, moonlight only where it is needed. */
function pairs(p: PlayerState): Card[][] {
  const plain = CARGOES.filter((c) => p.hand[c] >= 2).map((c): Card[] => [c, c]);
  if (plain.length > 0 || p.hand.moon === 0) return plain;
  const helped = CARGOES.filter((c) => p.hand[c] === 1).map((c): Card[] => [c, "moon"]);
  return helped.length > 0 || p.hand.moon < 2 ? helped : [["moon", "moon"]];
}

const claimable = (t: T, p: PlayerState, lane: Lane) =>
  townsOf(t, p.id).length >= MAX_TOWNS ? [] : ends(lane).filter((place) => place !== LIGHT && !t.data.towns[place]);

function townChoices(t: T, p: PlayerState, lane: Lane): Choice[] {
  return [
    ...claimable(t, p, lane).flatMap((place) => pairs(p).map(([a, b]): Choice => ({
      id: `town:${place}:${a}:${b}`, at: place, group: `Claim ${t.island(place).name}`, endsTurn: false,
      label: a === b ? `Pay two ${a === "moon" ? "moonlight" : a}` : `Pay one ${a} and one moonlight`,
      worth: 1.4 * (darkAt(t, place) - 2.5) - (b === "moon" ? 2 : 0) + 0.1 * p.hand[a!],
    }))),
    { id: "no-town", label: "Do not claim a town", endsTurn: false, worth: 0 },
  ];
}

const capturesLight = (t: T, p: PlayerState, lane: Lane) => t.data.light.holder !== p.id && ends(lane).includes(t.data.light.at);

function done(t: T, p: PlayerState): number {
  return p.commissions.map((id) => t.commission(id))
    .filter((c) => [c.to, ...(c.options ?? []).map((o) => o.to)].some((to) => t.joined(p.id, c.from, to))).length;
}

const twist = defineTwist<West>({
  setup: () => ({ towns: {}, home: {}, visitors: {}, asking: null, light: { at: LIGHT, holder: null }, captures: {} }),

  waiting(t) {
    const next = settler(t)?.id ?? t.data.asking?.player;
    return next === undefined ? [] : [next];
  },
  choices(t, p) {
    if (settler(t)?.id === p.id) return homesFor(t, p);
    const { asking } = t.data;
    return asking?.player === p.id ? townChoices(t, p, t.lane(asking.lane)) : [];
  },
  choose(t, p, id) {
    t.data.asking = null;
    const [kind, place = "", ...cards] = id.split(":");
    if (kind === "no-town") return;
    t.data.towns[place] = p.id;
    if (kind === "home") t.data.home[p.id] = place;
    for (const card of cards) t.spend(p, card as Card, 1);
    t.note(p.id, `${kind === "home" ? "settled in" : "claimed"} ${t.island(place).name}`);
  },

  blocked(t, p, lane) {
    const home = t.data.home[p.id];
    if (home === undefined || ends(lane).includes(home)) return null;
    const groups = t.groups(p.id);
    if (groups.some((g) => ends(lane).some((place) => g.has(place)))) return null;
    return { why: groups.length > 0 ? "Your lanes must grow from your own network." : `Your first lane must start at your home, ${t.island(home).name}.` };
  },
  payments(t, p, lane, options) {
    if (options.length === 0) return options;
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
      t.note(owner, `scored ${points} for the lane into ${t.island(place).name}`);
    }
    if (capturesLight(t, p, lane)) {
      // It moves to the owner's town that is hardest to reach.
      const refuge = townsOf(t, p.id).sort((a, b) => darkAt(t, a.id) - darkAt(t, b.id))[0]!;
      t.data.light = { at: refuge.id, holder: p.id };
      t.data.captures[p.id] = (t.data.captures[p.id] ?? 0) + 1;
      t.note(p.id, `captured the strange light and took it to ${refuge.name}`);
    }
    if (claimable(t, p, lane).length > 0 && pairs(p).length > 0) t.data.asking = { player: p.id, lane: lane.id };
  },

  final(t) {
    const counts = t.players.map((p) => done(t, p));
    const most = Math.max(...counts);
    return t.players.flatMap((p, i) => [
      { player: p.id, label: "Most commissions", points: most > 0 && counts[i] === most ? MOST_COMMISSIONS_POINTS : 0 },
      { player: p.id, label: "Capturing the light", points: CAPTURE_POINTS * (t.data.captures[p.id] ?? 0) },
      { player: p.id, label: "Holding the light", points: t.data.light.holder === p.id ? HOLDER_POINTS : 0 },
    ]);
  },
  view(t, you) {
    const { light, home, towns, visitors, captures, asking } = t.data;
    const next = settler(t);
    const at = t.island(light.at).name;
    const status = next
      ? (next.id === you ? "Choose your home. Your first lane must start there." : `${next.name} is choosing a home.`)
      : t.phase === "setup" ? null
      : asking?.player === you ? "You may claim a town at either end of your new lane."
      : light.holder === you ? `You hold the strange light at ${at}, worth ${HOLDER_POINTS} at the end.`
      : `The strange light is at ${at}. Light a lane there to capture it for ${CAPTURE_POINTS} points.`;
    return {
      status,
      tallies: t.players.flatMap((p) => [
        ...(home[p.id] ? [{ player: p.id, label: "Towns", value: `${townsOf(t, p.id).length} of ${MAX_TOWNS}` }] : []),
        ...(visitors[p.id] ? [{ player: p.id, label: "From visitors", value: visitors[p.id]! }] : []),
        ...(captures[p.id] ? [{ player: p.id, label: "Light captured", value: captures[p.id]! * CAPTURE_POINTS }] : []),
      ]),
      marks: [
        ...Object.entries(towns).map(([place, owner]) => {
          const isHome = home[owner] === place, lit = light.at === place;
          const whose = owner === you ? "Your" : `${t.player(owner).name}'s`;
          return { at: place, text: `${isHome ? "H" : "T"}${lit ? "*" : ""}`, title: `${whose} ${isHome ? "home" : "town"}${lit ? ", with the strange light" : ""}`, owner };
        }),
        ...(light.holder === null ? [{ at: LIGHT, text: "*", title: `The strange light: ${CAPTURE_POINTS} points for the first lane to ${at}` }] : []),
      ],
    };
  },
});

export const oldWest: Expansion = {
  id: "old-west", name: "Old West", inspiredBy: "Map Collection 6: Old West",
  blurb: "Settle in a home town, grow outwards from it, and earn from every rival who comes to visit.",
  rules: [
    `Commissions: you are dealt 5 at the start and keep at least 3. Later you draw 4 and keep at least 1. Everyone starts with ${LANTERNS} lanterns.`,
    `Home: once everyone has kept commissions, you each choose a home, the last in turn order first. You pick from ${HOMES_OFFERED} free places that suit your commissions. Roswell is never a home.`,
    "Growing: your first lane must touch your home, and every later lane must touch your own network.",
    `Towns: your home is your first town. After lighting a lane you may claim one of its two ends as a town by paying two cards of the same cargo; moonlight may stand in. You can own ${MAX_TOWNS} towns, and each place has one owner.`,
    "Visitors: when a lane touches a town, the town's owner scores the lane's points instead of the player who lit it. If it touches two towns, both owners score. If both are yours, you score twice.",
    `Strange light: it starts at Roswell, which nobody may own. Whoever lights a lane to the place where it is captures it for ${CAPTURE_POINTS} points and takes it to their own town with the fewest dark lanes. You cannot capture it from yourself. Whoever holds it at the end scores ${HOLDER_POINTS} more.`,
    `The player with the most completed commissions scores ${MOST_COMMISSIONS_POINTS}; if tied, each of them does. There is no bonus for the longest path.`,
  ],
  players: { min: 2, max: 5 }, tuning: { lanterns: LANTERNS, setupOffer: 5, setupKeep: 3, playOffer: 4, playKeep: 1, pathPoints: 0 }, chart, twist,
};
