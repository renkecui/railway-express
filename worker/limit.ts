/** Who counts as one visitor when tables are limited, and when the next table is allowed. */

const WINDOW_MS = 60_000;

/**
 * One IPv4 address, or one IPv6 network. A single home or phone gets a whole /64 network, and could
 * otherwise use a new address for every table.
 */
export function visitorOf(address: string): string {
  if (!address.includes(":")) return address;
  const [start = "", end] = address.split("::");
  const groups = start ? start.split(":") : [];
  if (end !== undefined) {
    const last = end ? end.split(":") : [];
    while (groups.length + last.length < 8) groups.push("0");
    groups.push(...last);
  }
  return `${groups.slice(0, 4).map((group) => parseInt(group, 16).toString(16)).join(":")}::/64`;
}

/** When the visitor opened the tables that count, with one opened now. Null if that would be too many. */
export function openAnother(opened: readonly number[], now: number, limit: number): number[] | null {
  const counting = opened.filter((at) => at > now - WINDOW_MS);
  return counting.length < limit ? [...counting, now] : null;
}

/** From this moment on, a table opened now no longer counts. */
export const forgottenAt = (now: number) => now + WINDOW_MS;
