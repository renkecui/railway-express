/**
 * Everything under /api: tables, and the accounts that create them. It uses no Cloudflare types, so the tests can
 * run it with stand-ins for the Durable Objects.
 */
import { CODE_PATTERN, PROVIDERS, type Account, type AccountNotice, type Provider } from "../shared/types.ts";
import type { AccountBook } from "./accountBook.ts";
import { visitorOf } from "./limit.ts";
import { authorizeUrl, callbackUrl, challengeFor, clientFor, identify, type OAuthSecrets } from "./oauth.ts";
import {
  endedPending, endedSession, PENDING_COOKIE, pendingCookie, randomToken, readCookie, sameSecret, SESSION_COOKIE,
  sessionCookie, tokenHash,
} from "./session.ts";
import { STAND_IN_SETTING, standInAllowed } from "./standIn.ts";

/** What a Durable Object's methods look like from the Worker: every answer arrives later. */
type Remote<T> = { [K in keyof T]: T[K] extends (...args: infer A) => infer R ? (...args: A) => Promise<Awaited<R>> : never };
export type AccountsStub = Remote<Pick<AccountBook, "me" | "signIn" | "link" | "unlink" | "update" | "signOut" | "standIn">>;

export interface Bindings extends OAuthSecrets {
  ROOMS: { getByName(name: string): { create(code: string): Promise<boolean>; fetch(request: Request): Promise<Response> } };
  TABLE_LIMIT: { getByName(name: string): { take(): Promise<boolean> } };
  ACCOUNTS: { getByName(name: string): AccountsStub };
  /** Local development and tests only; see standIn.ts. */
  [STAND_IN_SETTING]?: string;
}

export interface Context { waitUntil(work: Promise<unknown>): void }

/** 32 characters, so the low five bits of a random byte pick one without bias. */
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** Pages a sign-in may return to: the start, a table or the profile. Nothing else, so it cannot be sent elsewhere. */
const RETURN_PATH = /^\/(?:[A-Za-z0-9]{1,12})?$/;
const SESSION_TOKEN = /^[A-Za-z0-9_-]{43}$/;
const MAX_BODY = 2000;

export async function handle(request: Request, env: Bindings, ctx: Context): Promise<Response> {
  const url = new URL(request.url);
  const { pathname } = url;
  const method = request.method;
  if (method === "POST" && isForeignOrigin(request, url)) return fail(403, "Wrong origin");
  const accounts = () => env.ACCOUNTS.getByName("accounts");

  if (pathname === "/api/rooms" && method === "POST") return createRoom(request, env, accounts());
  const code = /^\/api\/rooms\/([^/]+)\/ws$/.exec(pathname)?.[1];
  if (code && CODE_PATTERN.test(code) && method === "GET") {
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return fail(426, "Expected a WebSocket");
    if (isForeignOrigin(request, url)) return fail(403, "Wrong origin");
    return env.ROOMS.getByName(code).fetch(request);
  }

  if (pathname === "/api/me" && method === "GET") return showAccount(request, url, env, accounts());
  if (pathname === "/api/me" && method === "POST") return updateProfile(request, url, env, accounts());
  if (pathname === "/api/auth/sign-out" && method === "POST") return signOut(request, url, accounts());
  if (pathname === "/api/auth/unlink" && method === "POST") return unlink(request, url, env, accounts());
  if (pathname === "/api/auth/stand-in" && method === "POST") return standIn(request, url, env, accounts());
  const [, provider, callback] = /^\/api\/auth\/([a-z]+)(\/callback)?$/.exec(pathname) ?? [];
  if (isProvider(provider) && method === "GET") {
    return callback ? finishSignIn(request, url, env, ctx, accounts(), provider) : startSignIn(url, env, provider);
  }
  return fail(404, "Not found");
}

// ---- Tables ----

async function createRoom(request: Request, env: Bindings, accounts: AccountsStub): Promise<Response> {
  const session = await sessionOf(request);
  const me = session ? await accounts.me(session) : null;
  if (!me) return fail(401, "Sign in to create a table.");
  if (me.profile.username === null) return fail(403, "Choose a username to create a table.");
  const visitor = visitorOf(request.headers.get("CF-Connecting-IP") ?? "unknown");
  if (!(await env.TABLE_LIMIT.getByName(visitor).take())) return fail(429, "Too many new rooms. Try again in a minute.");
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = randomCode();
    if (await env.ROOMS.getByName(code).create(code)) return Response.json({ code }, { status: 201 });
  }
  return fail(503, "Could not create a room. Try again.");
}

function randomCode(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (byte) => CODE_ALPHABET[byte & 31]).join("");
}

// ---- Accounts ----

async function showAccount(request: Request, url: URL, env: Bindings, accounts: AccountsStub): Promise<Response> {
  const token = sessionToken(request);
  const me = token ? await accounts.me(await tokenHash(token)) : null;
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (token && !me) headers.append("Set-Cookie", endedSession(url));
  if (token && me?.renewed) headers.append("Set-Cookie", sessionCookie(url, token));
  return Response.json(account(url, env, me?.profile ?? null), { headers });
}

async function updateProfile(request: Request, url: URL, env: Bindings, accounts: AccountsStub): Promise<Response> {
  const session = await sessionOf(request);
  if (!session) return fail(401, "Sign in again.");
  const body = await readBody(request);
  if (!body) return fail(400, "That is not a change to a profile.");
  const result = await accounts.update(session, { username: body.username, picture: body.picture });
  return result.ok ? Response.json(account(url, env, result.profile)) : fail(result.status, result.error);
}

async function signOut(request: Request, url: URL, accounts: AccountsStub): Promise<Response> {
  const session = await sessionOf(request);
  if (session) await accounts.signOut(session);
  return new Response(null, { status: 204, headers: { "Set-Cookie": endedSession(url) } });
}

async function unlink(request: Request, url: URL, env: Bindings, accounts: AccountsStub): Promise<Response> {
  const session = await sessionOf(request);
  if (!session) return fail(401, "Sign in again.");
  const provider = (await readBody(request))?.provider;
  if (!isProvider(provider)) return fail(400, "There is no such way to sign in.");
  const result = await accounts.unlink(session, provider);
  if (result === null) return fail(401, "Sign in again.");
  if (result === "last") return fail(409, "This is the only way to sign in to your profile, so it stays.");
  return Response.json(account(url, env, result));
}

/** Signs in as a new test player, without a provider. Answers as if it did not exist unless it is allowed. */
async function standIn(request: Request, url: URL, env: Bindings, accounts: AccountsStub): Promise<Response> {
  if (!standInAllowed(env, url)) return fail(404, "Not found");
  const replaced = await sessionOf(request);
  if (replaced) await accounts.signOut(replaced);
  const token = randomToken();
  const profile = await accounts.standIn(await tokenHash(token));
  return Response.json(account(url, env, profile), { headers: { "Set-Cookie": sessionCookie(url, token), "Cache-Control": "no-store" } });
}

const account = (url: URL, env: Bindings, profile: Account["profile"]): Account => ({
  profile,
  providers: PROVIDERS.filter((p) => clientFor(env, p)),
  standIn: standInAllowed(env, url),
});

// ---- Signing in with a provider ----

/** What the browser keeps while the player is at the provider. Its parts never contain a dot. */
interface Pending { provider: Provider; state: string; verifier: string; link: boolean; then: string }

async function startSignIn(url: URL, env: Bindings, provider: Provider): Promise<Response> {
  const then = returnPath(url.searchParams.get("then"));
  const client = clientFor(env, provider);
  if (!client) return back(url, then, "failed");
  const pending: Pending = { provider, state: randomToken(24), verifier: randomToken(32), link: url.searchParams.get("link") === "1", then };
  const challenge = await challengeFor(pending.verifier);
  return new Response(null, {
    status: 302,
    headers: {
      Location: authorizeUrl(provider, client, callbackUrl(url.origin, provider), pending.state, challenge),
      "Set-Cookie": pendingCookie(url, [pending.provider, pending.state, pending.verifier, pending.link ? "link" : "in", pending.then].join(".")),
      "Cache-Control": "no-store",
    },
  });
}

async function finishSignIn(request: Request, url: URL, env: Bindings, ctx: Context, accounts: AccountsStub, provider: Provider): Promise<Response> {
  const pending = readPending(readCookie(request, PENDING_COOKIE));
  if (!pending || pending.provider !== provider) return back(url, "/", "failed");
  const { then } = pending;
  if (url.searchParams.has("error")) return back(url, then, "cancelled");
  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  const client = clientFor(env, provider);
  if (!state || !code || !client || !sameSecret(state, pending.state)) return back(url, then, "failed");
  // Each sign-in writes a session. The objects that count new tables per visitor count these too, under other names.
  const visitor = visitorOf(request.headers.get("CF-Connecting-IP") ?? "unknown");
  if (!(await env.TABLE_LIMIT.getByName(`sign-in ${visitor}`).take())) return back(url, then, "busy");
  try {
    const subject = await identify(provider, client, { code, verifier: pending.verifier, redirectUri: callbackUrl(url.origin, provider) },
      (work) => ctx.waitUntil(work));
    if (!subject) return back(url, then, "failed");
    const current = await sessionOf(request);
    if (pending.link) {
      const linked = current ? await accounts.link(current, provider, subject) : "signed out";
      return back(url, then, linked === "linked" ? null : linked === "signed out" ? "failed" : linked);
    }
    const token = randomToken();
    const { named } = await accounts.signIn(provider, subject, await tokenHash(token), current);
    return back(url, named ? then : "/profile", null, sessionCookie(url, token));
  } catch {
    return back(url, then, "failed");
  }
}

function readPending(value: string | null): Pending | null {
  const [provider, state, verifier, link, then] = value?.split(".") ?? [];
  if (!isProvider(provider) || !state || !verifier || (link !== "link" && link !== "in") || !then || !RETURN_PATH.test(then)) return null;
  return { provider, state, verifier, link: link === "link", then };
}

/** Back to a page of the site, ending the sign-in on its way. */
function back(url: URL, then: string, notice: AccountNotice | null, session?: string): Response {
  const headers = new Headers({ Location: notice ? `${then}?account=${notice}` : then, "Cache-Control": "no-store" });
  headers.append("Set-Cookie", endedPending(url));
  if (session) headers.append("Set-Cookie", session);
  return new Response(null, { status: 302, headers });
}

const returnPath = (path: string | null) => (path && RETURN_PATH.test(path) ? path : "/");

// ---- Helpers ----

const isProvider = (value: unknown): value is Provider => PROVIDERS.includes(value as Provider);

function sessionToken(request: Request): string | null {
  const token = readCookie(request, SESSION_COOKIE);
  return token && SESSION_TOKEN.test(token) ? token : null;
}

async function sessionOf(request: Request): Promise<string | null> {
  const token = sessionToken(request);
  return token ? tokenHash(token) : null;
}

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return null;
    const body: unknown = JSON.parse(text);
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Browsers always send Origin with a WebSocket or a POST; a client without one is not a browser. */
function isForeignOrigin(request: Request, url: URL): boolean {
  const origin = request.headers.get("Origin");
  if (origin === null) return false;
  try {
    return new URL(origin).host !== url.host;
  } catch {
    return true;
  }
}

function fail(status: number, error: string): Response {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}
