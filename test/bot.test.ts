import { describe, expect, it } from "vitest";
import { chooseAction } from "../shared/bot.ts";
import { LANES } from "../shared/chart.ts";
import { applyAction, createGame, viewFor, waitingOn } from "../shared/game.ts";
import type { GameState } from "../shared/game.ts";
import type { Action, GameView } from "../shared/types.ts";

const GAMES_PER_SIZE = 60;
const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);

function freeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(freeze);
  }
  return value;
}

function legalActions(v: GameView): Action[] {
  const { legal } = v;
  return [
    ...legal.sweep.map((card): Action => ({ type: "sweep", card })),
    ...(legal.blind ? [{ type: "blind" } as const] : []),
    ...(legal.commissions ? [{ type: "commissions" } as const] : []),
    ...(legal.pass ? [{ type: "pass" } as const] : []),
    ...Object.entries(legal.light).flatMap(([lane, pays]) => pays.map(({ cargo }): Action => ({ type: "light", lane, cargo }))),
  ];
}

function checkInvariants(s: GameState): void {
  const inHands = sum(s.players.map((p) => sum(Object.values(p.hand))));
  expect(inHands + s.deck.length + s.discards.length + s.market.length).toBe(96);
  expect(s.pile.length + sum(s.players.map((p) => p.commissions.length + (p.offer?.length ?? 0)))).toBe(38);
  for (const p of s.players) {
    const placed = sum(LANES.filter((l) => s.lit[l.id] === p.id).map((l) => l.length));
    expect(p.lanterns + placed).toBe(30);
    expect(Math.min(p.lanterns, ...Object.values(p.hand))).toBeGreaterThanOrEqual(0);
  }
}

describe("bot games", () => {
  it.each([2, 3, 4, 5])("%i bots always finish a fair game", { timeout: 120_000 }, (n) => {
    const players = Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Bot ${i}` }));
    let joined = 0;
    let total = 0;
    for (let seed = 0; seed < GAMES_PER_SIZE; seed++) {
      let s = freeze(createGame(players, seed * 1000 + n)); // frozen: any mutation throws
      for (let moves = 0; waitingOn(s).length > 0; moves++) {
        expect(moves).toBeLessThan(1000);
        const player = waitingOn(s)[0]!;
        const view = freeze(viewFor(s, player));
        const options = legalActions(view);
        expect(options.length > 0 || view.offer !== null).toBe(true);
        // Trying every option on every move is slow, so do it on a sample.
        if (moves % 7 === seed % 7) for (const option of options) expect(applyAction(s, player, option)).toMatchObject({ ok: true });
        const action = chooseAction(view);
        const result = applyAction(s, player, action);
        if (!result.ok) throw new Error(`${result.error} ${JSON.stringify(action)}`);
        s = freeze(result.state);
        checkInvariants(s);
      }
      const { final } = viewFor(s, "p0");
      expect(final!.some((f) => f.winner)).toBe(true);
      joined += sum(final!.map((f) => f.commissions.filter((c) => c.done).length));
      total += sum(final!.map((f) => f.commissions.length));
    }
    expect(joined / total).toBeGreaterThan(0.5);
  });

  it("survives random play, where odd positions turn up", { timeout: 60_000 }, () => {
    for (let seed = 0; seed < 40; seed++) {
      const n = 2 + (seed % 4);
      let s = createGame(Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: "" })), seed);
      let roll = seed + 1;
      const random = (max: number) => (roll = (roll * 48271) % 2147483647) % max;
      while (waitingOn(s).length > 0) {
        const player = waitingOn(s)[0]!;
        const view = viewFor(s, player);
        const options = legalActions(view);
        // The bot must have a legal answer wherever it is asked to take over.
        const bot = applyAction(s, player, chooseAction(view));
        expect(bot.ok).toBe(true);
        const next = view.offer ? bot : applyAction(s, player, options[random(options.length)]!);
        if (!next.ok) throw new Error(next.error);
        s = next.state;
        checkInvariants(s);
      }
    }
  });
});
