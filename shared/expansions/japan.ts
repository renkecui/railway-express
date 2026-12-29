import type { Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, LANE_POINTS, type Expansion, type Table } from "../expansion.ts";
import type { PlayerId } from "../types.ts";

const chart = chartFrom({
  places: {
    wakkanai: "Wakkanai @ 765,47",
    asahikawa: "Asahikawa @ 870,98",
    sapporo: "Sapporo @ 776,139",
    kushiro: "Kushiro @ 945,170",
    obihiro: "Obihiro @ 862,197",
    hakodate: "Hakodate @ 686,192 port",
    aomori: "Aomori @ 742,285",
    akita: "Akita @ 648,325",
    morioka: "Morioka @ 795,365",
    sendai: "Sendai @ 795,455",
    niigata: "Niigata @ 559,329 port",
    fukushima: "Fukushima @ 695,430",
    choshi: "Chōshi @ 800,552",
    tokyo: "Tōkyō @ 697,509 port",
    nagano: "Nagano @ 575,425",
    kanazawa: "Kanazawa @ 455,335",
    shizuoka: "Shizuoka @ 595,540",
    nagoya: "Nagoya @ 497,480",
    kyoto: "Kyōto @ 400,410",
    osaka: "Ōsaka @ 392,500 port",
    shingu: "Shingū @ 444,597",
    tottori: "Tottori @ 332,338",
    matsue: "Matsue @ 214,319",
    okayama: "Okayama @ 291,421",
    hiroshima: "Hiroshima @ 180,415",
    takamatsu: "Takamatsu @ 301,519",
    kochi: "Kōchi @ 259,596",
    matsuyama: "Matsuyama @ 213,512",
    fukuoka: "Fukuoka @ 75,420",
    nagasaki: "Nagasaki @ 47,540 port",
    kumamoto: "Kumamoto @ 131,496",
    kagoshima: "Kagoshima @ 113,605",
  },
  lanes: [
    "kagoshima kumamoto 2 open express", "kumamoto fukuoka 2 open express", "fukuoka hiroshima 2 open express",
    "hiroshima okayama 2 open express", "okayama osaka 3 open express", "osaka kyoto 1 open express",
    "kyoto nagoya 3 open express", "nagoya shizuoka 2 open express", "shizuoka tokyo 2 open express",
    "tokyo fukushima 1 open express", "fukushima sendai 2 open express", "sendai morioka 1 open express",
    "morioka aomori 2 open express", "aomori hakodate 2 open express", "kumamoto matsuyama 1 coral",
    "kushiro obihiro 1 open", "kochi takamatsu 1 azure", "sapporo wakkanai 1 amber",
    "matsuyama takamatsu 1 plum", "kumamoto nagasaki 1 open", "akita niigata 1 coral",
    "akita niigata 1 pearl", "okayama takamatsu 1 open", "osaka takamatsu 1 jet",
    "kagoshima nagasaki 2 amber", "kanazawa kyoto 2 pearl", "kanazawa kyoto 2 copper",
    "hiroshima matsuyama 2 jet", "choshi sendai 2 open", "hiroshima matsue 2 pearl",
    "kyoto tottori 2 kelp", "kyoto tottori 2 azure", "okayama tottori 2 copper",
    "kochi matsuyama 2 amber", "hiroshima kumamoto 2 open", "asahikawa sapporo 2 copper",
    "akita aomori 2 kelp", "asahikawa obihiro 2 plum", "obihiro sapporo 2 open",
    "kanazawa niigata 2 amber", "kanazawa niigata 2 plum", "nagoya osaka 2 open",
    "osaka shingu 2 coral", "nagano nagoya 2 coral", "nagano nagoya 2 kelp",
    "nagoya shingu 2 open", "asahikawa kushiro 2 open", "choshi tokyo 2 jet",
    "matsue tottori 2 plum", "asahikawa wakkanai 3 pearl", "akita fukushima 3 azure",
    "akita fukushima 3 jet", "nagano shizuoka 3 plum", "sendai tokyo 3 open",
    "fukushima morioka 3 kelp", "fukushima nagano 3 pearl", "matsue okayama 3 kelp",
    "kanazawa tottori 3 jet", "kanazawa tottori 3 open", "kagoshima matsuyama 3 azure",
    "akita hakodate 4 amber", "kagoshima kochi 4 coral", "aomori sapporo 3 open",
    "shingu shizuoka 5 copper", "hakodate wakkanai 5 open", "fukuoka matsue 4 open",
    "kochi shingu 5 open", "nagano tokyo 3 open express", "kanazawa nagano 3 open express",
    "akita morioka 3 open express", "fukuoka nagasaki 3 open express", "hakodate sapporo 2 open express",
    "nagano niigata 2 open express", "kagoshima nagasaki 2 plum", "osaka shingu 2 azure",
    "obihiro sapporo 2 coral", "kochi takamatsu 1 pearl",
  ],
  trips: [
    "kanazawa nagoya", "niigata osaka", "kyoto nagano", "kumamoto nagoya", "aomori obihiro",
    "hakodate kushiro", "niigata shingu", "shingu tokyo", "matsuyama shizuoka", "fukuoka tottori",
    "niigata sapporo", "fukushima kanazawa", "shingu nagasaki", "kumamoto kanazawa", "nagano tottori",
    "osaka akita", "nagoya choshi", "akita takamatsu", "niigata okayama", "akita okayama",
    "nagasaki shizuoka", "fukushima takamatsu", "aomori osaka", "akita matsuyama", "aomori shingu",
    "fukushima tottori", "wakkanai fukushima", "hakodate shizuoka", "kanazawa obihiro", "morioka takamatsu",
    "nagasaki tokyo", "matsuyama aomori", "matsue tokyo", "kagoshima tokyo", "sapporo tottori",
    "matsuyama morioka", "kushiro nagano", "nagoya obihiro", "choshi nagasaki", "kumamoto sendai",
    "choshi hiroshima", "matsue sendai", "hakodate kumamoto", "takamatsu wakkanai", "fukuoka choshi",
    "shizuoka obihiro", "fukuoka morioka", "matsue wakkanai", "asahikawa kochi", "kushiro okayama",
    "kochi kushiro", "hiroshima wakkanai", "kagoshima sapporo", "asahikawa fukuoka",
  ],
});

/** What each rank on the express track scores, by number of players, as published. */
const PRIZES: Record<number, readonly number[]> = { 2: [10, -10], 3: [15, 5, -10], 4: [20, 10, 0, -10], 5: [25, 15, 5, -5, -10] };
/** For a player who never lit an express lane. */
const NOTHING = -20;
/** As published. */
const LANTERNS = 20;

/** Bullet trains in the supply; each express lane takes one. As published. */
const EXPRESS_TRAINS = 16;
/** The end may begin once this many or fewer are left. */
const FEW = 2;

interface Express {
  track: Record<PlayerId, number>;
  /** Express lanes that were lit with an express train. Once the supply is empty the others are ordinary lanes. */
  built: string[];
}
type T = Table<Express>;

const isExpress = (lane: Lane) => lane.tags?.includes("express") ?? false;
const supply = (t: T) => EXPRESS_TRAINS - t.data.built.length;
/** Would lighting this lane take an express train? */
const byExpress = (t: T, lane: Lane) => isExpress(lane) && supply(t) > 0;

/** Tied players share the better rank, and the ranks after it stay empty. */
function prize(track: Record<PlayerId, number>, player: PlayerId): number {
  const own = track[player]!;
  if (own === 0) return NOTHING;
  return PRIZES[Object.keys(track).length]![Object.values(track).filter((n) => n > own).length]!;
}

const twist = defineTwist<Express>({
  setup: (t) => ({ track: Object.fromEntries(t.players.map((p) => [p.id, 0])), built: [] }),
  lanterns: (t, _p, lane, lanterns) => (byExpress(t, lane) ? 0 : lanterns),
  points: (t, _p, lane, _payment, points) => (byExpress(t, lane) ? 0 : points),
  payments(t, p, lane, options) {
    if (!byExpress(t, lane)) return options;
    const { track } = t.data;
    const climb = prize({ ...track, [p.id]: track[p.id]! + lane.length }, p.id) - prize(track, p.id);
    // Bots count the usual points of a lane, which this one does not score. Saved lanterns and later ranks are worth something.
    const worth = -LANE_POINTS[lane.length]! + 0.5 * climb + 1.4 * lane.length;
    return options.map((o) => ({ ...o, worth: (o.worth ?? 0) + worth }));
  },
  lit(t, p, lane) {
    if (!byExpress(t, lane)) return;
    t.data.built.push(lane.id);
    t.data.track[p.id]! += lane.length;
    t.note(p.id, `moved up ${lane.length} on the express track, to ${t.data.track[p.id]}`);
    if (supply(t) === 0) t.note(null, "The last express train is placed. The express routes still free are ordinary routes now.");
  },
  delaysEnd: (t) => supply(t) > FEW,
  shared: (t, player) => t.data.built.filter((id) => t.lit[id] !== undefined && t.lit[id] !== player),
  final: (t) => t.players.map((p) => ({ player: p.id, label: "Express track", points: prize(t.data.track, p.id) })),
  view: (t, you) => {
    const { track } = t.data, left = supply(t);
    const own = track[you]!, best = Math.max(...Object.values(track));
    const standing = own === 0 ? `You have not claimed an express route yet. If it stays that way you lose ${-NOTHING} points.`
      : own === best ? `You lead the express track with ${own}.` : `You are ${best - own} behind the leader on the express track.`;
    const trains = left === 0 ? "No express trains are left." : `${left} express train${left === 1 ? " is" : "s are"} left.`;
    return {
      status: t.phase === "playing" ? `${standing} ${trains}` : null,
      tallies: t.players.map((p) => ({ player: p.id, label: "Express track", value: track[p.id]! })),
      // An express lane lit after the supply ran out belongs to one player, unlike the rest of the line.
      marks: t.chart.lanes.filter((l) => isExpress(l) && t.lit[l.id] !== undefined && !t.data.built.includes(l.id)).map((l) => {
        const owner = t.lit[l.id]!;
        return { at: l.id, text: "Own", title: `${owner === you ? "Your" : `${t.player(owner).name}'s`} own route, not shared`, owner };
      }),
    };
  },
});

const signed = (n: number) => (n > 0 ? `+${n}` : String(n).replace("-", "−"));
const prizes = (n: number) => `${n} players: ${PRIZES[n]!.map(signed).join(", ")}`;

export const japan: Expansion = {
  id: "japan", name: "Japan", inspiredBy: "Map Collection 7: Japan",
  blurb: "Build the express line together: everyone may use it, but those who gave most to it are rewarded.",
  rules: [
    `Everyone has ${LANTERNS} trains. You are dealt 4 tickets and keep at least 2. Later you draw 3 and keep at least 1.`,
    `Express routes: ${chart.lanes.filter(isExpress).length} grey routes with a white band and a red stripe. You pay cards for one like any other route, but you place an express train from a shared supply of ${EXPRESS_TRAINS} instead of your own trains, and score no points for the route.`,
    "Shared by all: once anyone has claimed an express route, it joins its two cities for every player's tickets, as if it were their own.",
    "Express track: claiming an express route moves you up the track by the number of its spaces.",
    `At the end the track scores by rank, first to last. ${[5, 4, 3, 2].map(prizes).join(". ")}. Tied players all score the better rank, and the next rank is skipped.`,
    `A player who never claimed an express route loses ${-NOTHING} points instead.`,
    "When the express trains run out, the express routes still free become ordinary grey routes: they take your own trains, score as usual, belong to you alone and do not move you up the track.",
    `End: the last turns begin when a turn ends with a player on 2 or fewer trains and ${FEW} or fewer express trains left. Then everyone gets one more turn, including that player.`,
    "There is no bonus for the longest path.",
  ],
  players: { min: 2, max: 5 }, tuning: { lanterns: LANTERNS, setupOffer: 4, setupKeep: 2, pathPoints: 0 }, chart, twist,
};
