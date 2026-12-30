import { describe, expect, it } from "vitest";
import { cookie, isLoopback, readCookie, sessionCookie, tokenHash } from "../worker/session.ts";
import { standInAllowed } from "../worker/standIn.ts";
import { checkUsername, usernameKey } from "../worker/username.ts";
import { memoryBook } from "./sqlite.ts";

const DAY = 86_400_000;

describe("usernames", () => {
  it("allows letters and numbers of any script, with single marks between words", () => {
    for (const name of ["Ada", "ada l", "Zoë", "Mia_99", "J.R.R.Tolkien", "Jean-Luc", "李小龍", "Ὀδυσσεύς", "Ab"]) {
      expect(checkUsername(name)).toMatchObject({ ok: true, name });
    }
  });

  it("tidies spaces and refuses everything else, saying why", () => {
    expect(checkUsername("  Ada \t L  ")).toMatchObject({ ok: true, name: "Ada L" });
    expect(checkUsername("")).toEqual({ ok: false, error: "Choose a username." });
    expect(checkUsername(42)).toEqual({ ok: false, error: "Choose a username." });
    expect(checkUsername("A")).toMatchObject({ ok: false, error: expect.stringMatching(/at least 2/) });
    expect(checkUsername("A".repeat(21))).toMatchObject({ ok: false, error: expect.stringMatching(/at most 20/) });
    expect(checkUsername("A".repeat(20))).toMatchObject({ ok: true });
    for (const bad of ["Ada!", "-Ada", "Ada-", "Ada--L", "Ada _L", "Ada\u200bL", "Ada\u202eL", "<b>", "Ada\u0000", "Ze\u0301\u0300\u0302\u0303\u0304"]) {
      expect(checkUsername(bad).ok, bad).toBe(false);
    }
  });

  it("counts characters, not code units", () => {
    expect(checkUsername("𝒜".repeat(20))).toMatchObject({ ok: true });
  });

  it("treats case, width and the marks between words as the same name", () => {
    const key = usernameKey("Ada L");
    for (const same of ["ada l", "ADA_L", "AdaL", "ａｄａ ｌ", "a.d.a-l"]) expect(usernameKey(same)).toBe(key);
    expect(usernameKey("Straße")).toBe(usernameKey("STRASSE"));
    expect(usernameKey("Ada M")).not.toBe(key);
  });
});

describe("the account book", () => {
  it("makes a profile on the first sign-in and finds it again on the next", () => {
    const book = memoryBook();
    expect(book.signIn("google", "g-1", "s1", null)).toEqual({ named: false });
    const first = book.me("s1")!;
    expect(first.profile).toMatchObject({ username: null, logins: ["google"] });
    expect(book.signIn("google", "g-1", "s2", null)).toEqual({ named: false });
    expect(book.me("s2")!.id).toBe(first.id);
    book.signIn("github", "g-1", "s3", null);
    expect(book.me("s3")!.id).not.toBe(first.id);
  });

  it("keeps usernames unique, ignoring case, and says which one is taken", () => {
    const book = memoryBook();
    book.signIn("google", "a", "ada", null);
    book.signIn("github", "b", "bo", null);
    expect(book.update("ada", { username: "Ada L" })).toMatchObject({ ok: true, profile: { username: "Ada L" } });
    expect(book.update("bo", { username: "ada_l" })).toEqual({ ok: false, status: 409, error: "The username ada_l is taken. Try another." });
    expect(book.update("ada", { username: "ADA L" })).toMatchObject({ ok: true, profile: { username: "ADA L" } });
    expect(book.update("ada", { username: "Ada Lovelace" })).toMatchObject({ ok: true });
    expect(book.update("bo", { username: "Ada L" })).toMatchObject({ ok: true, profile: { username: "Ada L" } });
    expect(book.signIn("google", "a", "ada2", null)).toEqual({ named: true });
  });

  it("refuses a bad username or picture and changes nothing", () => {
    const book = memoryBook();
    book.signIn("google", "a", "ada", null);
    const before = book.me("ada")!.profile;
    expect(book.update("ada", { username: "x", picture: "engine" })).toMatchObject({ ok: false, status: 400 });
    expect(book.update("ada", { picture: "selfie.png" })).toEqual({ ok: false, status: 400, error: "There is no such picture." });
    expect(book.me("ada")!.profile).toEqual(before);
    expect(book.update("ada", { picture: "lighthouse" })).toMatchObject({ ok: true, profile: { picture: "lighthouse" } });
    expect(book.update("nobody", { picture: "lighthouse" })).toMatchObject({ ok: false, status: 401 });
  });

  // it("allows 30 changes to a profile a day, and saving no change costs nothing", () => {
  //   let now = 5_000_000;
  //   const book = memoryBook(() => now);
  //   book.signIn("google", "a", "ada", null);
  //   for (let i = 0; i < 30; i++) expect(book.update("ada", { username: `Ada ${i}` }).ok).toBe(true);
  //   expect(book.update("ada", { username: "Ada 29" }).ok).toBe(true);
  //   expect(book.update("ada", { picture: "star" })).toEqual({ ok: false, status: 429, error: "That is enough changes for today. Try again tomorrow." });
  //   now += DAY + 1;
  //   expect(book.update("ada", { picture: "star" })).toMatchObject({ ok: true, profile: { username: "Ada 29", picture: "star" } });
  // });

  it("lets one profile sign in with both providers, but not with another profile's", () => {
    const book = memoryBook();
    book.signIn("google", "ada-g", "ada", null);
    book.signIn("github", "bo-h", "bo", null);
    expect(book.link("ada", "github", "bo-h")).toBe("taken");
    expect(book.link("ada", "github", "ada-h")).toBe("linked");
    expect(book.link("ada", "github", "ada-h")).toBe("linked");
    expect(book.link("ada", "github", "ada-h2")).toBe("already");
    expect(book.link("gone", "github", "x")).toBe("signed out");
    expect(book.me("ada")!.profile.logins).toEqual(["google", "github"]);
    book.signIn("github", "ada-h", "ada-again", null);
    expect(book.me("ada-again")!.id).toBe(book.me("ada")!.id);

    expect(book.unlink("ada", "google")).toMatchObject({ logins: ["github"] });
    expect(book.unlink("ada", "github")).toBe("last");
    expect(book.me("ada")!.profile.logins).toEqual(["github"]);
    expect(book.unlink("gone", "github")).toBeNull();
  });

  it("ends sessions on sign-out, after 30 quiet days, and beyond ten a profile", () => {
    let now = 1_000_000;
    const book = memoryBook(() => now);
    book.signIn("google", "a", "s0", null);
    expect(book.me("s0")!.renewed).toBe(false);
    now += 2 * DAY;
    expect(book.me("s0")!.renewed).toBe(true);
    expect(book.me("s0")!.renewed).toBe(false);
    now += 29 * DAY;
    expect(book.me("s0")).not.toBeNull();
    now += 30 * DAY;
    expect(book.me("s0")).toBeNull();

    for (let i = 1; i <= 11; i++) {
      now += 1;
      book.signIn("google", "a", `s${i}`, null);
    }
    expect(book.me("s1")).toBeNull();
    expect(book.me("s2")).not.toBeNull();
    book.signOut("s2");
    expect(book.me("s2")).toBeNull();
    book.signIn("google", "a", "s12", "s3");
    expect(book.me("s3")).toBeNull();
    expect(book.sweep()).toBe(true);
    now += 31 * DAY;
    expect(book.sweep()).toBe(false);
  });

  it("gives each stand-in player a profile and a username of their own", () => {
    const book = memoryBook();
    const a = book.standIn("a");
    const b = book.standIn("b");
    expect(a.username).toMatch(/^Tester [A-Z2-9]{4}$/);
    expect(b.username).not.toBe(a.username);
    expect(a.logins).toEqual([]);
    expect(book.me("a")!.profile).toEqual(a);
  });
});

describe("session cookies", () => {
  const site = new URL("https://railway-express.pages.dev/api/me");
  const local = new URL("http://localhost:5199/api/me");

  it("cannot be read by scripts or sent by other sites, and are Secure but on plain local http", () => {
    expect(sessionCookie(site, "t")).toBe("rx_session=t; Path=/api; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax");
    expect(sessionCookie(local, "t")).toBe("rx_session=t; Path=/api; Max-Age=2592000; HttpOnly; SameSite=Lax");
    expect(cookie(new URL("http://railway-express.pages.dev/"), "x", "1", { path: "/", maxAge: 1 })).toContain("Secure");
    expect(cookie(new URL("https://localhost/"), "x", "1", { path: "/", maxAge: 1 })).toContain("Secure");
  });

  it("are read by name only", () => {
    const request = new Request("https://x.test/", { headers: { Cookie: "other=1; rx_session=abc; rx_session_x=2" } });
    expect(readCookie(request, "rx_session")).toBe("abc");
    expect(readCookie(request, "missing")).toBeNull();
    expect(readCookie(new Request("https://x.test/"), "rx_session")).toBeNull();
  });

  it("are stored only as a hash", async () => {
    expect(await tokenHash("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});

describe("the stand-in sign-in", () => {
  it("needs the setting and this machine, so it fails closed everywhere else", () => {
    const on = { DEV_SIGN_IN: "allow" };
    for (const host of ["http://localhost:5199/", "http://127.0.0.1:8787/", "http://[::1]:5199/"]) {
      expect(isLoopback(new URL(host))).toBe(true);
      expect(standInAllowed(on, new URL(host))).toBe(true);
      expect(standInAllowed({}, new URL(host))).toBe(false);
      for (const value of ["", "1", "true", "ALLOW", true, 1]) expect(standInAllowed({ DEV_SIGN_IN: value }, new URL(host))).toBe(false);
    }
    for (const host of ["https://railway-express.pages.dev/", "https://abc.railway-express.pages.dev/", "https://localhost.example/", "http://localhost.evil.test/"]) {
      expect(standInAllowed(on, new URL(host))).toBe(false);
    }
  });
});
