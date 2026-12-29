import type { Lane } from "../chart.ts";
import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { Choice, PlayerId } from "../types.ts";
import { completed, wantedLanes } from "./grand-ledger-kit.ts";

// The published die: two single-route faces, two double-route faces, a station (here: ticket) and a wild one.
type Kind = "single" | "double";
type Face = Kind | "ticket" | "wild";
const FACES: readonly Face[] = ["single", "single", "double", "double", "ticket", "wild"];
const KINDS: readonly Face[] = ["single", "double", "ticket", "wild"];
const DICE = 5;
/** Tokens of one kind a player may hold. */
const HELD = 3;
/** Unused dice for one token. */
const PRICE = 2;

type Tokens = Record<Kind, number>;
interface Storm {
  tokens: Record<PlayerId, Tokens>;
  /** This turn's roll. steps: rolled (may roll again), set (to be used), looking (at tickets drawn), storing (unused dice become tokens). */
  roll: {
    dice: Face[];
    step: "rolled" | "set" | "looking" | "storing";
    /** Kinds of which the player held as many as allowed when the turn began: no more of those this turn. */
    full: Kind[];
    /** Tickets drawn and not yet answered. Secret. */
    tickets: string[];
    /** Tokens still to take. */
    picks: number;
  } | null;
}
type Skies = Table<Storm>;

const none = (): Tokens => ({ single: 0, double: 0 });
const count = (dice: readonly Face[], face: Face) => dice.filter((f) => f === face).length;
/** On the map, whichever routes of a double are still free. */
const kindOf = (lane: Lane): Kind => (lane.side === undefined ? "single" : "double");
const list = (parts: string[]) => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`);
const describe = (dice: readonly Face[]) => list(KINDS.flatMap((f) => (count(dice, f) > 0 ? [`${count(dice, f)} ${f}`] : [])));
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

interface Bill { dice: number; held: number; fresh: number; left: number }
/** How a claim is paid: matching dice first, then tokens held, then tokens bought at once with dice that do not match. */
function billFor(t: Skies, p: PlayerState, lane: Lane): Bill | null {
  const { roll, tokens } = t.data;
  if (roll?.step !== "set") return null;
  const kind = kindOf(lane);
  const dice = Math.min(lane.length, count(roll.dice, kind) + count(roll.dice, "wild"));
  const held = Math.min(lane.length - dice, (tokens[p.id] ?? none())[kind]);
  const fresh = lane.length - dice - held;
  const bought = Math.floor((DICE - dice) / PRICE);
  if (fresh > (roll.full.includes(kind) ? 0 : bought)) return null;
  return { dice, held, fresh, left: bought - fresh };
}
const billText = (kind: Kind, b: Bill) =>
  list([...(b.dice > 0 ? [plural(b.dice, "die").replace("dies", "dice")] : []), ...(b.held + b.fresh > 0 ? [plural(b.held + b.fresh, `${kind} token`)] : [])]);

const roomFor = (t: Skies, p: PlayerState) => (["single", "double"] as const)
  .filter((k) => !t.data.roll!.full.includes(k) && t.data.tokens[p.id]![k] < HELD);

/** Goes on to the tokens, or puts the dice away if none can be taken and none put back. */
function store(t: Skies, p: PlayerState, picks: number): void {
  const { data } = t, mine = data.tokens[p.id]!;
  data.roll = { ...data.roll!, step: "storing", tickets: [], picks };
  if ((picks === 0 || roomFor(t, p).length === 0) && mine.single < HELD && mine.double < HELD) data.roll = null;
}

/** The kind of route a bot is short of. */
function aim(t: Skies, p: PlayerState, wanted: ReadonlySet<string>): Kind {
  const { dice } = t.data.roll!, tokens = t.data.tokens[p.id]!;
  const lanes = t.chart.lanes.filter((l) => (wanted.size > 0 ? wanted.has(l.id) : t.lit[l.id] === undefined && l.length >= 4 && l.length <= p.lanterns));
  const chance = (kind: Kind) => {
    const have = count(dice, kind) + count(dice, "wild") + tokens[kind];
    return Math.max(-9, ...lanes.filter((l) => kindOf(l) === kind).map((l) => (l.length <= have ? l.length : have - l.length)));
  };
  return chance("double") > chance("single") ? "double" : "single";
}

export const stormDice: Expansion = {
  id: "storm-dice", name: "Storm Dice", inspiredBy: "Dice Expansion",
  blurb: "Leave the cards alone: roll five dice and claim a route with them in the same turn.",
  rules: [
    "Nobody is dealt train cards. Each die has two sides with a single route, two with a double route, one with a ticket and one wild side, which counts as any of the others.",
    "On your turn, roll all five dice. You may then roll some or all of them again, once. Wild dice are always kept.",
    "Use the dice for one of these. Claim a single route: one single die for each of its spaces. Claim a double route, meaning either of two routes side by side: one double die for each space. Or draw tickets: one from the pile for each ticket die, and keep or put back each of them. Colours do not matter, and routes score as usual.",
    `Any ${PRICE} dice you do not use buy a token, single or double as you like. A token counts as one die of its kind, on the claim you are making or on a later turn. You can hold ${HELD} of each kind. If you start your turn with ${HELD} of a kind you cannot take more of it that turn. You may put tokens back at the end of your turn when you hold ${HELD} of a kind.`,
    "The train cards stay on the table. Instead of using the dice, even after rolling, you may draw cards, claim a route with cards or draw tickets in the usual way. Dice and cards cannot be mixed in one claim. The dice are much faster than cards.",
  ],
  players: { min: 2, max: 5 },
  tuning: { startingCards: 0 },
  twist: defineTwist<Storm>({
    setup: (t) => ({ tokens: Object.fromEntries(t.players.map((p) => [p.id, none()])), roll: null }),
    waiting: (t) => (t.data.roll && t.data.roll.step !== "set" ? [t.current.id] : []),
    choices(t, p): Choice[] {
      const { roll, tokens } = t.data;
      if (t.phase !== "playing" || t.current.id !== p.id) return [];
      if (!roll) return [{ id: "roll", label: "Roll the dice", detail: "Then claim a route, draw tickets or take tokens with them", endsTurn: false, worth: 3 }];
      const { dice } = roll, mine = tokens[p.id]!;
      const wild = count(dice, "wild"), stations = count(dice, "ticket");

      if (roll.step === "rolled") {
        const kinds = KINDS.filter((f) => f !== "wild" && dice.includes(f));
        const target = aim(t, p, wantedLanes(t, p.id));
        const group = `You rolled ${describe(dice)}`;
        return Array.from({ length: 2 ** kinds.length }, (_, mask) => kinds.filter((_, i) => mask & (1 << i))).reverse().map((kept): Choice => {
          const stay = dice.filter((f) => f === "wild" || kept.includes(f)), again = DICE - stay.length;
          return {
            id: `keep ${kept.join(" ")}`.trim(), group, endsTurn: false,
            label: again === 0 ? "Keep all five" : stay.length === 0 ? "Roll all five again" : `Keep ${describe(stay)}, roll ${again} again`,
            worth: kept.length === (kinds.includes(target) ? 1 : 0) && (kept.length === 0 || kept[0] === target) ? 2 : again === 0 ? 1 : 0,
          };
        });
      }
      if (roll.step === "looking") {
        const id = roll.tickets[0]!, c = t.commission(id), group = "You drew a ticket";
        const others = (c.options ?? []).filter((o) => o.to !== c.to).map((o) => ` or ${t.island(o.to).name}`).join("");
        return [
          { id: "accept", label: `Keep ${t.island(c.from).name} to ${t.island(c.to).name}${others}`, detail: `${c.value} points`, group, at: c.from, endsTurn: false, worth: c.value <= p.lanterns * 0.6 ? 1 : -1 },
          { id: "return", label: "Put it back", group, endsTurn: false, worth: 0 },
        ];
      }
      if (roll.step === "storing") {
        const wanted = wantedLanes(t, p.id), target = aim(t, p, wanted);
        const group = `Tokens: you hold ${mine.single} single and ${mine.double} double`;
        const take = roll.picks > 0 ? roomFor(t, p) : [];
        return [
          ...take.map((k): Choice => ({ id: `take ${k}`, label: `Take a ${k} token`, detail: `${roll.picks} to take`, group, endsTurn: false, worth: k === target ? 2 : 1 })),
          ...(["single", "double"] as const).filter((k) => mine[k] === HELD).map((k): Choice => ({ id: `drop ${k}`, label: `Put back a ${k} token`, detail: "So that you can take others on your next turn", group, endsTurn: false, worth: -1 })),
          { id: "done", label: take.length > 0 ? "Take no more" : "Finish", group, endsTurn: false, worth: 0 },
        ];
      }

      const group = `Your dice: ${describe(dice)}`;
      const wanted = wantedLanes(t, p.id);
      const useful = t.chart.lanes.some((l) => (wanted.size === 0 ? l.length >= 3 : wanted.has(l.id))
        && t.lit[l.id] === undefined && l.length <= p.lanterns && billFor(t, p, l));
      const idle = completed(t, p.id) === p.commissions.length && p.lanterns >= 14;
      const most = Math.min(stations + wild, t.pile.length);
      return [
        ...Array.from({ length: most }, (_, i): Choice => ({
          id: `draw ${i + 1}`, label: `Draw ${plural(i + 1, "ticket")}`, detail: "Keep or put back each one", group, endsTurn: true,
          worth: idle && i === most - 1 ? 5 + most / 10 : 0,
        })),
        ...(roomFor(t, p).length > 0 ? [{ id: "tokens", label: `Take up to ${Math.floor(DICE / PRICE)} tokens`, detail: "And claim nothing this turn", group, endsTurn: true, worth: useful ? 0 : 4.2 }] : []),
      ];
    },
    choose(t, p, id) {
      const { data } = t, [what, ...rest] = id.split(" ");
      const throwDie = () => FACES[Math.floor(t.random() * FACES.length)]!;
      if (what === "roll") {
        const mine = data.tokens[p.id]!;
        data.roll = {
          dice: Array.from({ length: DICE }, throwDie), step: "rolled", tickets: [], picks: 0,
          full: (["single", "double"] as const).filter((k) => mine[k] >= HELD),
        };
        return;
      }
      const roll = data.roll!, mine = data.tokens[p.id]!;
      switch (what) {
        case "keep":
          roll.dice = roll.dice.map((f) => (f === "wild" || rest.includes(f) ? f : throwDie()));
          roll.step = "set";
          t.note(p.id, `rolled ${describe(roll.dice)}`);
          return;
        case "draw":
          roll.tickets = t.pile.splice(0, Number(rest[0]));
          roll.picks = Math.floor((DICE - roll.tickets.length) / PRICE);
          roll.step = "looking";
          t.note(p.id, `drew ${plural(roll.tickets.length, "ticket")} with the dice`);
          return;
        case "accept":
        case "return": {
          const ticket = roll.tickets.shift()!;
          (what === "accept" ? p.commissions : t.pile).push(ticket);
          if (roll.tickets.length === 0) store(t, p, roll.picks);
          return;
        }
        case "tokens": store(t, p, Math.floor(DICE / PRICE)); return;
        case "take":
          mine[rest[0] as Kind]++;
          t.note(p.id, `took a ${rest[0]} token`);
          store(t, p, roll.picks - 1);
          return;
        case "drop":
          mine[rest[0] as Kind]--;
          store(t, p, roll.picks);
          return;
        case "done": data.roll = null;
      }
    },
    payments(t, p, lane, options) {
      const bill = billFor(t, p, lane);
      if (!bill) return options;
      return [...options, {
        cargo: "moon", cargoCount: 0, moonCount: 0, with: "dice", label: billText(kindOf(lane), bill),
        worth: 0.5 * lane.length + 0.5 * bill.left,
      }];
    },
    lit(t, p, lane, payment) {
      if (payment.with !== "dice") return;
      // The claim is on the map by now, but the bill depends only on dice and tokens.
      const bill = billFor(t, p, lane)!;
      t.data.tokens[p.id]![kindOf(lane)] -= bill.held;
      store(t, p, bill.left);
    },
    turnEnd(t) { t.data.roll = null; },
    view: (t) => ({
      tallies: t.players.flatMap((p) => {
        const { single, double } = t.data.tokens[p.id]!;
        return [
          ...(single + double > 0 ? [{ player: p.id, label: "tokens", value: `${single} single, ${double} double` }] : []),
          ...(t.data.roll && t.current.id === p.id ? [{ player: p.id, label: "dice", value: describe(t.data.roll.dice) }] : []),
        ];
      }),
    }),
  }),
};
