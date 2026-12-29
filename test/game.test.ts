import { describe, expect, it } from "vitest";
import { COMMISSIONS, LANES } from "../shared/chart.ts";
import { applyAction, createGame, viewFor, waitingOn } from "../shared/game.ts";
import type { GameState } from "../shared/game.ts";
import type { Action, Hand } from "../shared/types.ts";

const seats = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Player ${i}` }));
const hand = (cards: Partial<Hand> = {}): Hand => ({ coral: 0, amber: 0, kelp: 0, azure: 0, pearl: 0, plum: 0, moon: 0, ...cards });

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
  it("deals cards by turn order, 30 lanterns and an offer of 4 to everyone at high tide", () => {
    const game = createGame(seats(3), 5);
    const v = viewFor(game, "p1");
    expect(v).toMatchObject({ phase: "setup", tide: "high", round: 1, current: null, deck: 96 - (4 + 5 + 6) - 5, commissionPile: 38 - 12 });
    expect(v.market).toHaveLength(5);
    expect(v.offer).toMatchObject({ min: 2 });
    expect(v.offer!.commissions).toHaveLength(4);
    expect(v.players.every((p, i, all) => p.cards === 4 + ((i - game.first + all.length) % all.length) && p.lanterns === 30 && p.choosing)).toBe(true);
  });

  it("lets players choose in any order and starts once all have", () => {
    let s = createGame(seats(3), 5);
    expect(waitingOn(s)).toEqual(["p0", "p1", "p2"]);
    const pick = (p: string, n: number): Action => ({ type: "keep", commissions: viewFor(s, p).offer!.commissions.slice(0, n).map((c) => c.id) });
    expect(refused(s, "p2", pick("p2", 1))).toMatch(/at least 2/);
    s = act(s, "p2", pick("p2", 2));
    refused(s, "p2", { type: "blind" });
    s = act(s, "p0", pick("p0", 4));
    expect(waitingOn(s)).toEqual(["p1"]);
    s = act(s, "p1", pick("p1", 3));
    expect(s.phase).toBe("playing");
    expect(waitingOn(s)).toHaveLength(1);
    expect(viewFor(s, "p0").commissionPile).toBe(38 - 9);
  });

  it("is repeatable from a seed and varies the first player", () => {
    expect(createGame(seats(4), 9)).toEqual(createGame(seats(4), 9));
    expect(createGame(seats(4), 9)).not.toEqual(createGame(seats(4), 9 + 2 ** 32));
    expect(new Set(Array.from({ length: 60 }, (_, i) => createGame(seats(4), i).first)).size).toBe(4);
  });
});

describe("drawing", () => {
  it("sweeps every card of a cargo and refills the market", () => {
    const s = playing();
    s.market = ["coral", "coral", "coral", "moon", "plum"];
    s.players[0]!.hand = hand();
    const next = act(s, "p0", { type: "sweep", card: "coral" });
    expect(next.players[0]!.hand).toEqual(hand({ coral: 3 }));
    expect(next.market).toHaveLength(5);
    expect(next.log.at(-1)).toMatchObject({ kind: "swept", count: 3, extra: 0 });
    expect(next.turn).toBe(1);
  });

  it("adds a deck card to a single, but never to moonlight", () => {
    const s = playing();
    s.market = ["coral", "moon", "moon", "plum", "plum"];
    s.players[0]!.hand = hand();
    s.deck.push("pearl");
    expect(act(s, "p0", { type: "sweep", card: "coral" }).players[0]!.hand).toEqual(hand({ coral: 1, pearl: 1 }));
    const moon = act(s, "p0", { type: "sweep", card: "moon" });
    expect(moon.players[0]!.hand).toEqual(hand({ moon: 1 }));
    expect(moon.market.filter((c) => c === "moon").length).toBeGreaterThanOrEqual(1);
  });

  it("draws blind from the reshuffled discards, down to a single card", () => {
    const s = playing();
    s.deck = ["kelp"];
    s.discards = ["amber", "amber", "amber"];
    s.players[0]!.hand = hand();
    expect(act(s, "p0", { type: "blind" }).players[0]!.hand).toEqual(hand({ kelp: 1, amber: 1 }));
    s.discards = [];
    expect(viewFor(s, "p0").legal.blind).toBe(true);
    const next = act(s, "p0", { type: "blind" });
    expect(next.log.at(-1)).toMatchObject({ kind: "blind", count: 1 });
    expect(viewFor(next, "p1").legal.blind).toBe(false);
    refused(next, "p1", { type: "blind" });
  });
});

describe("lighting a lane", () => {
  it.each([[1, 1], [2, 2], [3, 4], [4, 7], [5, 10]])("scores length %i as %i", (length, points) => {
    const s = playing();
    const lane = LANES.find((l) => l.length === length && !l.shoal)!;
    s.players[0]!.hand = hand({ [lane.cargo ?? "coral"]: length });
    const next = act(s, "p0", { type: "light", lane: lane.id, cargo: lane.cargo ?? "coral" });
    expect(viewFor(next, "p1").players[0]).toMatchObject({ score: points, lanterns: 30 - length, cards: 0 });
    expect(next.discards).toHaveLength(length);
  });

  it("offers one payment per cargo, real cargo first, plus all moonlight", () => {
    const s = playing();
    s.players[0]!.hand = hand({ coral: 1, amber: 5, kelp: 0, plum: 2, moon: 3 });
    const { light } = viewFor(s, "p0").legal;
    // open water, length 3
    expect(light["oldtooth-ombry"]).toEqual([
      { cargo: "coral", cargoCount: 1, moonCount: 2 },
      { cargo: "amber", cargoCount: 3, moonCount: 0 },
      { cargo: "plum", cargoCount: 2, moonCount: 1 },
      { cargo: "moon", cargoCount: 0, moonCount: 3 },
    ]);
    // kelp, length 2, none held: just the moonlight option
    expect(light["varr-coldharbour"]).toEqual([{ cargo: "moon", cargoCount: 0, moonCount: 2 }]);
    refused(s, "p0", { type: "light", lane: "varr-coldharbour", cargo: "kelp" });
    // coral, length 5: not affordable
    expect(light["wrenhaven-merrow"]).toBeUndefined();
    refused(s, "p0", { type: "light", lane: "wrenhaven-merrow", cargo: "coral" });
    expect(refused(s, "p0", { type: "light", lane: "ombry-thistlay", cargo: "coral" })).toMatch(/amber/);
    expect(act(s, "p0", { type: "light", lane: "oldtooth-ombry", cargo: "plum" }).players[0]!.hand)
      .toEqual(hand({ coral: 1, amber: 5, moon: 2 }));
  });

  it("needs as many lanterns as the lane is long", () => {
    const s = playing();
    s.players[0]!.hand = hand({ coral: 5 });
    s.players[0]!.lanterns = 4;
    expect(viewFor(s, "p0").legal.light["wrenhaven-merrow"]).toBeUndefined();
    expect(refused(s, "p0", { type: "light", lane: "wrenhaven-merrow", cargo: "coral" })).toMatch(/lanterns/);
  });
});

describe("the tide", () => {
  it("turns after each full round", () => {
    const s = playing(2);
    s.first = s.turn = 1;
    const tides = [];
    let next = s;
    for (let i = 0; i < 10; i++) {
      tides.push(viewFor(next, "p0").tide);
      next = act(next, waitingOn(next)[0]!, { type: "blind" });
    }
    expect(tides).toEqual(["high", "high", "falling", "falling", "low", "low", "rising", "rising", "high", "high"]);
    expect(next.round).toBe(6);
  });

  it("makes shoals cheaper at high and closes them at low", () => {
    const s = playing();
    const lane = "fogmere-kestrel"; // kelp, 3, shoal
    const pay = (round: number, kelp: number) => {
      s.round = round;
      s.players[0]!.hand = hand({ kelp });
      return viewFor(s, "p0").legal.light[lane];
    };
    expect(pay(1, 2)).toEqual([{ cargo: "kelp", cargoCount: 2, moonCount: 0 }]);
    expect(act(s, "p0", { type: "light", lane, cargo: "kelp" }).players[0]).toMatchObject({ lanterns: 27, lanePoints: 4 });
    expect(pay(2, 2)).toBeUndefined();
    expect(pay(2, 3)).toHaveLength(1);
    expect(pay(3, 9)).toBeUndefined();
    expect(refused(s, "p0", { type: "light", lane, cargo: "kelp" })).toMatch(/low tide/);
    expect(pay(4, 3)).toHaveLength(1);
  });
});

describe("twin lanes", () => {
  const twin = "cinder-midwater-2"; // kelp
  it.each([[2, false], [3, false], [4, true], [5, true]])("with %i players a rival may light the second: %s", (n, allowed) => {
    const s = playing(n);
    own(s, "p1", "cinder-midwater");
    s.players[0]!.hand = hand({ kelp: 2 });
    expect(twin in viewFor(s, "p0").legal.light).toBe(allowed);
    expect(applyAction(s, "p0", { type: "light", lane: twin, cargo: "kelp" }).ok).toBe(allowed);
  });
  it("never lets one player own both", () => {
    const s = playing(5);
    own(s, "p0", "cinder-midwater");
    s.players[0]!.hand = hand({ kelp: 2 });
    expect(refused(s, "p0", { type: "light", lane: twin, cargo: "kelp" })).toMatch(/beside/);
    expect(refused(s, "p0", { type: "light", lane: "cinder-midwater", cargo: "moon" })).toMatch(/already lit/);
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
    expect(v.legal).toEqual({ sweep: [], blind: false, light: {}, commissions: false, pass: false, choices: [], must: false });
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
  it("gives every other player exactly one more turn", () => {
    let s = playing(3);
    s.players[0]!.lanterns = 5;
    s.players[0]!.hand = hand({ azure: 3 });
    s = act(s, "p0", { type: "light", lane: "kestrel-wrenhaven", cargo: "azure" });
    expect(viewFor(s, "p1").lastTurns).toBe(2);
    expect(s.log.some((e) => e.kind === "lastTurns" && e.player === "p0")).toBe(true);
    s.players[1]!.lanterns = 1; // does not restart the countdown
    s = act(s, "p1", { type: "blind" });
    expect(viewFor(s, "p1").lastTurns).toBe(1);
    s = act(s, "p2", { type: "commissions" });
    expect(s.phase).toBe("playing");
    s = act(s, "p2", { type: "keep", commissions: [s.players[2]!.offer![0]!] });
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

  it("adds joined commissions, subtracts the rest and rewards the longest path", () => {
    const s = over();
    // p0 joins kestrel to brack through merrow; p1 has two separate lanes.
    own(s, "p0", "kestrel-merrow", "brack-merrow");
    own(s, "p1", "ombry-pellin", "varr-ivory");
    s.players[0]!.commissions = ["kestrel>brack", "oldtooth>varr"];
    s.players[1]!.commissions = ["pellin>osprey"];
    s.players[0]!.lanePoints = 8;
    s.players[1]!.lanePoints = 8;
    const v = viewFor(s, "p1");
    expect(v.final).toEqual([
      expect.objectContaining({ player: "p0", lanes: 8, commissionPoints: 5 - 7, longestPath: 5, pathBonus: 10, total: 16, winner: true }),
      expect.objectContaining({ player: "p1", commissionPoints: -7, longestPath: 3, pathBonus: 0, total: 1, winner: false }),
    ]);
    expect(v.final![0]!.commissions.map((c) => c.done)).toEqual([true, false]);
    expect(v.players.map((p) => p.score)).toEqual([16, 1]);
  });

  it("gives tied paths the bonus each, and nobody a bonus for no path", () => {
    const s = over(3);
    const bonuses = () => viewFor(s, "p0").final!.map((f) => f.pathBonus);
    expect(bonuses()).toEqual([0, 0, 0]);
    own(s, "p0", "kestrel-merrow");
    own(s, "p2", "varr-ivory");
    expect(bonuses()).toEqual([10, 0, 10]);
  });

  it("measures the longest path in lanterns, using each lane once", () => {
    const path = (...lanes: string[]) => {
      const s = over();
      own(s, "p0", ...lanes);
      return viewFor(s, "p0").final![0]!.longestPath;
    };
    // Three branches from Merrow, of 2, 3 and 5: only the best two make a path.
    expect(path("kestrel-merrow", "brack-merrow", "wrenhaven-merrow")).toBe(8);
    // A loop of 3, 2 and 2 counts in full, and so does a tail of 3 off it.
    const loop = ["fogmere-kestrel", "fogmere-merrow", "kestrel-merrow"];
    expect(path(...loop)).toBe(7);
    expect(path(...loop, "brack-merrow")).toBe(10);
    // Two loops meeting at Merrow: the path passes through it twice.
    expect(path(...loop, "merrow-dunlin", "dunlin-candle", "merrow-candle")).toBe(14);
    // Separate groups do not add up.
    expect(path("kestrel-merrow", "varr-ivory", "coldharbour-ivory")).toBe(5);
  });

  it("breaks ties on commissions, then the longest path, then shares", () => {
    const winners = (s: GameState) => {
      const final = viewFor(s, "p0").final!;
      expect(final[0]!.total).toBe(final[1]!.total);
      return final.filter((f) => f.winner).map((f) => f.player);
    };
    let s = over();
    s.players[1]!.lanterns = 29; // lanterns left do not matter
    expect(winners(s)).toEqual(["p0", "p1"]);

    s = over();
    own(s, "p0", "kestrel-merrow");
    s.players[1]!.lanePoints = 10;
    expect(winners(s)).toEqual(["p0"]);

    // p1 has joined a commission worth 5, which beats p0's longer path.
    s = over();
    own(s, "p0", "wrenhaven-merrow", "ombry-pellin", "pellin-farrow", "farrow-quillon");
    own(s, "p1", "kestrel-merrow", "brack-merrow");
    s.players[1]!.commissions = ["kestrel>brack"];
    s.players[1]!.lanePoints = 5;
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
      "cargo", "closed", "commissionPile", "commissions", "current", "deck", "extras", "final", "hand", "lastTurns", "legal", "lit", "log",
      "market", "offer", "phase", "players", "round", "shared", "tide", "voyage", "you",
    ]);
    expect(Object.keys(v.players[0]!).sort()).toEqual(["cards", "choosing", "commissions", "id", "lanterns", "name", "score"]);
    expect(v.final).toBeNull();
  });
});

describe("untrusted input", () => {
  const junk: unknown[] = [
    undefined, null, 0, NaN, true, "", "blind", [], {}, "__proto__", "constructor", "toString", "hasOwnProperty",
    { toString: null }, ["coral"], [null], -1, 1e9, "nope", "moon", "coral", "fogmere-kestrel",
  ];

  it("refuses rubbish with a sentence and never throws or changes the state", () => {
    const setup = createGame(seats(2), 1);
    const states = [setup, playing(2), act(playing(2), "p0", { type: "commissions" })];
    const actions: unknown[] = [...junk, { type: "__proto__" }, JSON.parse('{"__proto__":{"type":"blind"}}')];
    for (const value of junk) {
      actions.push({ type: value });
      if (value !== "moon" && value !== "coral") actions.push({ type: "sweep", card: value });
      actions.push({ type: "keep", commissions: value }, { type: "keep", commissions: [value, value] });
      actions.push({ type: "light", lane: value, cargo: "coral" }, { type: "light", lane: "fogmere-kestrel", cargo: value });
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
