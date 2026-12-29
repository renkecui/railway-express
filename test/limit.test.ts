import { describe, expect, it } from "vitest";
import { forgottenAt, openAnother, visitorOf } from "../worker/limit.ts";

describe("visitorOf", () => {
  it("tells IPv4 addresses apart", () => {
    expect(visitorOf("203.0.113.9")).toBe("203.0.113.9");
    expect(visitorOf("203.0.113.9")).not.toBe(visitorOf("203.0.113.10"));
  });

  it("treats one IPv6 network as one visitor, however its addresses are written", () => {
    const home = visitorOf("2001:db8:12:34:1:2:3:4");
    for (const same of ["2001:db8:12:34::", "2001:db8:12:34::1", "2001:0DB8:0012:0034:ffff:ffff:ffff:ffff"]) {
      expect(visitorOf(same)).toBe(home);
    }
    expect(visitorOf("2001:db8:12:35:1:2:3:4")).not.toBe(home);
  });

  it("fills in the zeros that :: leaves out", () => {
    expect(visitorOf("2001:db8::1")).toBe(visitorOf("2001:db8:0:0:9:9:9:9"));
    expect(visitorOf("::1")).toBe(visitorOf("0:0:0:0:0:0:0:1"));
    expect(visitorOf("2001:db8::1")).not.toBe(visitorOf("2001:db8:0:1::1"));
  });
});

describe("openAnother", () => {
  it("allows the limit and no more", () => {
    let opened: number[] = [];
    for (let i = 0; i < 10; i++) opened = openAnother(opened, 1000 + i, 10)!;
    expect(opened).toHaveLength(10);
    expect(openAnother(opened, 1010, 10)).toBeNull();
  });

  it("never allows more than the limit in any minute", () => {
    const allowed: number[] = [];
    let opened: number[] = [];
    for (let now = 0; now < 300_000; now += 700) {
      const next = openAnother(opened, now, 10);
      if (next) allowed.push(now), (opened = next);
    }
    for (const from of allowed) expect(allowed.filter((at) => at >= from && at < from + 60_000).length).toBeLessThanOrEqual(10);
    expect(allowed.length).toBeGreaterThanOrEqual(50);
  });

  it("allows a table again as soon as the first one is forgotten", () => {
    const opened = Array.from({ length: 10 }, (_, i) => 1000 + i);
    expect(openAnother(opened, forgottenAt(1000) - 1, 10)).toBeNull();
    expect(openAnother(opened, forgottenAt(1000), 10)).toHaveLength(10);
  });
});
