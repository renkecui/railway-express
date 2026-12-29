import type { Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, LANE_POINTS, type Expansion, type Table } from "../expansion.ts";
import type { PlayerId } from "../types.ts";

const chart = chartFrom({
  places: {
    wakkanai: "Wakkanai @ 764,52",
    asahikawa: "Asahikawa @ 868,95",
    sapporo: "Sapporo @ 776,139",
    kushiro: "Kushiro @ 945,170",
    obihiro: "Obihiro @ 862,197",
    hakodate: "Hakodate @ 705,200 port",
    aomori: "Aomori @ 742,285",
    akita: "Akita @ 648,325",
    morioka: "Morioka @ 795,365",
    sendai: "Sendai @ 795,455",
    niigata: "Niigata @ 560,335 port",
    fukushima: "Fukushima @ 695,430",
    choshi: "Chōshi @ 800,552",
    tokyo: "Tōkyō @ 695,520 port",
    nagano: "Nagano @ 575,425",
    kanazawa: "Kanazawa @ 455,335",
    shizuoka: "Shizuoka @ 595,540",
    nagoya: "Nagoya @ 495,495",
    kyoto: "Kyōto @ 400,410",
    osaka: "Ōsaka @ 390,500 port",
    shingu: "Shingū @ 445,590",
    tottori: "Tottori @ 330,340",
    matsue: "Matsue @ 220,325",
    okayama: "Okayama @ 285,430",
    hiroshima: "Hiroshima @ 180,415",
    takamatsu: "Takamatsu @ 301,519",
    kochi: "Kōchi @ 259,596",
    matsuyama: "Matsuyama @ 214,505",
    fukuoka: "Fukuoka @ 75,420",
    nagasaki: "Nagasaki @ 47,540 port",
    kumamoto: "Kumamoto @ 127,502",
    kagoshima: "Kagoshima @ 118,600",
  },
  lanes: [
    "kagoshima kumamoto 2 open express", "kumamoto fukuoka 2 open express", "fukuoka hiroshima 2 plum express",
    "hiroshima okayama 2 open express", "okayama osaka 3 open express", "osaka kyoto 1 azure express",
    "kyoto nagoya 3 amber express", "nagoya shizuoka 2 pearl express", "shizuoka tokyo 2 open express",
    "tokyo fukushima 1 pearl express", "fukushima sendai 2 azure express", "sendai morioka 1 plum express",
    "morioka aomori 2 pearl express", "aomori hakodate 2 plum express", "kumamoto matsuyama 1 kelp",
    "kushiro obihiro 1 pearl", "kochi takamatsu 1 open", "sapporo wakkanai 1 plum",
    "matsuyama takamatsu 1 coral", "kumamoto nagasaki 1 pearl", "akita niigata 1 open",
    "akita niigata 1 pearl", "okayama takamatsu 1 kelp", "osaka takamatsu 1 amber",
    "nagano niigata 1 amber", "nagano niigata 1 open", "kagoshima nagasaki 2 open",
    "kanazawa kyoto 2 plum", "kanazawa kyoto 2 coral", "hakodate sapporo 2 kelp",
    "hiroshima matsuyama 2 open", "choshi sendai 2 pearl shoal", "hiroshima matsue 2 open shoal",
    "kyoto tottori 2 pearl", "kyoto tottori 2 open", "okayama tottori 2 open",
    "kochi matsuyama 2 azure", "hiroshima kumamoto 2 amber", "asahikawa sapporo 2 open",
    "akita aomori 2 amber shoal", "asahikawa obihiro 2 open", "obihiro sapporo 2 amber shoal",
    "kanazawa niigata 2 plum", "kanazawa niigata 2 azure shoal", "nagoya osaka 2 plum",
    "osaka shingu 2 pearl", "nagano nagoya 2 azure", "nagano nagoya 2 open",
    "nagoya shingu 2 open shoal", "asahikawa kushiro 2 coral shoal", "choshi tokyo 2 azure",
    "matsue tottori 2 open", "asahikawa wakkanai 3 azure", "akita fukushima 3 coral",
    "akita fukushima 3 kelp", "nagano shizuoka 3 open shoal", "sendai tokyo 3 coral",
    "fukushima morioka 3 amber shoal", "fukushima nagano 3 open", "fukuoka nagasaki 3 open",
    "matsue okayama 3 open shoal", "kanazawa tottori 3 pearl", "kanazawa tottori 3 open",
    "kagoshima matsuyama 3 plum shoal", "akita hakodate 4 azure", "kagoshima kochi 4 coral shoal",
    "aomori sapporo 3 azure shoal", "kanazawa nagano 5 kelp", "shingu shizuoka 5 kelp",
    "hakodate wakkanai 5 open", "fukuoka matsue 4 open", "kochi shingu 5 amber",
  ],
  trips: [
    "niigata shingu", "kanazawa nagoya", "niigata osaka", "kyoto nagano", "kumamoto nagoya",
    "aomori obihiro", "shingu tokyo", "matsuyama shizuoka", "fukuoka tottori", "niigata sapporo",
    "fukushima kanazawa", "akita takamatsu", "akita okayama", "aomori shingu", "nagasaki shizuoka",
    "fukushima takamatsu", "aomori osaka", "akita matsuyama", "fukushima tottori", "hakodate shizuoka",
    "kanazawa obihiro", "matsue tokyo", "nagoya obihiro", "kagoshima tokyo", "sapporo tottori",
    "choshi nagasaki", "matsuyama morioka", "kumamoto sendai", "choshi hiroshima", "hakodate kumamoto",
    "matsue sendai", "takamatsu wakkanai", "asahikawa kochi", "fukuoka morioka", "kushiro okayama",
    "kochi kushiro", "hiroshima wakkanai", "kagoshima sapporo", "asahikawa fukuoka",
  ],
});

/** What each rank on the express track scores, by number of players, as published. */
const PRIZES: Record<number, readonly number[]> = { 2: [10, -10], 3: [15, 5, -10], 4: [20, 10, 0, -10], 5: [25, 15, 5, -5, -10] };
/** For a player who never lit an express lane. */
const NOTHING = -20;
/** As published. */
const LANTERNS = 20;

interface Express { track: Record<PlayerId, number> }
type T = Table<Express>;

const isExpress = (lane: Lane) => lane.tags?.includes("express") ?? false;
const litExpress = (t: T) => t.chart.lanes.filter((l) => isExpress(l) && t.lit[l.id] !== undefined);

/** Tied players share the better rank, and the ranks after it stay empty. */
function prize(track: Record<PlayerId, number>, player: PlayerId): number {
  const own = track[player]!;
  if (own === 0) return NOTHING;
  return PRIZES[Object.keys(track).length]![Object.values(track).filter((n) => n > own).length]!;
}

const twist = defineTwist<Express>({
  setup: (t) => ({ track: Object.fromEntries(t.players.map((p) => [p.id, 0])) }),
  lanterns: (_t, _p, lane, lanterns) => (isExpress(lane) ? 0 : lanterns),
  points: (_t, _p, lane, _payment, points) => (isExpress(lane) ? 0 : points),
  payments(t, p, lane, options) {
    if (!isExpress(lane)) return options;
    const { track } = t.data;
    const climb = prize({ ...track, [p.id]: track[p.id]! + lane.length }, p.id) - prize(track, p.id);
    // Bots count the usual points of a lane, which this one does not score. Saved lanterns and later ranks are worth something.
    const worth = -LANE_POINTS[lane.length]! + 0.5 * climb + 1.4 * lane.length;
    return options.map((o) => ({ ...o, worth: (o.worth ?? 0) + worth }));
  },
  lit(t, p, lane) {
    if (!isExpress(lane)) return;
    t.data.track[p.id]! += lane.length;
    t.note(p.id, `moved up ${lane.length} on the express track, to ${t.data.track[p.id]}`);
  },
  shared: (t, player) => litExpress(t).filter((l) => t.lit[l.id] !== player).map((l) => l.id),
  final: (t) => t.players.map((p) => ({ player: p.id, label: "Express track", points: prize(t.data.track, p.id) })),
  view: (t, you) => {
    const { track } = t.data;
    const own = track[you]!, best = Math.max(...Object.values(track));
    return {
      status: t.phase !== "playing" ? null
        : own === 0 ? `You have not lit an express lane yet. If it stays that way you lose ${-NOTHING} points.`
        : own === best ? `You lead the express track with ${own}.` : `You are ${best - own} behind the leader on the express track.`,
      tallies: t.players.map((p) => ({ player: p.id, label: "Express track", value: track[p.id]! })),
      marks: litExpress(t).map((l) => ({ at: l.id, text: "all", title: `Express lane, lit by ${t.lit[l.id] === you ? "you" : t.player(t.lit[l.id]!).name}. It joins places for every player` })),
    };
  },
});

const signed = (n: number) => (n > 0 ? `+${n}` : String(n).replace("-", "−"));
const prizes = (n: number) => `${n} players: ${PRIZES[n]!.map(signed).join(", ")}`;

export const japan: Expansion = {
  id: "japan", name: "Japan", inspiredBy: "Map Collection 7: Japan",
  blurb: "Build the express line together: everyone may use it, but those who gave most to it are rewarded.",
  rules: [
    "Express lanes: 14 lanes form one long line from Kagoshima to Hakodate. You pay cards for one like any other lane, but it uses none of your lanterns and scores no lane points.",
    "Shared by all: once anyone has lit an express lane, it joins its two places for every player's commissions, as if it were their own.",
    "Express track: lighting an express lane moves you up the track by the lane's length.",
    `At the end the track scores by rank, first to last. ${[5, 4, 3, 2].map(prizes).join(". ")}. Tied players all score the better rank, and the next rank is skipped.`,
    `A player who never lit an express lane loses ${-NOTHING} points instead.`,
    `Everyone starts with ${LANTERNS} lanterns. There is no bonus for the longest path.`,
  ],
  players: { min: 2, max: 5 }, tuning: { lanterns: LANTERNS, pathPoints: 0 }, chart, twist,
};
