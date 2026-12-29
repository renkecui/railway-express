import { MAX_NAME } from "../shared/types.ts";

const BOT_NAMES = ["Wick", "Tallow", "Flint", "Cinder", "Marlow"];

/** Drops control, invisible and unpaired characters and extra spaces. May return "". */
export function cleanName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const clean = raw.normalize("NFC").replace(/\s+/gu, " ").replace(/\p{C}/gu, "").trim();
  return [...clean].slice(0, MAX_NAME).join("").trim();
}

export function distinctName(name: string, taken: string[]): string {
  const used = new Set(taken.map((n) => n.toLowerCase()));
  let candidate = name;
  for (let n = 2; used.has(candidate.toLowerCase()); n++) {
    const suffix = ` ${n}`;
    candidate = [...name].slice(0, MAX_NAME - suffix.length).join("").trim() + suffix;
  }
  return candidate;
}

export function botName(taken: string[]): string {
  const used = new Set(taken.map((n) => n.toLowerCase()));
  return BOT_NAMES.find((n) => !used.has(n.toLowerCase())) ?? distinctName("Wick", taken);
}
