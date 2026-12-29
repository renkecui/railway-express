import { CARGOES, type Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { Card, Choice, PlayerId } from "../types.ts";
import { lanternsLeft } from "./grand-ledger-kit.ts";

const chart = chartFrom({
  places: {
    // Under the roof
    trunk: "Old Trunk @ 438,122",
    skylight: "Skylight @ 590,55",
    attic: "Attic @ 590,152",
    railway: "Train Set @ 742,122 port",
    // Upstairs
    bunks: "Bunk Beds @ 312,232",
    bath: "Bathtub @ 440,268",
    landing: "Landing @ 566,254",
    bed: "Big Bed @ 690,232",
    sewing: "Sewing Box @ 806,282",
    balcony: "Balcony @ 920,196",
    // Downstairs
    laundry: "Laundry @ 300,372",
    kitchen: "Kitchen @ 418,420 port",
    stairs: "Stair Cubby @ 548,366",
    hall: "Hall @ 580,476",
    sofa: "Sofa @ 696,390",
    piano: "Piano @ 806,428",
    window: "Window Seat @ 924,352",
    // The garden
    treehouse: "Treehouse @ 118,110 port",
    swing: "Swing @ 200,232",
    line: "Clothesline @ 66,270",
    pond: "Frog Pond @ 84,404",
    shed: "Shed @ 196,462",
    hutch: "Rabbit Hutch @ 84,570",
    beans: "Bean Rows @ 236,590",
    step: "Back Step @ 376,560",
    door: "Front Door @ 512,592 port",
    letterbox: "Letterbox @ 664,590",
    sandpit: "Sandpit @ 794,572",
    bikes: "Bike Rack @ 926,548 port",
  },
  lanes: [
    // Under the roof
    "trunk skylight 4 open",
    "trunk attic 4 open shoal",
    "skylight attic 2 plum",
    "skylight railway 4 kelp",
    "attic railway 4 amber shoal",
    "trunk bunks 3 coral",
    "trunk bath 3 pearl family",
    "attic landing 2 coral",
    "attic landing 2 open",
    "attic bed 2 azure shoal",
    "railway bed 2 open",
    "railway sewing 4 open",
    "railway balcony 5 pearl",
    "trunk landing 3 open shoal",
    // Upstairs
    "bunks bath 3 kelp shoal",
    "bath landing 3 amber",
    "bath landing 3 open",
    "landing bed 2 pearl",
    "landing bed 2 kelp",
    "bed sewing 2 coral",
    "sewing balcony 2 open shoal",
    "treehouse trunk 6 amber",
    "treehouse bunks 5 plum",
    // Between floors
    "bunks laundry 3 azure family",
    "bath laundry 3 plum",
    "bath kitchen 3 open",
    "bath stairs 3 azure shoal",
    "landing stairs 2 amber family",
    "bed stairs 4 plum",
    "bed sofa 3 amber family",
    "sewing sofa 3 pearl",
    "sewing piano 3 azure",
    "sewing window 2 kelp",
    "balcony window 3 coral family",
    // Downstairs
    "laundry kitchen 2 open",
    "laundry kitchen 2 coral",
    "kitchen stairs 3 kelp family",
    "kitchen stairs 3 open",
    "kitchen hall 4 coral",
    "stairs hall 2 open",
    "stairs sofa 3 coral shoal",
    "hall sofa 3 azure",
    "sofa piano 3 kelp",
    "sofa piano 3 open",
    "piano window 3 plum family",
    // The garden
    "treehouse swing 3 azure family",
    "treehouse line 4 open",
    "swing line 3 open",
    "swing bunks 2 coral",
    "swing laundry 4 open",
    "swing pond 4 open shoal",
    "line pond 3 open",
    "pond shed 3 plum family",
    "pond hutch 4 open",
    "shed laundry 3 pearl",
    "shed hutch 3 coral",
    "shed beans 3 azure",
    "hutch beans 4 amber",
    "shed step 5 open",
    "beans step 3 open",
    "step kitchen 3 plum shoal",
    "step kitchen 3 azure",
    "step door 3 pearl family",
    "hall door 3 open",
    "hall door 3 amber",
    "hall letterbox 3 kelp",
    "door letterbox 4 plum family",
    "sofa letterbox 5 pearl",
    "letterbox sandpit 3 azure family",
    "piano sandpit 3 open",
    "piano sandpit 3 amber",
    "piano bikes 3 pearl shoal",
    "sandpit bikes 3 open",
    "window bikes 4 kelp",
  ],
  trips: [
    "trunk bed", "bunks kitchen", "landing kitchen", "skylight sewing", "bath sofa", "swing shed",
    "laundry hall", "stairs letterbox", "sofa window", "kitchen shed", "sewing bikes", "step letterbox",
    "attic sofa", "line laundry", "hutch step", "balcony sofa", "bunks stairs", "bed piano",
    "treehouse kitchen", "pond bath", "trunk hall", "skylight door", "railway letterbox", "balcony sandpit",
    "beans hall", "swing landing", "laundry sofa", "attic step", "bath piano",
    "treehouse sofa", "line landing", "hutch stairs", "railway kitchen", "shed piano", "trunk bikes",
    "pond bed", "treehouse sandpit", "hutch balcony", "line railway", "beans window",
  ],
});

/** Players who have joined a family lane, by lane id. The owner is not listed. */
interface Joined { sharers: Record<string, PlayerId[]> }

const isFamily = (lane: Lane) => lane.tags?.includes("family") ?? false;

/** The one card that joining costs: the lane's cargo if the player has it, otherwise moonlight. */
function fare(t: Table<Joined>, p: PlayerState, lane: Lane): Card | null {
  const cargo = lane.cargo ?? CARGOES.reduce((a, b) => (p.hand[b] > p.hand[a] ? b : a));
  return p.hand[cargo] > 0 ? cargo : p.hand.moon > 0 ? "moon" : null;
}

const sharersOf = (t: Table<Joined>, lane: string) => t.data.sharers[lane] ?? [];

/** What joining is worth: lanterns saved on the way to the player's commissions, less the turn, the card and the lantern. */
function worthOf(t: Table<Joined>, p: PlayerState, lane: Lane): number {
  let worth = -2.5;
  for (const id of p.commissions) {
    const { from, to, value } = t.commission(id);
    const before = lanternsLeft(t, p.id, from, to);
    if (before === 0) continue;
    const after = lanternsLeft(t, p.id, from, to, [[lane.from, lane.to]]);
    if (after === 0) worth += 2 * value;
    else if (after <= p.lanterns - 1) worth += before > p.lanterns ? value : 1.7 * (before - after);
  }
  return worth;
}

const names = (all: string[]) => (all.length < 2 ? all.join("") : `${all.slice(0, -1).join(", ")} and ${all.at(-1)}`);

const twist = defineTwist<Joined>({
  setup: () => ({ sharers: {} }),
  choices(t, p) {
    if (t.phase !== "playing" || t.current.id !== p.id || p.lanterns < 1) return [];
    return t.chart.lanes
      .filter((l) => isFamily(l) && t.lit[l.id] !== undefined && t.lit[l.id] !== p.id
        && !sharersOf(t, l.id).includes(p.id) && sharersOf(t, l.id).length < l.length - 1
        && !t.joined(p.id, l.from, l.to))
      .flatMap((l): Choice[] => {
        const card = fare(t, p, l);
        if (!card) return [];
        const room = l.length - 1 - sharersOf(t, l.id).length;
        return [{
          id: l.id, label: `Join ${t.island(l.from).name} to ${t.island(l.to).name}`,
          detail: `Costs 1 ${card === "moon" ? "moonlight" : card} and 1 lantern. Room for ${room} more.`,
          group: "Join a family lane", at: l.id, endsTurn: true, worth: worthOf(t, p, l),
        }];
      })
      .sort((a, b) => b.worth - a.worth);
  },
  choose(t, p, id) {
    const lane = t.lane(id);
    t.spend(p, fare(t, p, lane)!, 1);
    p.lanterns -= 1;
    (t.data.sharers[id] ??= []).push(p.id);
    t.note(p.id, `joined the family lane from ${t.island(lane.from).name} to ${t.island(lane.to).name}`);
  },
  shared: (t, player) => Object.keys(t.data.sharers).filter((id) => sharersOf(t, id).includes(player)),
  view: (t, you) => ({
    marks: Object.entries(t.data.sharers).map(([at, who]) => ({
      at, text: who.includes(you) ? "you" : `+${who.length}`,
      title: `Family lane, also used by ${names(who.map((id) => (id === you ? "you" : t.player(id).name)))}`,
      ...(who.includes(you) && { owner: you }),
    })),
  }),
});

export const stayAtHome: Expansion = {
  id: "stay-at-home", name: "The Long Rainy Day", inspiredBy: "Stay at Home",
  blurb: "One big house, from the skylight to the rabbit hutch, with family lanes that several players can use.",
  rules: [
    "Family lanes are drawn with a double stitch. Lighting one works as usual: you pay for it, place your lanterns, score it and own it.",
    "A family lane has as many spaces as its length. The owner takes one. While there is room, you may join a family lane that somebody else has lit. Joining takes your whole turn and costs one card and one lantern: the card is the lane's cargo if you have it, otherwise moonlight.",
    "A lane you have joined counts as yours for commissions, but not for the longest path. It scores no lane points for you, and its owner loses nothing. You are not offered a lane between two places you have already joined.",
  ],
  players: { min: 2, max: 4 }, chart, twist,
};
