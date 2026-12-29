import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { activeGames, forgetGame, rememberGame, saveSeatToken } from "../web/memory.ts";

/** Entries are own properties, as in a browser, so Object.keys lists them. */
class FakeStorage {
  [key: string]: unknown;
  getItem(key: string) { return Object.hasOwn(this, key) ? this[key] : null; }
  setItem(key: string, value: string) { this[key] = value; }
  removeItem(key: string) { delete this[key]; }
}

const DAY = 24 * 60 * 60 * 1000;
const codes = () => activeGames().map((g) => g.code);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-01-01T12:00:00Z") });
  vi.stubGlobal("localStorage", new FakeStorage());
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("games are listed with the other players, most recently played first", () => {
  rememberGame("AAAAAA", ["Ada"]);
  vi.advanceTimersByTime(1000);
  rememberGame("BBBBBB", ["Bo", "Wick"]);
  expect(activeGames().map(({ code, others }) => [code, others])).toEqual([["BBBBBB", ["Bo", "Wick"]], ["AAAAAA", ["Ada"]]]);
  vi.advanceTimersByTime(1000);
  rememberGame("AAAAAA", ["Ada"]);
  expect(codes()).toEqual(["AAAAAA", "BBBBBB"]);
});

test("a game is dropped once forgotten", () => {
  rememberGame("AAAAAA", ["Ada"]);
  rememberGame("BBBBBB", ["Bo"]);
  forgetGame("AAAAAA");
  expect(codes()).toEqual(["BBBBBB"]);
});

test("a game is dropped 14 days after it was last seen", () => {
  rememberGame("AAAAAA", ["Ada"]);
  vi.advanceTimersByTime(14 * DAY - 1);
  expect(codes()).toEqual(["AAAAAA"]);
  vi.advanceTimersByTime(1);
  expect(codes()).toEqual([]);
});

test("unreadable entries and other keys are skipped", () => {
  localStorage.setItem("railway-express:game:CCCCCC", "{not json");
  saveSeatToken("DDDDDD", "secret");
  rememberGame("AAAAAA", ["Ada"]);
  expect(codes()).toEqual(["AAAAAA"]);
});

test("blocked storage means no games, not an error", () => {
  const blocked = () => { throw new Error("blocked"); };
  vi.stubGlobal("localStorage", new Proxy({}, { get: blocked, ownKeys: blocked }));
  rememberGame("AAAAAA", ["Ada"]);
  expect(activeGames()).toEqual([]);
});
