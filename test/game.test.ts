import { describe, expect, it } from "vitest";
import { CARGOES, COMMISSIONS, LANES } from "../shared/chart.ts";
import { applyAction, createGame, viewFor, waitingOn } from "../shared/game.ts";
import type { GameState } from "../shared/game.ts";
import type { Action, Card, Hand } from "../shared/types.ts";

const seats = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Player ${i}` }));
const hand = (cards: Partial<Hand> = {}): Hand => ({ plum: 0, pearl: 0, azure: 0, amber: 0, copper: 0, jet: 0, coral: 0, kelp: 0, moon: 0, ...cards });

function act(state: GameState, player: string, action: Action): GameState {
  const result = applyAction(state, player, action);
  if (!result.ok) throw new Error(result.error);
  return result.state;
}
function refused(state: GameState, player: string, action: unknown): string {
  const result = applyAction(state, player, action as Action);
  expect(result.ok).toBe(false);
  return result.ok ? "" : result.error;
}

/** A game past setup, with p0 to move, that tests may freely modify. */
function playing(n = 2, seed = 1): GameState {
  let s = createGame(seats(n), seed);
  for (const { id } of seats(n)) s = act(s, id, { type: "keep", commissions: viewFor(s, id).offer!.commissions.slice(0, 2).map((c) => c.id) });
  s.first = s.turn = 0;
  return s;
}
const own = (s: GameState, player: string, ...lanes: string[]) => {
  for (const id of lanes) {
    if (!LANES.some((l) => l.id === id)) throw new Error(id);
    s.lit[id] = player;
  }
};

describe("setup", () => {
  it("deals 4 cards, 45 trains and an offer of 3 tickets to everyone", () => {
    const v = viewFor(createGame(seats(3), 5), "p1");
    expect(v).toMatchObject({ phase: "setup", round: 1, current: null, deck: 110 - 3 * 4 - 5, commissionPile: 30 - 9 });
    expect(v.market).toHaveLength(5);
    expect(v.offer).toMatchObject({ min: 2 });
    expect(v.offer!.commissions).toHaveLength(3);
    expect(v.players.every((p) => p.cards === 4 && p.lanterns === 45 && p.choosing)).toBe(true);
  });

  it("uses 12 cards of each colour and 14 locomotives", () => {
    const s = createGame(seats(2), 5);
    const count = (card: Card) => [...s.deck, ...s.market, ...s.discards].filter((c) => c === card).length + s.players[0]!.hand[card] + s.players[1]!.hand[card];
    expect(CARGOES.map(count)).toEqual(Array(8).fill(12));
    expect(count("moon")).toBe(14);
  });

  it("lets players choose in any order and starts once all have", () => {
    let s = createGame(seats(3), 5);
    expect(waitingOn(s)).toEqual(["p0", "p1", "p2"]);
    const pick = (p: string, n: number): Action => ({ type: "keep", commissions: viewFor(s, p).offer!.commissions.slice(0, n).map((c) => c.id) });
    expect(refused(s, "p2", pick("p2", 1))).toMatch(/at least 2/);
    s = act(s, "p2", pick("p2", 2));
    refused(s, "p2", { type: "blind" });
    s = act(s, "p0", pick("p0", 3));
    expect(waitingOn(s)).toEqual(["p1"]);
    s = act(s, "p1", pick("p1", 2));
    expect(s.phase).toBe("playing");
    expect(waitingOn(s)).toHaveLength(1);
    expect(viewFor(s, "p0").commissionPile).toBe(30 - 7);
  });

  it("is repeatable from a seed and varies the first player", () => {
    expect(createGame(seats(4), 9)).toEqual(createGame(seats(4), 9));
    expect(createGame(seats(4), 9)).not.toEqual(createGame(seats(4), 9 + 2 ** 32));
    expect(new Set(Array.from({ length: 60 }, (_, i) => createGame(seats(4), i).first)).size).toBe(4);
  });
});

describe("drawing", () => {
  const table = (market: Card[], ...top: Card[]) => {
    const s = playing();
    s.market = market;
    s.deck = [...Array<Card>(20).fill("kelp"), ...top.toReversed()];
    s.players[0]!.hand = hand();
    return s;
  };

  it("takes two cards, replacing a face-up one at once", () => {
    let s = act(table(["coral", "jet", "plum", "plum", "amber"], "copper"), "p0", { type: "take", card: "coral" });
    expect(s.market).toEqual(["copper", "jet", "plum", "plum", "amber"]);
    expect(viewFor(s, "p0")).toMatchObject({ drawn: true, current: "p0" });
    // The replacement can be the second card.
    s = act(s, "p0", { type: "take", card: "copper" });
    expect(s.players[0]!.hand).toEqual(hand({ coral: 1, copper: 1 }));
    expect(viewFor(s, "p1")).toMatchObject({ drawn: false, current: "p1" });
  });

  it("allows nothing but a second draw in between", () => {
    const s = act(table(["coral", "jet", "plum", "plum", "amber"]), "p0", { type: "blind" });
    s.players[0]!.hand = hand({ moon: 9 });
    expect(viewFor(s, "p0").legal).toMatchObject({ light: {}, commissions: false, pass: false, blind: true });
    expect(refused(s, "p0", { type: "light", lane: "helena-omaha", cargo: "moon" })).toMatch(/second card/);
    expect(refused(s, "p0", { type: "commissions" })).toMatch(/second card/);
    refused(s, "p1", { type: "blind" });
    expect(act(s, "p0", { type: "blind" }).turn).toBe(1);
  });

  it("makes a face-up locomotive the whole turn, and never the second card", () => {
    const s = table(["coral", "moon", "plum", "plum", "amber"]);
    const next = act(s, "p0", { type: "take", card: "moon" });
    expect(next.players[0]!.hand).toEqual(hand({ moon: 1 }));
    expect(next.turn).toBe(1);
    const between = act(s, "p0", { type: "take", card: "coral" });
    expect(viewFor(between, "p0").legal.take).not.toContain("moon");
    expect(refused(between, "p0", { type: "take", card: "moon" })).toMatch(/second/);
  });

  it("counts a locomotive from the deck as one card", () => {
    const s = act(table(["coral", "jet", "plum", "plum", "amber"], "moon", "moon"), "p0", { type: "blind" });
    expect(viewFor(s, "p0")).toMatchObject({ drawn: true, current: "p0" });
    expect(act(s, "p0", { type: "blind" }).players[0]!.hand).toEqual(hand({ moon: 2 }));
  });

  it("replaces all five cards when three are locomotives", () => {
    const s = act(table(["coral", "moon", "moon", "plum", "amber"], "moon", "jet", "jet", "pearl", "pearl", "azure"), "p0", { type: "take", card: "coral" });
    expect(s.market).toEqual(["jet", "jet", "pearl", "pearl", "azure"]);
    expect(s.discards).toEqual(["moon", "moon", "moon", "plum", "amber"]);
    expect(s.log.some((e) => e.kind === "swept")).toBe(true);
  });

  it("mentions it once, however many times the cards are replaced", () => {
    const s = act(table(["coral", "moon", "moon", "plum", "amber"], "moon", "moon", "moon", "moon", "pearl", "azure", "jet", "jet", "jet", "jet", "jet"), "p0", { type: "take", card: "coral" });
    expect(s.market).toEqual(["jet", "jet", "jet", "jet", "jet"]);
    expect(s.log.filter((e) => e.kind === "swept")).toHaveLength(1);
  });

  it("does not replace the market for ever when almost only locomotives are left", () => {
    const s = table(["coral", "moon", "moon", "plum", "moon"]);
    s.deck = ["moon", "moon"];
    s.discards = [];
    expect(act(s, "p0", { type: "take", card: "coral" }).market.filter((c) => c === "moon").length).toBeGreaterThanOrEqual(3);
  });

  it("reshuffles the discards, and ends the turn when no second card can be drawn", () => {
    const s = playing();
    s.market = [];
    s.deck = [];
    s.discards = ["amber"];
    s.players[0]!.hand = hand();
    const next = act(s, "p0", { type: "blind" });
    expect(next.players[0]!.hand).toEqual(hand({ amber: 1 }));
    expect(next.turn).toBe(1);
    expect(viewFor(next, "p1").legal.blind).toBe(false);
    refused(next, "p1", { type: "blind" });
  });
});

describe("claiming a route", () => {
  it.each([[1, 1], [2, 2], [3, 4], [4, 7], [5, 10], [6, 15]])("scores length %i as %i", (length, points) => {
    const s = playing();
    const lane = LANES.find((l) => l.length === length)!;
    s.players[0]!.hand = hand({ [lane.cargo ?? "coral"]: length });
    const next = act(s, "p0", { type: "light", lane: lane.id, cargo: lane.cargo ?? "coral" });
    expect(viewFor(next, "p1").players[0]).toMatchObject({ score: points, lanterns: 45 - length, cards: 0 });
    expect(next.discards).toHaveLength(length);
  });

  it("finishes a full game when both players hoard cards before claiming routes", () => {
    let s = playing(2);
    let maxHeld = 0;
    for (let turn = 0; turn < 2000 && s.phase !== "over"; turn++) {
      const player = s.players[s.turn]!;
      const view = viewFor(s, player.id);
      maxHeld = Math.max(maxHeld, s.players.reduce((sum, p) => sum + Object.values(p.hand).reduce((n, cards) => n + cards, 0), 0));
      if (view.offer) {
        s = act(s, player.id, { type: "keep", commissions: view.offer.commissions.slice(0, view.offer.min).map((ticket) => ticket.id) });
      } else if (view.legal.blind) {
        s = act(s, player.id, { type: "blind" });
      } else if (view.legal.take.length > 0) {
        s = act(s, player.id, { type: "take", card: view.legal.take[0]! });
      } else if (view.legal.commissions) {
        s = act(s, player.id, { type: "commissions" });
      } else {
        const [lane, payments] = Object.entries(view.legal.light)[0] ?? [];
        if (lane && payments?.[0]) {
          const payment = payments[0];
          s = act(s, player.id, { type: "light", lane, cargo: payment.cargo, cargoCount: payment.cargoCount, moonCount: payment.moonCount });
        } else if (view.legal.pass) s = act(s, player.id, { type: "pass" });
        else throw new Error(`${player.id} has no legal move`);
      }
      const cards = s.deck.length + s.market.length + s.discards.length
        + s.players.reduce((sum, p) => sum + Object.values(p.hand).reduce((n, count) => n + count, 0), 0);
      expect(cards).toBe(110);
    }
    expect(maxHeld).toBeGreaterThan(20);
    expect(s.phase).toBe("over");
  });

  it("offers every valid colour and locomotive mix", () => {
    const s = playing();
    s.players[0]!.hand = hand({ coral: 1, amber: 5, plum: 2, moon: 3 });
    const { light } = viewFor(s, "p0").legal;
    // grey, length 3
    expect(light["toronto-montreal"]).toEqual([
      { cargo: "plum", cargoCount: 2, moonCount: 1 },
      { cargo: "plum", cargoCount: 1, moonCount: 2 },
      { cargo: "amber", cargoCount: 3, moonCount: 0 },
      { cargo: "amber", cargoCount: 2, moonCount: 1 },
      { cargo: "amber", cargoCount: 1, moonCount: 2 },
      { cargo: "coral", cargoCount: 1, moonCount: 2 },
      { cargo: "moon", cargoCount: 0, moonCount: 3 },
    ]);
    // white, length 3, none held: just the locomotives
    expect(light["littlerock-nashville"]).toEqual([{ cargo: "moon", cargoCount: 0, moonCount: 3 }]);
    // green, length 6: not affordable
    expect(light["elpaso-houston"]).toBeUndefined();
    refused(s, "p0", { type: "light", lane: "elpaso-houston", cargo: "kelp" });
    expect(refused(s, "p0", { type: "light", lane: "littlerock-nashville", cargo: "amber" })).toMatch(/white/);
    expect(act(s, "p0", { type: "light", lane: "toronto-montreal", cargo: "plum", cargoCount: 1, moonCount: 2 }).players[0]!.hand)
      .toEqual(hand({ plum: 1, coral: 1, amber: 5, moon: 1 }));
  });

  it("needs as many trains as the route is long", () => {
    const s = playing();
    s.players[0]!.hand = hand({ coral: 5 });
    s.players[0]!.lanterns = 4;
    expect(viewFor(s, "p0").legal.light["helena-omaha"]).toBeUndefined();
    expect(refused(s, "p0", { type: "light", lane: "helena-omaha", cargo: "coral" })).toMatch(/trains/);
  });
});

describe("double routes", () => {
  const twin = "saintlouis-chicago"; // green
  it.each([[2, false], [3, false], [4, true], [5, true]])("with %i players a rival may light the second: %s", (n, allowed) => {
    const s = playing(n);
    own(s, "p1", "saintlouis-chicago-2");
    s.players[0]!.hand = hand({ kelp: 2 });
    expect(twin in viewFor(s, "p0").legal.light).toBe(allowed);
    expect(applyAction(s, "p0", { type: "light", lane: twin, cargo: "kelp" }).ok).toBe(allowed);
  });
  it("never lets one player own both", () => {
    const s = playing(5);
    own(s, "p0", "saintlouis-chicago-2");
    s.players[0]!.hand = hand({ kelp: 2 });
    expect(refused(s, "p0", { type: "light", lane: twin, cargo: "kelp" })).toMatch(/beside/);
    expect(refused(s, "p0", { type: "light", lane: "saintlouis-chicago-2", cargo: "moon" })).toMatch(/already claimed/);
  });
});

describe("taking commissions", () => {
  it("offers three, blocks other moves, then ends the turn", () => {
    const s = playing();
    const top = s.pile.slice(0, 3);
    let next = act(s, "p0", { type: "commissions" });
    const v = viewFor(next, "p0");
    expect(v.offer).toMatchObject({ min: 1 });
    expect(v.offer!.commissions.map((c) => c.id)).toEqual(top);
    expect(v.legal).toEqual({ take: [], blind: false, light: {}, commissions: false, pass: false, choices: [], must: false });
    expect(waitingOn(next)).toEqual(["p0"]);
    refused(next, "p0", { type: "blind" });
    refused(next, "p0", { type: "commissions" });
    refused(next, "p1", { type: "blind" });
    refused(next, "p0", { type: "keep", commissions: [] });
    next = act(next, "p0", { type: "keep", commissions: [top[1]!] });
    expect(waitingOn(next)).toEqual(["p1"]);
    expect(next.players[0]!.commissions).toHaveLength(3);
    expect(next.pile.slice(-2)).toEqual([top[0], top[2]]);
  });

  it("copes with a short or empty pile", () => {
    const s = playing();
    s.pile = s.pile.slice(0, 1);
    const next = act(s, "p0", { type: "commissions" });
    expect(viewFor(next, "p0").offer!.commissions).toHaveLength(1);
    s.pile = [];
    expect(viewFor(s, "p0").legal.commissions).toBe(false);
    refused(s, "p0", { type: "commissions" });
  });
});

describe("ending", () => {
  it("gives every player one more turn, whoever triggered it last", () => {
    let s = playing(3);
    s.players[0]!.lanterns = 5;
    s.players[0]!.hand = hand({ azure: 3 });
    s = act(s, "p0", { type: "light", lane: "montreal-newyork", cargo: "azure" });
    expect(viewFor(s, "p1").lastTurns).toBe(3);
    expect(s.log.some((e) => e.kind === "lastTurns" && e.player === "p0")).toBe(true);
    s.players[1]!.lanterns = 1; // does not restart the countdown
    s = act(act(s, "p1", { type: "blind" }), "p1", { type: "blind" });
    expect(viewFor(s, "p1").lastTurns).toBe(2);
    s = act(s, "p2", { type: "commissions" });
    s = act(s, "p2", { type: "keep", commissions: [s.players[2]!.offer![0]!] });
    expect(s.phase).toBe("playing");
    expect(waitingOn(s)).toEqual(["p0"]);
    s = act(act(s, "p0", { type: "blind" }), "p0", { type: "blind" });
    expect(s.phase).toBe("over");
    expect(waitingOn(s)).toEqual([]);
    expect(refused(s, "p0", { type: "blind" })).toMatch(/over/);
  });

  it("allows a pass only when stuck, and ends when everyone passes", () => {
    let s = playing(2);
    expect(refused(s, "p0", { type: "pass" })).toMatch(/only pass/);
    s.deck = []; s.discards = []; s.market = []; s.pile = [];
    for (const p of s.players) p.hand = hand();
    expect(viewFor(s, "p0").legal.pass).toBe(true);
    s = act(s, "p0", { type: "pass" });
    expect(s.phase).toBe("playing");
    s = act(s, "p1", { type: "pass" });
    expect(s.phase).toBe("over");
  });
});

describe("final scoring", () => {
  const over = (n = 2) => {
    const s = playing(n);
    s.phase = "over";
    for (const p of s.players) p.commissions = [];
    return s;
  };

  it("adds completed tickets, subtracts the rest and rewards the longest path", () => {
    const s = over();
    own(s, "p0", "denver-santafe", "santafe-elpaso");
    own(s, "p1", "toronto-montreal", "houston-neworleans");
    s.players[0]!.commissions = ["denver>elpaso", "kansascity>houston"];
    s.players[1]!.commissions = ["newyork>atlanta"];
    s.players[0]!.lanePoints = 4;
    s.players[1]!.lanePoints = 6;
    const v = viewFor(s, "p1");
    expect(v.final).toEqual([
      expect.objectContaining({ player: "p0", lanes: 4, commissionPoints: 4 - 5, longestPath: 4, pathBonus: 10, total: 13, winner: true }),
      expect.objectContaining({ player: "p1", commissionPoints: -6, longestPath: 3, pathBonus: 0, total: 0, winner: false }),
    ]);
    expect(v.final![0]!.commissions.map((c) => c.done)).toEqual([true, false]);
    expect(v.players.map((p) => p.score)).toEqual([13, 0]);
  });

  it("gives tied paths the bonus each, and nobody a bonus for no path", () => {
    const s = over(3);
    const bonuses = () => viewFor(s, "p0").final!.map((f) => f.pathBonus);
    expect(bonuses()).toEqual([0, 0, 0]);
    own(s, "p0", "denver-santafe");
    own(s, "p2", "sault-toronto");
    expect(bonuses()).toEqual([10, 0, 10]);
  });

  it("measures the longest path in trains, using each route once", () => {
    const path = (...lanes: string[]) => {
      const s = over();
      own(s, "p0", ...lanes);
      return viewFor(s, "p0").final![0]!.longestPath;
    };
    // Three branches from Santa Fe, of 2, 2 and 3: only the best two make a path.
    expect(path("denver-santafe", "santafe-elpaso", "phoenix-santafe")).toBe(5);
    // A loop of 3, 3 and 2 counts in full, and so does a tail of 2 off it.
    const loop = ["phoenix-santafe", "phoenix-elpaso", "santafe-elpaso"];
    expect(path(...loop)).toBe(8);
    expect(path(...loop, "denver-santafe")).toBe(10);
    // Two loops meeting at El Paso: the path passes through it twice.
    expect(path(...loop, "elpaso-oklahoma", "oklahoma-dallas", "elpaso-dallas")).toBe(19);
    // Separate groups do not add up.
    expect(path("denver-santafe", "sault-toronto", "toronto-montreal")).toBe(5);
  });

  it("finds the same longest path as trying every one", () => {
    const everyPath = (lanes: string[]): number => {
      const mine = LANES.filter((l) => lanes.includes(l.id));
      const from = (island: string, used: string[]): number => Math.max(0, ...mine
        .filter((l) => !used.includes(l.id) && (l.from === island || l.to === island))
        .map((l) => l.length + from(l.from === island ? l.to : l.from, [...used, l.id])));
      return Math.max(...mine.flatMap((l) => [from(l.from, []), from(l.to, [])]));
    };
    let seed = 7;
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (let round = 0; round < 300; round++) {
      // Mostly routes that touch the ones before, so that there are branches and loops.
      const lanes = [LANES[random(LANES.length)]!];
      while (lanes.length < 11) {
        const near = LANES.filter((l) => !lanes.includes(l) && (random(12) === 0 || lanes.some((m) => [m.from, m.to].some((i) => i === l.from || i === l.to))));
        lanes.push(near[random(near.length)]!);
      }
      const ids = lanes.map((l) => l.id);
      const s = over();
      own(s, "p0", ...ids);
      expect([ids, viewFor(s, "p0").final![0]!.longestPath]).toEqual([ids, everyPath(ids)]);
    }
  });

  it("scores the most tangled 45-train network found without a pause", () => {
    const s = over();
    own(s, "p0", ..."saintlouis-nashville littlerock-saintlouis pittsburgh-nashville pittsburgh-raleigh newyork-pittsburgh-2 atlanta-charleston raleigh-nashville raleigh-atlanta-2 saintlouis-pittsburgh newyork-washington-2 chicago-pittsburgh-2 littlerock-nashville dallas-houston-2 pittsburgh-washington washington-raleigh-2 nashville-atlanta boston-newyork-2 saintlouis-chicago-2 raleigh-charleston".split(" "));
    const start = performance.now();
    expect(viewFor(s, "p0").final![0]!.longestPath).toBe(40);
    expect(performance.now() - start).toBeLessThan(1000);
  });

  it("breaks ties on tickets, then the longest path, then shares", () => {
    const winners = (s: GameState) => {
      const final = viewFor(s, "p0").final!;
      expect(final[0]!.total).toBe(final[1]!.total);
      return final.filter((f) => f.winner).map((f) => f.player);
    };
    let s = over();
    s.players[1]!.lanterns = 29; // trains left do not matter
    expect(winners(s)).toEqual(["p0", "p1"]);

    s = over();
    own(s, "p0", "denver-santafe");
    s.players[1]!.lanePoints = 10;
    expect(winners(s)).toEqual(["p0"]);

    // p1 has completed a ticket worth 4, which beats p0's longer path.
    s = over();
    own(s, "p0", "seattle-helena");
    own(s, "p1", "denver-santafe", "santafe-elpaso");
    s.players[1]!.commissions = ["denver>elpaso"];
    s.players[1]!.lanePoints = 6;
    expect(winners(s)).toEqual(["p1"]);
  });
});

describe("hidden information", () => {
  it("shows a player nothing that depends on what they cannot see", () => {
    for (const mid of [false, true]) {
      let s = mid ? playing(3) : createGame(seats(3), 3);
      if (mid) s = act(s, "p0", { type: "commissions" });
      const changed = structuredClone(s);
      changed.rng = [1, 2, 3, 4];
      changed.deck.reverse();
      changed.pile.reverse();
      // p0's secrets change; p1 must not notice.
      const p0 = changed.players[0]!;
      const cards = Object.values(p0.hand).reduce((a, b) => a + b, 0);
      p0.hand = hand({ moon: cards });
      if (p0.offer) p0.offer = changed.pile.slice(0, p0.offer.length);
      p0.commissions = changed.pile.slice(5, 5 + p0.commissions.length);
      expect(viewFor(changed, "p1")).toEqual(viewFor(s, "p1"));
      expect(viewFor(changed, "p0")).not.toEqual(viewFor(s, "p0"));
    }
  });

  it("names no commission of another player, and has only the agreed fields", () => {
    const s = act(playing(2), "p0", { type: "commissions" });
    const v = viewFor(s, "p1");
    const text = JSON.stringify(v);
    const mine = new Set(s.players[1]!.commissions);
    for (const c of COMMISSIONS) if (!mine.has(c.id)) expect(text).not.toContain(c.id);
    expect(Object.keys(v).sort()).toEqual([
      "cargo", "closed", "commissionPile", "commissions", "current", "deck", "drawn", "extras", "final", "hand", "lastTurns", "legal", "lit", "log",
      "market", "offer", "phase", "players", "round", "shared", "voyage", "you",
    ]);
    expect(Object.keys(v.players[0]!).sort()).toEqual(["cards", "choosing", "commissions", "id", "lanterns", "name", "score"]);
    expect(v.final).toBeNull();
  });
});

describe("untrusted input", () => {
  const junk: unknown[] = [
    undefined, null, 0, NaN, true, "", "blind", [], {}, "__proto__", "constructor", "toString", "hasOwnProperty",
    { toString: null }, ["coral"], [null], -1, 1e9, "nope", "moon", "coral", "toronto-montreal",
  ];

  it("refuses rubbish with a sentence and never throws or changes the state", () => {
    const setup = createGame(seats(2), 1);
    const states = [setup, playing(2), act(playing(2), "p0", { type: "commissions" })];
    const actions: unknown[] = [...junk, { type: "__proto__" }, JSON.parse('{"__proto__":{"type":"blind"}}')];
    for (const value of junk) {
      actions.push({ type: value });
      if (value !== "moon" && value !== "coral") actions.push({ type: "take", card: value });
      actions.push({ type: "keep", commissions: value }, { type: "keep", commissions: [value, value] });
      actions.push({ type: "light", lane: value, cargo: "coral" }, { type: "light", lane: "toronto-montreal", cargo: value });
    }
    for (const s of states) {
      s.players[0]!.hand = hand();
      const before = structuredClone(s);
      for (const action of actions) {
        if (s.phase === "playing" && !s.players[0]!.offer && (action as { type?: unknown } | null)?.type === "blind") continue;
        expect(refused(s, "p0", action)).toMatch(/^[A-Z].{5,90}\.$/);
      }
      expect(s).toEqual(before);
    }
  });

  it("refuses duplicate and foreign commissions, and strangers", () => {
    const s = createGame(seats(2), 1);
    const [a, b] = s.players[0]!.offer!;
    refused(s, "p0", { type: "keep", commissions: [a, a] });
    refused(s, "p0", { type: "keep", commissions: [a, b, b] });
    refused(s, "p0", { type: "keep", commissions: [a, s.players[1]!.offer![0]] });
    refused(s, "p0", { type: "keep", commissions: [a, s.pile[0]] });
    for (const who of ["p9", "__proto__", "", null]) refused(s, who as string, { type: "blind" });
  });
});
