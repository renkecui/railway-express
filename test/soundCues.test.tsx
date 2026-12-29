// @vitest-environment jsdom
import { renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LANES } from "../shared/chart.ts";
import { applyAction, createGame, viewFor, type GameState } from "../shared/game.ts";
import type { Action, Hand } from "../shared/types.ts";
import { playInTurn } from "../web/sound.ts";
import { cuesFor, useGameSounds } from "../web/soundCues.ts";

vi.mock("../web/sound.ts", () => ({ playInTurn: vi.fn(), prepareSound: vi.fn() }));

const seats = [{ id: "p0", name: "Ada" }, { id: "p1", name: "Bo" }];
const hand = (cards: Partial<Hand> = {}): Hand => ({ plum: 0, pearl: 0, azure: 0, amber: 0, copper: 0, jet: 0, coral: 0, kelp: 0, moon: 0, ...cards });

function act(state: GameState, player: string, action: Action): GameState {
  const result = applyAction(state, player, action);
  if (!result.ok) throw new Error(result.error);
  return result.state;
}
const keep = (s: GameState, player: string) => act(s, player, { type: "keep", commissions: viewFor(s, player).offer!.commissions.slice(0, 2).map((c) => c.id) });

/** A game past setup with Ada to move. */
function playing(): GameState {
  let s = createGame(seats, 1);
  for (const { id } of seats) s = keep(s, id);
  s.first = s.turn = 0;
  return s;
}

/** Does one action, and says what each player hears. */
function step(s: GameState, player: string, action: Action) {
  const next = act(s, player, action);
  const heard = (id: string) => cuesFor(viewFor(s, id), viewFor(next, id));
  return { next, ada: heard("p0"), bo: heard("p1") };
}

const red = (most: number) => LANES.find((l) => l.cargo === "coral" && l.length <= most)!;

describe("which changes make which sound", () => {
  it("makes none on the first view, or when nothing changed, as after a reconnect without news", () => {
    const view = viewFor(playing(), "p0");
    expect(cuesFor(null, view)).toEqual([]);
    expect(cuesFor(view, structuredClone(view))).toEqual([]);
  });

  it("draws from the deck, and the second card hands the turn on", () => {
    let { next, ada, bo } = step(playing(), "p0", { type: "blind" });
    expect([ada, bo]).toEqual([["draw"], ["othersDraw"]]);
    ({ ada, bo } = step(next, "p0", { type: "blind" }));
    expect([ada, bo]).toEqual([["draw"], ["othersDraw", "yourTurn"]]);
  });

  it("takes a face-up card with a sound of its own", () => {
    const s = playing();
    s.market = ["coral", "pearl", "moon", "azure", "kelp"];
    let { next, ada, bo } = step(s, "p0", { type: "take", card: "coral" });
    expect([ada, bo]).toEqual([["take"], ["othersDraw"]]);
    ({ ada, bo } = step(next, "p0", { type: "take", card: "pearl" }));
    expect([ada, bo]).toEqual([["take"], ["othersDraw", "yourTurn"]]);
  });

  it("claims a route, more quietly for the others", () => {
    const s = playing();
    s.players[0]!.hand = hand({ coral: 6 });
    const { ada, bo } = step(s, "p0", { type: "light", lane: red(6).id, cargo: "coral" });
    expect([ada, bo]).toEqual([["claim"], ["othersClaim", "yourTurn"]]);
  });

  it("draws tickets for you when they are drawn, and for the others once they are kept", () => {
    let { next, ada, bo } = step(playing(), "p0", { type: "commissions" });
    expect([ada, bo]).toEqual([["tickets"], []]);
    const kept = viewFor(next, "p0").offer!.commissions.slice(0, 1).map((c) => c.id);
    ({ ada, bo } = step(next, "p0", { type: "keep", commissions: kept }));
    expect([ada, bo]).toEqual([[], ["othersTickets", "yourTurn"]]);
  });

  it("is silent while everyone chooses their first tickets, then starts the first turn", () => {
    const s = createGame(seats, 1);
    s.first = s.turn = 0;
    let { next, ada, bo } = step(s, "p1", { type: "keep", commissions: viewFor(s, "p1").offer!.commissions.slice(0, 2).map((c) => c.id) });
    expect([ada, bo]).toEqual([[], []]);
    ({ ada, bo } = step(next, "p0", { type: "keep", commissions: viewFor(next, "p0").offer!.commissions.slice(0, 2).map((c) => c.id) }));
    expect([ada, bo]).toEqual([["yourTurn"], []]);
  });

  it("chimes for the last turns, and for the end", () => {
    const s = playing();
    s.players[0]!.lanterns = 3;
    s.players[0]!.hand = hand({ coral: 6 });
    let { next, ada, bo } = step(s, "p0", { type: "light", lane: red(3).id, cargo: "coral" });
    expect([ada, bo]).toEqual([["claim", "lastTurns"], ["othersClaim", "lastTurns", "yourTurn"]]);
    for (const player of ["p1", "p1", "p0"]) next = act(next, player, { type: "blind" });
    const last = step(next, "p0", { type: "blind" });
    expect(last.next.phase).toBe("over");
    expect([last.ada, last.bo]).toEqual([["draw", "end"], ["othersDraw", "end"]]);
  });

  it("stays silent when a view catches up on many moves at once, as after a reconnect", () => {
    let s = playing();
    const before = viewFor(s, "p0");
    for (const player of ["p0", "p0", "p1", "p1", "p0"]) s = act(s, player, { type: "blind" });
    expect(cuesFor(before, viewFor(s, "p0"))).toEqual([]);
  });

  it("stays silent for another seat or an older game", () => {
    const s = playing();
    const next = act(s, "p0", { type: "blind" });
    expect(cuesFor(viewFor(s, "p0"), viewFor(next, "p1"))).toEqual([]);
    expect(cuesFor(viewFor(next, "p0"), viewFor(playing(), "p0"))).toEqual([]);
  });
});

describe("the game's sounds", () => {
  beforeEach(() => vi.mocked(playInTurn).mockClear());
  const played = () => vi.mocked(playInTurn).mock.calls.flatMap(([sounds]) => sounds);

  it("arrive silently, even in StrictMode, and then play what each move brings", () => {
    const s = playing();
    const { rerender } = renderHook(({ game }) => useGameSounds(game), { initialProps: { game: viewFor(s, "p1") }, wrapper: StrictMode });
    expect(played()).toEqual([]);
    const next = act(s, "p0", { type: "blind" });
    rerender({ game: viewFor(next, "p1") });
    expect(played()).toEqual(["othersDraw"]);
    rerender({ game: viewFor(next, "p1") });
    expect(played()).toEqual(["othersDraw"]);
    rerender({ game: viewFor(act(next, "p0", { type: "blind" }), "p1") });
    expect(played()).toEqual(["othersDraw", "othersDraw", "yourTurn"]);
  });
});
