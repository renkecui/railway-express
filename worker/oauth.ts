/**
 * Sign-in with Google and GitHub: the OAuth authorization-code flow with PKCE (S256), which both support.
 * Neither is asked for an email, a name or a photo. Only the id each gives the player is used, and the
 * provider's tokens are dropped as soon as that id is known.
 */
import type { Provider } from "../shared/types.ts";
import { base64url, sha256 } from "./session.ts";

/** Worker secrets, set by the owner with `wrangler secret put`. A provider without both is not offered. */
export interface OAuthSecrets {
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
}

interface Client { id: string; secret: string }

export function clientFor(env: OAuthSecrets, provider: Provider): Client | null {
  const [id, secret] = provider === "google"
    ? [env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET]
    : [env.GITHUB_CLIENT_ID, env.GITHUB_CLIENT_SECRET];
  return id && secret ? { id, secret } : null;
}

export const challengeFor = async (verifier: string) => base64url(await sha256(verifier));

/** Where the provider sends the player back: the address the owner registers with it. */
export const callbackUrl = (origin: string, provider: Provider) => `${origin}/api/auth/${provider}/callback`;

export function authorizeUrl(provider: Provider, client: Client, redirectUri: string, state: string, challenge: string): string {
  const url = new URL(provider === "google" ? "https://accounts.google.com/o/oauth2/v2/auth" : "https://github.com/login/oauth/authorize");
  const params: Record<string, string> = {
    client_id: client.id, redirect_uri: redirectUri, state, code_challenge: challenge, code_challenge_method: "S256",
  };
  // Google needs a scope; "openid" alone gives the id and nothing else. GitHub without one gives public data only.
  if (provider === "google") Object.assign(params, { response_type: "code", scope: "openid", prompt: "select_account" });
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return url.href;
}

export interface Exchange { code: string; verifier: string; redirectUri: string }

/** The player's id at the provider, or null if the sign-in did not work. */
export async function identify(provider: Provider, client: Client, exchange: Exchange, waitUntil: (work: Promise<unknown>) => void): Promise<string | null> {
  try {
    return provider === "google" ? await googleId(client, exchange) : await githubId(client, exchange, waitUntil);
  } catch {
    return null;
  }
}

async function googleId(client: Client, { code, verifier, redirectUri }: Exchange): Promise<string | null> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({
      grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri: redirectUri,
      client_id: client.id, client_secret: client.secret,
    }),
  });
  if (!response.ok) return null;
  const { id_token: idToken } = (await response.json()) as { id_token?: unknown };
  if (typeof idToken !== "string") return null;
  // It came straight from Google over HTTPS, in exchange for the client secret, so Google's own guide does not
  // ask for its signature to be checked; who it is from, who it is for and that it is current still are.
  const claims = decodeJwtPayload(idToken);
  if (!claims) return null;
  const { iss, aud, exp, sub } = claims;
  if (iss !== "https://accounts.google.com" && iss !== "accounts.google.com") return null;
  if (aud !== client.id || typeof exp !== "number" || exp * 1000 < Date.now()) return null;
  return typeof sub === "string" && sub ? sub : null;
}

async function githubId(client: Client, { code, verifier, redirectUri }: Exchange, waitUntil: (work: Promise<unknown>) => void): Promise<string | null> {
  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({ code, code_verifier: verifier, redirect_uri: redirectUri, client_id: client.id, client_secret: client.secret }),
  });
  if (!response.ok) return null;
  const { access_token: token } = (await response.json()) as { access_token?: unknown };
  if (typeof token !== "string" || !token) return null;
  const user = await fetch("https://api.github.com/user", {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": "railway-express", "X-GitHub-Api-Version": "2022-11-28" },
  });
  // The token is not needed again, so it is withdrawn; the player's approval of the app stays.
  waitUntil(fetch(`https://api.github.com/applications/${encodeURIComponent(client.id)}/token`, {
    method: "DELETE",
    headers: {
      Authorization: `Basic ${btoa(`${client.id}:${client.secret}`)}`, Accept: "application/vnd.github+json",
      "User-Agent": "railway-express", "Content-Type": "application/json", "X-GitHub-Api-Version": "2022-11-28",
    },
    body: JSON.stringify({ access_token: token }),
  }).catch(() => {}));
  if (!user.ok) return null;
  const { id } = (await user.json()) as { id?: unknown };
  return typeof id === "number" && Number.isSafeInteger(id) && id > 0 ? String(id) : null;
}

export function decodeJwtPayload(jwt: string): Record<string, unknown> | null {
  const payload = jwt.split(".")[1];
  if (!payload) return null;
  try {
    const binary = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const claims: unknown = JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0))));
    return claims && typeof claims === "object" && !Array.isArray(claims) ? (claims as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
