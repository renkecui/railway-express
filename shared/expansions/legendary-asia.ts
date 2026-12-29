/** Cloud Passes: mountain lanes that swallow lanterns and pay for them. */
import type { Chart, Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, type Expansion } from "../expansion.ts";

const chart: Chart = chartFrom({
  places: {
    leh: "Leh @ 54,178 port",
    kathmandu: "Kathmandu @ 114,287",
    lhasa: "Lhasa @ 236,267",
    kolkata: "Kolkata @ 146,407",
    golmud: "Golmud @ 254,144",
    hami: "Hami @ 171,52",
    irkutsk: "Irkutsk @ 406,52",
    ulaanbaatar: "Ulaanbaatar @ 520,98",
    harbin: "Harbin @ 769,52 port",
    vladivostok: "Vladivostok @ 890,78",
    tokyo: "Tokyo @ 952,185 port",
    kagoshima: "Kagoshima @ 869,278",
    seoul: "Seoul @ 805,171",
    beijing: "Beijing @ 656,74",
    xining: "Xining @ 375,172",
    chengdu: "Chengdu @ 479,239",
    wuhan: "Wuhan @ 594,193",
    shanghai: "Shanghai @ 706,246",
    guangzhou: "Guangzhou @ 653,344 port",
    taipei: "Taipei @ 766,352",
    kunming: "Kunming @ 385,332",
    hanoi: "Hanoi @ 510,364",
    mandalay: "Mandalay @ 268,387",
    yangon: "Yangon @ 258,510",
    bangkok: "Bangkok @ 370,457",
    saigon: "Saigon @ 493,475",
    manila: "Manila @ 711,462",
    brunei: "Brunei @ 618,544",
    singapore: "Singapore @ 383,581 port",
    jakarta: "Jakarta @ 506,598",
    makassar: "Makassar @ 735,584",
  },
  lanes: [
    "mandalay yangon 3 pearl", "taipei manila 2 open shoal", "kathmandu lhasa 2 pearl pass", "kolkata mandalay 2 open pass",
    "brunei makassar 2 amber shoal", "vladivostok tokyo 3 pearl shoal", "saigon jakarta 3 open shoal", "hanoi saigon 2 plum",
    "hanoi saigon 2 open", "mandalay bangkok 3 open", "xining chengdu 2 open pass", "harbin vladivostok 3 open",
    "chengdu wuhan 2 open", "chengdu wuhan 2 amber", "golmud hami 3 amber", "yangon bangkok 3 kelp",
    "irkutsk xining 3 kelp", "shanghai guangzhou 3 plum", "shanghai guangzhou 3 open", "irkutsk ulaanbaatar 3 amber",
    "manila brunei 2 open shoal", "guangzhou taipei 3 amber shoal", "kagoshima taipei 2 open shoal", "chengdu hanoi 2 azure",
    "chengdu hanoi 2 open", "singapore jakarta 2 plum shoal", "kathmandu kolkata 3 open pass", "seoul shanghai 2 kelp",
    "lhasa golmud 3 plum pass", "harbin seoul 3 open", "ulaanbaatar beijing 3 pearl", "beijing wuhan 2 plum",
    "brunei jakarta 3 open shoal", "manila makassar 2 open shoal", "leh kathmandu 3 plum pass", "harbin beijing 2 kelp",
    "ulaanbaatar wuhan 3 open", "tokyo kagoshima 3 amber shoal", "kagoshima seoul 3 azure", "guangzhou manila 3 pearl",
    "bangkok singapore 3 pearl", "kunming bangkok 3 azure", "kunming bangkok 3 coral", "vladivostok seoul 3 open",
    "shanghai taipei 3 open", "kunming mandalay 3 azure pass", "kunming hanoi 3 amber", "kunming hanoi 3 kelp",
    "yangon singapore 3 azure", "tokyo seoul 3 plum", "kolkata yangon 3 coral", "saigon singapore 3 amber shoal",
    "ulaanbaatar chengdu 3 open", "ulaanbaatar chengdu 3 plum", "xining kunming 4 plum pass", "lhasa kunming 3 open pass",
    "kagoshima shanghai 4 pearl", "lhasa kolkata 4 kelp pass", "ulaanbaatar xining 3 open", "leh hami 3 kelp",
    "wuhan hanoi 4 coral", "wuhan hanoi 4 azure", "golmud irkutsk 4 pearl", "seoul beijing 4 open",
    "guangzhou brunei 4 open", "guangzhou brunei 4 kelp", "guangzhou saigon 4 open", "guangzhou saigon 4 coral",
    "kathmandu golmud 4 coral pass", "leh golmud 5 azure pass", "jakarta makassar 5 coral shoal", "hami irkutsk 5 coral",
  ],
  trips: [
    "xining kunming", "wuhan hanoi", "chengdu saigon", "kathmandu golmud", "taipei makassar", "bangkok jakarta",
    "hami irkutsk", "vladivostok kagoshima", "harbin tokyo", "lhasa mandalay", "ulaanbaatar seoul", "guangzhou singapore",
    "shanghai brunei", "harbin taipei", "mandalay saigon", "kathmandu irkutsk", "hami xining", "leh yangon",
    "tokyo brunei", "golmud bangkok", "kolkata chengdu", "yangon makassar", "vladivostok manila", "wuhan guangzhou",
    "lhasa ulaanbaatar", "beijing manila", "beijing jakarta", "shanghai kunming", "tokyo hanoi", "leh chengdu",
    "seoul kunming", "irkutsk guangzhou", "vladivostok singapore", "lhasa makassar", "kolkata kagoshima", "hami shanghai",
    "leh seoul", "kathmandu kagoshima",
  ],
});

const POINTS_PER_LOST_LANTERN = 2;
const EXPLORER_POINTS = 10;

/** Lanterns lost on the way over: 1 on a pass of up to 3 lanterns, 2 on a longer one. The theme draws one peak for each. */
export const crossings = (lane: Pick<Lane, "length" | "tags">) => (lane.tags?.includes("pass") ? (lane.length <= 3 ? 1 : 2) : 0);
const lanterns = (n: number) => `${n} lantern${n === 1 ? "" : "s"}`;

const twist = defineTwist<Record<string, number>>({
  setup: (t) => Object.fromEntries(t.players.map((p) => [p.id, 0])),
  lanterns: (_t, _p, lane, count) => count + crossings(lane),
  points: (_t, _p, lane, _payment, points) => points + crossings(lane) * POINTS_PER_LOST_LANTERN,
  payments(_t, _p, lane, options) {
    const lost = crossings(lane);
    if (lost === 0) return options;
    const label = `and lose ${lanterns(lost)} for ${lost * POINTS_PER_LOST_LANTERN} points`;
    // A lost lantern scores 2, but would have been worth about 1.3 on a lane.
    return options.map((o) => ({ ...o, label: o.label ? `${o.label}, ${label}` : label, worth: (o.worth ?? 0) + 0.7 * lost }));
  },
  lit(t, p, lane) {
    const lost = crossings(lane);
    if (lost === 0) return;
    t.data[p.id] = (t.data[p.id] ?? 0) + lost;
    t.note(p.id, `lost ${lanterns(lost)} in the mountains for ${lost * POINTS_PER_LOST_LANTERN} points`);
  },
  final(t) {
    const sizes = t.players.map((p) => Math.max(0, ...t.groups(p.id).map((g) => g.size)));
    const widest = Math.max(...sizes);
    return t.players.map((p, i) => ({ player: p.id, label: "Most places joined", points: widest > 0 && sizes[i] === widest ? EXPLORER_POINTS : 0 }));
  },
  view: (t) => ({
    tallies: t.players.flatMap((p) => [
      { player: p.id, label: "Joined", value: Math.max(0, ...t.groups(p.id).map((g) => g.size)) },
      { player: p.id, label: "Lost in the mountains", value: t.data[p.id] ?? 0 },
    ]),
  }),
});

export const legendaryAsia: Expansion = {
  id: "legendary-asia", name: "Cloud Passes", inspiredBy: "Map Collection 1: Legendary Asia",
  blurb: "High passes swallow extra lanterns, and every lantern lost scores.",
  rules: [
    "Lanes marked with peaks are passes. Lighting one uses up lanterns from your supply beyond the lane's length: 1 more on a pass of up to 3 lanterns, 2 more on a longer one. You pay cards for the length only.",
    "Every lantern lost this way scores 2 points at once, on top of the lane's own points. You need enough lanterns for the lane and the loss together.",
    "Passes empty your supply sooner, so they also bring the end of the game nearer.",
    "There is no bonus for the longest path. Instead, the player with the most places joined in one network scores 10 points. All tied players score.",
  ],
  players: { min: 2, max: 5 }, tuning: { pathPoints: 0 }, chart, twist,
};
