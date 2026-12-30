/** Who this browser is signed in as. The session itself is an HttpOnly cookie that scripts never see. */
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Account, AccountNotice, Profile, Provider } from "../shared/types.ts";

export type AccountState =
  | { status: "loading" }
  | { status: "ready"; account: Account }
  /** The server could not be reached; creating a table will say why. */
  | { status: "offline" };

let state: AccountState = { status: "loading" };
let asked = false;
const listeners = new Set<() => void>();

function set(next: AccountState) {
  state = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** The account, fetched once per page load and kept up to date by the calls below. */
export function useAccount(): AccountState {
  useEffect(() => {
    if (!asked) void refreshAccount();
  }, []);
  return useSyncExternalStore(subscribe, () => state);
}

export async function refreshAccount(): Promise<void> {
  asked = true;
  try {
    const response = await fetch("/api/me", { cache: "no-store" });
    if (!response.ok) throw new Error(String(response.status));
    set({ status: "ready", account: (await response.json()) as Account });
  } catch {
    set({ status: "offline" });
  }
}

async function send(path: string, body?: unknown): Promise<Response> {
  try {
    return await fetch(path, {
      method: "POST",
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Could not reach the server. Check your connection and try again.");
  }
}

/** Sends a change and takes the account it returns. Throws with a message to show. */
async function change(path: string, body?: unknown): Promise<Profile | null> {
  const response = await send(path, body);
  if (!response.ok) {
    if (response.status === 401) void refreshAccount();
    const error = ((await response.json().catch(() => null)) as { error?: string } | null)?.error;
    throw new Error(error ?? "That did not work. Try again.");
  }
  const account = (await response.json()) as Account;
  set({ status: "ready", account });
  return account.profile;
}

export const saveProfile = (changes: { username?: string; picture?: string }) => change("/api/me", changes);
export const unlink = (provider: Provider) => change("/api/auth/unlink", { provider });
export const standIn = () => change("/api/auth/stand-in");

export async function signOut(): Promise<void> {
  await send("/api/auth/sign-out");
  await refreshAccount();
}

/** A plain link to the provider, which comes back to then. With link, it adds the provider to this profile. */
export function signInHref(provider: Provider, then: string, link = false): string {
  return `/api/auth/${provider}?${new URLSearchParams({ then, ...(link && { link: "1" }) })}`;
}

const NOTICES: Record<AccountNotice, string> = {
  cancelled: "Sign-in was cancelled.",
  failed: "Sign-in did not work. Try again.",
  taken: "That account already belongs to another profile.",
  already: "Your profile already has an account there. Remove it first.",
  busy: "Too many sign-ins. Wait a minute and try again.",
};

/** What a sign-in that came back to this page has to say, from ?account= in its address. */
export function useNotice(): [string | null, (message: string | null) => void] {
  const [message, setMessage] = useState(() => {
    const notice = new URLSearchParams(window.location.search).get("account");
    return notice && Object.hasOwn(NOTICES, notice) ? NOTICES[notice as AccountNotice] : null;
  });
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has("account")) return;
    params.delete("account");
    const query = params.toString();
    window.history.replaceState(window.history.state, "", window.location.pathname + (query ? `?${query}` : ""));
  }, []);
  return [message, setMessage];
}
