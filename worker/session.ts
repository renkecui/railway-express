/** Session and sign-in cookies, and the random values behind them. */

export const SESSION_COOKIE = "rx_session";
/** Holds the state and PKCE verifier of a sign-in on its way to the provider and back. */
export const PENDING_COOKIE = "rx_sign_in";
export const SESSION_DAYS = 30;
export const PENDING_SECONDS = 600;

/** 32 random bytes as base64url: 43 characters. */
export function randomToken(bytes = 32): string {
  return base64url(crypto.getRandomValues(new Uint8Array(bytes)));
}

export function base64url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

/** Only this hash of a session token is stored, so the stored sessions cannot be used to sign in. */
export async function tokenHash(token: string): Promise<string> {
  return Array.from(await sha256(token), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Compares secrets in time that does not depend on where they differ. */
export function sameSecret(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

export function readCookie(request: Request, name: string): string | null {
  for (const part of (request.headers.get("Cookie") ?? "").split(";")) {
    const at = part.indexOf("=");
    if (at > 0 && part.slice(0, at).trim() === name) return part.slice(at + 1).trim() || null;
  }
  return null;
}

/** The development server on this machine, which is the only place without HTTPS. */
export function isLoopback(url: URL): boolean {
  return url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]";
}

/**
 * A cookie that scripts cannot read and other sites cannot send, except on a plain link to this one (which is how
 * the provider returns). Secure everywhere but plain http on this machine, where some browsers would drop it.
 */
export function cookie(url: URL, name: string, value: string, { path, maxAge }: { path: string; maxAge: number }): string {
  const secure = url.protocol === "https:" || !isLoopback(url);
  return `${name}=${value}; Path=${path}; Max-Age=${maxAge}; HttpOnly;${secure ? " Secure;" : ""} SameSite=Lax`;
}

export const sessionCookie = (url: URL, token: string) => cookie(url, SESSION_COOKIE, token, { path: "/api", maxAge: SESSION_DAYS * 86_400 });
export const endedSession = (url: URL) => cookie(url, SESSION_COOKIE, "", { path: "/api", maxAge: 0 });
export const pendingCookie = (url: URL, value: string) => cookie(url, PENDING_COOKIE, value, { path: "/api/auth", maxAge: PENDING_SECONDS });
export const endedPending = (url: URL) => cookie(url, PENDING_COOKIE, "", { path: "/api/auth", maxAge: 0 });
