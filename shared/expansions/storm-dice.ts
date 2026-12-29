import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { Lane } from "../chart.ts";
import type { Choice, PaymentOption, PlayerId } from "../types.ts";

type Face = "one" | "two" | "moon" | "blank";
const FACES: readonly Face[] = ["one", "two", "moon", "blank", "blank", "blank"];
const DICE = 5;
/** Flames lost to the wind. Without this, bots that cast beat bots that draw by a wide margin. */
const WIND = 2;

interface Storm {
  /** Each player's kept cast. fresh: thrown this turn, so it cannot be used up by the end of it. */
  casts: Record<PlayerId, { dice: Face[]; fresh: boolean }>;
  /** Who may still throw again. */
  deciding: PlayerId | null;
}

const flames = (dice: readonly Face[]) => dice.reduce((sum, f) => sum + (f === "two" ? 2 : f === "one" ? 1 : 0), 0);
const moons = (dice: readonly Face[]) => dice.filter((f) => f === "moon").length;
/** What a cast pays for: a moon helps only on lanes of any one cargo. */
const power = (dice: readonly Face[], lane: Lane) => flames(dice) + (lane.cargo === null ? moons(dice) : 0) - WIND;

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const describe = (dice: readonly Face[]) => `${plural(flames(dice), "flame")} and ${plural(moons(dice), "moon")}`;

/** The fewest cards that would light the lane now, which other rules may have changed. */
const costOf = (lane: Lane, options: readonly PaymentOption[]) =>
  (options.length > 0 ? Math.min(...options.map((o) => o.cargoCount + o.moonCount)) : lane.length);
/** The last turns have begun: a cast could never be used. */
const ending = (t: Table<Storm>) => t.players.some((p) => p.lanterns <= t.tuning.endLanterns);

/** With few cards a cast is worth about as much as a draw. Not twice running, or the dice would never be used. */
function throwWorth(t: Table<Storm>, p: PlayerState): number {
  if (t.data.casts[p.id]) return 0;
  const cards = Object.values(p.hand).reduce((a, b) => a + b, 0);
  return cards <= 3 && p.lanterns >= 6 ? 4.2 : 2;
}

export const stormDice: Expansion = {
  id: "storm-dice", name: "Storm Dice", inspiredBy: "Dice Expansion",
  blurb: "Instead of drawing cards, cast five dice and light a lane with whatever the storm gives you.",
  rules: [
    "Each die has one side with 1 flame, one with 2 flames, one with a moon and three blanks.",
    "As your whole turn you may cast all five dice. You may then cast again once: only the blanks, or all five. The result stays in front of you, for everyone to see, until the end of your next turn.",
    `On that next turn you may light one lane with the dice alone, paying no cards. The wind blows out ${WIND} flames, and the rest must be at least as many as the cards the lane costs. On a lane that takes any one cargo, each moon counts as 1 flame too. Dice and cards cannot be mixed, flames left over are lost, and the lane scores as usual.`,
    "You cannot cast once somebody is down to the last lanterns, because there would be no turn left to use the dice.",
  ],
  players: { min: 2, max: 5 },
  twist: defineTwist<Storm>({
    setup: () => ({ casts: {}, deciding: null }),
    waiting: (t) => (t.data.deciding ? [t.data.deciding] : []),
    choices(t, p): Choice[] {
      const { deciding, casts } = t.data;
      if (deciding) {
        if (deciding !== p.id) return [];
        const { dice } = casts[p.id]!;
        const blanks = dice.filter((f) => f === "blank").length;
        const group = `Your cast: ${describe(dice)}, ${plural(blanks, "blank")}`;
        return [
          { id: "keep", label: "Keep this cast", group, endsTurn: true, worth: blanks === 0 ? 2 : 0 },
          ...(blanks > 0 ? [{ id: "blanks", label: `Cast ${blanks === 1 ? "the blank" : `the ${blanks} blanks`} again`, group, endsTurn: true, worth: 1 }] : []),
          { id: "all", label: "Cast all five again", group, endsTurn: true, worth: -1 },
        ];
      }
      if (t.phase !== "playing" || t.current.id !== p.id || ending(t)) return [];
      return [{
        id: "cast", label: "Cast the storm dice", detail: "The result can light a lane on your next turn, without cards.",
        endsTurn: true, worth: throwWorth(t, p),
      }];
    },
    choose(t, p, id) {
      const cast = () => FACES[Math.floor(t.random() * FACES.length)]!;
      if (id === "cast") {
        t.data.casts[p.id] = { dice: Array.from({ length: DICE }, cast), fresh: true };
        t.data.deciding = p.id;
        return;
      }
      const mine = t.data.casts[p.id]!;
      if (id !== "keep") mine.dice = mine.dice.map((f) => (id === "all" || f === "blank" ? cast() : f));
      t.data.deciding = null;
      t.note(p.id, `cast ${describe(mine.dice)}`);
    },
    payments(t, p, lane, options) {
      const mine = t.data.casts[p.id];
      if (!mine || mine.fresh) return options;
      const cost = costOf(lane, options);
      if (power(mine.dice, lane) < cost) return options;
      return [...options, { cargo: "moon", cargoCount: 0, moonCount: 0, with: "dice", label: "Storm dice, no cards", worth: 0.8 * cost }];
    },
    turnEnd(t, p) {
      const mine = t.data.casts[p.id];
      if (mine?.fresh) mine.fresh = false;
      else delete t.data.casts[p.id];
    },
    view: (t) => ({
      tallies: Object.entries(t.data.casts).map(([player, { dice }]) => ({ player, label: "dice", value: describe(dice) })),
    }),
  }),
};
