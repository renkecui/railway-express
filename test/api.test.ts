import { afterEach, describe, expect, it, vi } from "vitest";
import type { Account } from "../shared/types.ts";
import { handle, type AccountsStub, type Bindings } from "../worker/api.ts";
import { challengeFor } from "../worker/oauth.ts";
import { memoryBook } from "./sqlite.ts";

const SITE = "https://railway-express.pages.dev";
const LOCAL = "http://localhost:5199";

/** The Worker with its Durable Objects played in memory. Answers cross a copy, as they do over RPC. */
function server(settings: Partial<Bindings> = {}, { limit = true } = {}) {
  const book = memoryBook();
  const remote = (name: keyof AccountsStub) => async (...args: unknown[]) =>
    structuredClone((book[name] as (...a: unknown[]) => unknown).apply(book, args));
  const accounts = Object.fromEntries((["me", "signIn", "link", "unlink", "update", "signOut", "standIn"] as const)
    .map((name) => [name, remote(name)])) as unknown as AccountsStub;
  const created: string[] = [];
  const env: Bindings = {
    ROOMS: { getByName: (code) => ({ create: async () => (created.push(code), true), fetch: async () => new Response(null, { status: 101 }) }) },
    TABLE_LIMIT: { getByName: () => ({ take: async () => limit }) },
    ACCOUNTS: { getByName: () => accounts },
    ...settings,
  };
  const waiting: Promise<unknown>[] = [];
  const jar = new Map<string, string>();
  /** A browser on one site: it keeps cookies and sends its own Origin with a POST. */
  async function browse(path: string, init: RequestInit & { site?: string } = {}) {
    const site = init.site ?? SITE;
    const headers = new Headers(init.headers);
    if (jar.size) headers.set("Cookie", [...jar].map(([k, v]) => `${k}=${v}`).join("; "));
    if (init.method === "POST" && !headers.has("Origin")) headers.set("Origin", site);
    const response = await handle(new Request(site + path, { ...init, headers }), env, { waitUntil: (work) => waiting.push(work) });
    for (const line of response.headers.getSetCookie()) {
      const [pair = ""] = line.split(";");
      const [name = "", value = ""] = pair.split("=");
      if (/Max-Age=0/.test(line)) jar.delete(name);
      else jar.set(name, value);
    }
    return response;
  }
  return { book, env, created, jar, browse, waiting };
}

const post = (body?: unknown, headers: Record<string, string> = {}) =>
  ({ method: "POST", body: body === undefined ? undefined : JSON.stringify(body), headers }) as const;
const json = async <T,>(response: Response) => (await response.json()) as T;

afterEach(() => vi.unstubAllGlobals());

describe("creating a table", () => {
  it("is refused without a session, and makes no room", async () => {
    const { browse, created } = server();
    const response = await browse("/api/rooms", post());
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Sign in to create a table." });
    const forged = await browse("/api/rooms", post(undefined, { Cookie: `rx_session=${"A".repeat(43)}` }));
    expect(forged.status).toBe(401);
    expect(created).toEqual([]);
  });

  it("works when signed in, and the limit per visitor still holds", async () => {
    const local = server({ DEV_SIGN_IN: "allow" });
    expect((await local.browse("/api/auth/stand-in", { ...post(), site: LOCAL })).status).toBe(200);
    const made = await local.browse("/api/rooms", { ...post(), site: LOCAL });
    expect(made.status).toBe(201);
    expect(local.created).toEqual([(await json<{ code: string }>(made)).code]);

    const limited = server({ DEV_SIGN_IN: "allow" }, { limit: false });
    await limited.browse("/api/auth/stand-in", { ...post(), site: LOCAL });
    expect((await limited.browse("/api/rooms", { ...post(), site: LOCAL })).status).toBe(429);
    expect(limited.created).toEqual([]);
  });

  it("asks a new profile for a username first", async () => {
    const google = signInWithGoogle();
    await google.signIn("google-ada");
    const refused = await google.browse("/api/rooms", post());
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ error: "Choose a username to create a table." });
    expect((await google.browse("/api/me", post({ username: "Ada" }))).status).toBe(200);
    expect((await google.browse("/api/rooms", post())).status).toBe(201);
  });

  it("is refused from another site, signed in or not", async () => {
    const { browse, created } = server();
    expect((await browse("/api/rooms", post(undefined, { Origin: "https://evil.example" }))).status).toBe(403);
    expect((await browse("/api/me", post({ username: "Evil" }, { Origin: "https://evil.example" }))).status).toBe(403);
    expect((await browse("/api/auth/sign-out", post(undefined, { Origin: "null" }))).status).toBe(403);
    expect(created).toEqual([]);
  });
});

describe("the stand-in sign-in", () => {
  it("does not exist without the setting, or anywhere but this machine", async () => {
    expect((await server().browse("/api/auth/stand-in", { ...post(), site: LOCAL })).status).toBe(404);
    for (const value of ["1", "true", "yes"]) {
      expect((await server({ DEV_SIGN_IN: value }).browse("/api/auth/stand-in", { ...post(), site: LOCAL })).status).toBe(404);
    }
    const site = server({ DEV_SIGN_IN: "allow" });
    expect((await site.browse("/api/auth/stand-in", post())).status).toBe(404);
    expect(await json<Account>(await site.browse("/api/me"))).toEqual({ profile: null, providers: [], standIn: false });
  });

  it("signs in on this machine with the setting", async () => {
    const { browse, jar } = server({ DEV_SIGN_IN: "allow" });
    expect(await json<Account>(await browse("/api/me", { site: LOCAL }))).toMatchObject({ profile: null, standIn: true });
    const response = await browse("/api/auth/stand-in", { ...post(), site: LOCAL });
    expect(response.headers.getSetCookie()[0]).toMatch(/^rx_session=[\w-]{43}; Path=\/api; Max-Age=2592000; HttpOnly; SameSite=Lax$/);
    const first = jar.get("rx_session");
    expect((await json<Account>(await browse("/api/me", { site: LOCAL }))).profile?.username).toMatch(/^Tester /);
    await browse("/api/auth/stand-in", { ...post(), site: LOCAL });
    expect(jar.get("rx_session")).not.toBe(first);
  });
});

/** A fake Google and GitHub that accept any code and say who it belongs to. */
function signInWithGoogle(settings: Partial<Bindings> = {}) {
  const env = { GOOGLE_CLIENT_ID: "google-client", GOOGLE_CLIENT_SECRET: "google-secret", GITHUB_CLIENT_ID: "github-client", GITHUB_CLIENT_SECRET: "github-secret", ...settings };
  const site = server(env);
  const calls: { url: string; body: string }[] = [];
  let who = "";
  let audience = "google-client";
  vi.stubGlobal("fetch", async (input: string, init: RequestInit = {}) => {
    calls.push({ url: input, body: String(init.body ?? "") });
    if (input === "https://oauth2.googleapis.com/token") {
      const claims = { iss: "https://accounts.google.com", aud: audience, sub: who, exp: Date.now() / 1000 + 3600, email: "ignored@example.com" };
      return Response.json({ access_token: "a", id_token: `x.${btoa(JSON.stringify(claims)).replace(/=+$/, "")}.y` });
    }
    if (input === "https://github.com/login/oauth/access_token") return Response.json({ access_token: "gh-token" });
    if (input === "https://api.github.com/user") return Response.json({ id: Number(who), login: "ignored", avatar_url: "ignored" });
    return new Response(null, { status: 204 });
  });
  async function start(provider: "google" | "github", query = "") {
    const response = await site.browse(`/api/auth/${provider}${query}`);
    expect(response.status).toBe(302);
    const location = new URL(response.headers.get("Location")!);
    return { response, location, state: location.searchParams.get("state")! };
  }
  async function signIn(subject: string, provider: "google" | "github" = "google", query = "") {
    who = subject;
    const { state } = await start(provider, query);
    return site.browse(`/api/auth/${provider}/callback?code=the-code&state=${state}`);
  }
  return { ...site, calls, start, signIn, setAudience: (value: string) => (audience = value) };
}

describe("signing in with a provider", () => {
  it("sends the player to Google with a state and a PKCE challenge, asking for nothing but the id", async () => {
    const google = signInWithGoogle();
    const { response, location, state } = await google.start("google", "?then=/ABC234");
    expect(location.origin + location.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    const params = Object.fromEntries(location.searchParams);
    expect(params).toMatchObject({
      client_id: "google-client", redirect_uri: `${SITE}/api/auth/google/callback`, response_type: "code", scope: "openid", code_challenge_method: "S256",
    });
    expect(state).toMatch(/^[\w-]{32}$/);
    const pending = response.headers.getSetCookie()[0]!;
    expect(pending).toMatch(/; Path=\/api\/auth; Max-Age=600; HttpOnly; Secure; SameSite=Lax$/);
    const [, cookieState, verifier, , then] = /rx_sign_in=([^;]*)/.exec(pending)![1]!.split(".");
    expect(cookieState).toBe(state);
    expect(then).toBe("/ABC234");
    expect(params.code_challenge).toBe(await challengeFor(verifier!));
    expect(pending).not.toContain("google-secret");
  });

  it("sends GitHub players to GitHub with no scope", async () => {
    const { location } = await signInWithGoogle().start("github");
    expect(location.origin + location.pathname).toBe("https://github.com/login/oauth/authorize");
    expect(location.searchParams.has("scope")).toBe(false);
    expect(location.searchParams.get("code_challenge_method")).toBe("S256");
  });

  it("returns only to pages of the site", async () => {
    const google = signInWithGoogle();
    for (const then of ["https://evil.example/", "//evil.example", "/a/b", "/../x", "/%2F%2Fevil"]) {
      const { response } = await google.start("google", `?then=${encodeURIComponent(then)}`);
      expect(/rx_sign_in=[^;]*\.(\/[^.;]*)$/.exec(response.headers.getSetCookie()[0]!.split(";")[0]!)?.[1]).toBe("/");
    }
  });

  it("makes a profile, sends a new player to choose a username, and signs them in", async () => {
    const google = signInWithGoogle();
    const back = await google.signIn("google-ada");
    expect(back.headers.get("Location")).toBe("/profile");
    const cookies = back.headers.getSetCookie();
    expect(cookies[0]).toMatch(/^rx_sign_in=; Path=\/api\/auth; Max-Age=0/);
    expect(cookies[1]).toMatch(/^rx_session=[\w-]{43}; Path=\/api; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax$/);
    const token = google.calls.find((c) => c.url === "https://oauth2.googleapis.com/token")!;
    expect(new URLSearchParams(token.body).get("code_verifier")).toMatch(/^[\w-]{43}$/);
    expect(await json<Account>(await google.browse("/api/me"))).toMatchObject({
      profile: { username: null, logins: ["google"] }, providers: ["google", "github"], standIn: false,
    });
    await google.browse("/api/me", post({ username: "Ada" }));
    google.jar.clear();
    const again = await google.signIn("google-ada", "google", "?then=/ABC234");
    expect(again.headers.get("Location")).toBe("/ABC234");
    expect((await json<Account>(await google.browse("/api/me"))).profile?.username).toBe("Ada");
    expect(google.book.dump()).not.toMatch(/ignored|gh-token|the-code/);
    expect(google.book.dump()).toContain("google-ada");
  });

  it("refuses a return with the wrong state, without its cookie, or with a token for another app", async () => {
    const google = signInWithGoogle();
    const { state } = await google.start("google");
    const wrong = await google.browse(`/api/auth/google/callback?code=c&state=${state.replace(/./, (c) => (c === "a" ? "b" : "a"))}`);
    expect(wrong.headers.get("Location")).toBe("/?account=failed");
    expect(google.jar.has("rx_session")).toBe(false);

    await google.start("google");
    google.jar.delete("rx_sign_in");
    expect((await google.browse(`/api/auth/google/callback?code=c&state=${state}`)).headers.get("Location")).toBe("/?account=failed");

    google.setAudience("someone-else");
    expect((await google.signIn("google-ada")).headers.get("Location")).toBe("/?account=failed");
    expect(google.jar.has("rx_session")).toBe(false);

    const { state: cancelled } = await google.start("google");
    expect((await google.browse(`/api/auth/google/callback?error=access_denied&state=${cancelled}`)).headers.get("Location")).toBe("/?account=cancelled");
  });

  it("is limited per visitor, like new tables", async () => {
    const google = signInWithGoogle();
    google.env.TABLE_LIMIT = { getByName: (name) => ({ take: async () => !name.startsWith("sign-in ") }) };
    expect((await google.signIn("google-ada")).headers.get("Location")).toBe("/?account=busy");
    expect(google.jar.has("rx_session")).toBe(false);
    expect(google.calls).toEqual([]);
  });

  it("is not offered for a provider the owner has not set up", async () => {
    const half = server({ GOOGLE_CLIENT_ID: "only-the-id" });
    expect(await json<Account>(await half.browse("/api/me"))).toEqual({ profile: null, providers: [], standIn: false });
    expect((await half.browse("/api/auth/google")).headers.get("Location")).toBe("/?account=failed");
  });

  it("links GitHub to a Google profile, and refuses one that belongs to someone else", async () => {
    const google = signInWithGoogle();
    await google.signIn("42", "github");
    await google.browse("/api/me", post({ username: "Bo" }));
    google.jar.clear();
    await google.signIn("google-ada");
    expect((await google.signIn("42", "github", "?then=/profile&link=1")).headers.get("Location")).toBe("/profile?account=taken");
    expect((await google.signIn("7", "github", "?then=/profile&link=1")).headers.get("Location")).toBe("/profile");
    expect((await json<Account>(await google.browse("/api/me"))).profile?.logins).toEqual(["google", "github"]);
    expect(google.calls.some((c) => c.url === "https://api.github.com/applications/github-client/token")).toBe(true);

    const unlinked = await google.browse("/api/auth/unlink", post({ provider: "google" }));
    expect((await json<Account>(unlinked)).profile?.logins).toEqual(["github"]);
    const last = await google.browse("/api/auth/unlink", post({ provider: "github" }));
    expect(last.status).toBe(409);
  });

  it("says when a username is taken, and signs out", async () => {
    const google = signInWithGoogle();
    await google.signIn("a");
    await google.browse("/api/me", post({ username: "Ada L" }));
    google.jar.clear();
    await google.signIn("b");
    const taken = await google.browse("/api/me", post({ username: "ada l" }));
    expect(taken.status).toBe(409);
    expect(await taken.json()).toEqual({ error: "The username ada l is taken. Try another." });
    expect((await google.browse("/api/me", post({ picture: "compass" }))).status).toBe(200);

    const out = await google.browse("/api/auth/sign-out", post());
    expect(out.status).toBe(204);
    expect(out.headers.getSetCookie()[0]).toMatch(/^rx_session=; Path=\/api; Max-Age=0/);
    expect((await json<Account>(await google.browse("/api/me"))).profile).toBeNull();
    expect((await google.browse("/api/rooms", post())).status).toBe(401);
  });
});
