import { MAX_USERNAME, MIN_USERNAME } from "../shared/types.ts";

/** One letter or digit of any script, with at most three accents on it. */
const UNIT = String.raw`[\p{L}\p{Nd}]\p{M}{0,3}`;
/** Words of letters and digits, with one space, dot, dash or underscore between them. */
const SHAPE = new RegExp(String.raw`^(?:${UNIT})+(?:[ ._\-](?:${UNIT})+)*$`, "u");

export type UsernameCheck = { ok: true; name: string; key: string } | { ok: false; error: string };

/** The username as it is kept and shown, and its key, or why it cannot be one. */
export function checkUsername(raw: unknown): UsernameCheck {
  const name = typeof raw === "string" ? raw.normalize("NFC").replace(/\s+/gu, " ").trim() : "";
  const length = [...name].length;
  if (length === 0) return { ok: false, error: "Choose a username." };
  if (length < MIN_USERNAME) return { ok: false, error: `A username has at least ${MIN_USERNAME} characters.` };
  if (length > MAX_USERNAME) return { ok: false, error: `A username has at most ${MAX_USERNAME} characters.` };
  if (!SHAPE.test(name)) {
    return { ok: false, error: "Use letters and numbers, with a single space, dot, dash or underscore between words." };
  }
  return { ok: true, name, key: usernameKey(name) };
}

/**
 * Two usernames are the same if their keys are: case, the width of a character and the marks between
 * words do not count, so "Ada L", "ada_l" and "ADAL" are one name.
 */
export function usernameKey(name: string): string {
  return name.normalize("NFKC").toUpperCase().toLowerCase().normalize("NFKC").replace(/[ ._-]/g, "");
}
