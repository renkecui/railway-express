// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ServerMessage } from "../shared/types.ts";
import { useRoom } from "../web/useRoom.ts";

class FakeSocket {
  static OPEN = 1;
  static all: FakeSocket[] = [];
  static get last() { return FakeSocket.all.at(-1)!; }
  readyState = 0;
  sent: string[] = [];
  onopen?: () => void;
  onclose?: () => void;
  onmessage?: (event: { data: string }) => void;
  constructor(readonly url: string) { FakeSocket.all.push(this); }
  send(data: string) { this.sent.push(data); }
  close() { this.readyState = 3; this.onclose?.(); }
  open() { this.readyState = 1; act(() => this.onopen?.()); }
  raw(data: string) { act(() => this.onmessage?.({ data })); }
  tell(message: ServerMessage) { this.raw(JSON.stringify(message)); }
  join() { this.open(); this.tell({ t: "welcome", token: "secret" }); this.tell(room); }
}

const room: ServerMessage = { t: "room", room: { code: "ABCDEF", host: "p1", you: "p1", seats: [], voyage: { chart: "", addons: [] }, game: null } };
const pass = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
const start = () => {
  const { result, unmount } = renderHook(() => useRoom("ABCDEF", "Ada"), { wrapper: StrictMode });
  pass(0);
  return { now: () => result.current, unmount };
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("WebSocket", FakeSocket);
  FakeSocket.all = [];
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useRoom", () => {
  it("opens one socket, says hello, and remembers the seat", () => {
    const { now } = start();
    expect(FakeSocket.all).toHaveLength(1);
    expect(FakeSocket.last.url).toMatch(/\/api\/rooms\/ABCDEF\/ws$/);
    expect(now().status).toBe("connecting");
    FakeSocket.last.join();
    expect(FakeSocket.last.sent).toEqual([JSON.stringify({ t: "hello", name: "Ada" })]);
    expect(now()).toMatchObject({ status: "ready", room: { code: "ABCDEF" } });

    act(() => FakeSocket.last.close());
    expect(now()).toMatchObject({ status: "reconnecting", room: { code: "ABCDEF" } });
    pass(1000);
    FakeSocket.last.open();
    expect(JSON.parse(FakeSocket.last.sent[0]!)).toEqual({ t: "hello", name: "Ada", token: "secret" });
  });

  it("waits longer between attempts, and starts over once back in", () => {
    start();
    const waits: number[] = [];
    for (let i = 0; i < 6; i++) {
      const tried = FakeSocket.all.length;
      act(() => FakeSocket.last.close());
      let waited = 0;
      while (FakeSocket.all.length === tried) { pass(100); waited += 100; }
      waits.push(waited);
    }
    expect(waits[0]).toBeLessThanOrEqual(700);
    expect(waits[4]).toBeGreaterThan(waits[1]!);
    expect(Math.max(...waits)).toBeLessThanOrEqual(12_600);
    FakeSocket.last.join();
    const tried = FakeSocket.all.length;
    act(() => FakeSocket.last.close());
    pass(700);
    expect(FakeSocket.all.length).toBe(tried + 1);
  });

  it("pings, and reconnects when the line goes silent", () => {
    const { now } = start();
    const first = FakeSocket.last;
    first.join();
    for (let i = 0; i < 5; i++) { pass(20_000); first.raw("pong"); }
    expect(first.sent.filter((s) => s === "ping")).toHaveLength(5);
    expect(now().status).toBe("ready");
    pass(80_000);
    expect(FakeSocket.last).not.toBe(first);
  });

  it("holds further messages until the server answers, and gives up on a dead line", () => {
    const { now } = start();
    FakeSocket.last.join();
    act(() => now().send({ t: "addBot" }));
    expect(now().status).toBe("waiting");
    FakeSocket.last.tell(room);
    expect(now().status).toBe("ready");
    act(() => now().send({ t: "addBot" }));
    pass(10_000);
    expect(now().status).toBe("reconnecting");
    const before = FakeSocket.last.sent.length;
    act(() => now().send({ t: "start" }));
    expect(FakeSocket.last.sent).toHaveLength(before);
  });

  it("shows an ordinary error for a while, then clears it", () => {
    const { now } = start();
    FakeSocket.last.join();
    act(() => now().send({ t: "start" }));
    FakeSocket.last.tell({ t: "error", message: "You need at least two players.", fatal: false });
    expect(now()).toMatchObject({ status: "ready", error: "You need at least two players." });
    pass(7_000);
    expect(now().error).toBeNull();
  });

  it("stops for good after a fatal error, and keeps the reason", () => {
    const { now } = start();
    FakeSocket.last.open();
    FakeSocket.last.tell({ t: "error", message: "This room is full.", fatal: true });
    pass(120_000);
    expect(FakeSocket.all).toHaveLength(1);
    expect(now()).toMatchObject({ status: "failed", error: "This room is full." });
  });

  it("closes the socket when the player leaves", () => {
    const { unmount } = start();
    FakeSocket.last.join();
    unmount();
    expect(FakeSocket.last.readyState).toBe(3);
    pass(60_000);
    expect(FakeSocket.all).toHaveLength(1);
  });
});
