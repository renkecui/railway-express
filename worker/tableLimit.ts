import { DurableObject } from "cloudflare:workers";
import type { Env } from "./index.ts";
import { forgottenAt, openAnother } from "./limit.ts";

/** Browser tests allow more; see vite.config.ts. */
const TABLES_A_MINUTE = 10;

/**
 * Counts the tables one visitor opens. Each visitor has an object of their own, so the count is exact;
 * Cloudflare's own rate limit is only approximate, and let dozens through. The count is stored, because an
 * object loses its memory after ten quiet seconds.
 */
export class TableLimit extends DurableObject<Env> {
  /** Whether the visitor may open a table now. A yes counts as one opened. */
  take(): boolean {
    const now = Date.now();
    const { kv } = this.ctx.storage;
    const opened = openAnother(kv.get<number[]>("opened") ?? [], now, this.env.TABLES_A_MINUTE ?? TABLES_A_MINUTE);
    if (!opened) return false;
    kv.put("opened", opened);
    void this.ctx.storage.setAlarm(forgottenAt(now));
    return true;
  }

  /** A minute after the last table, nothing counts any more. */
  override async alarm(): Promise<void> {
    await this.ctx.storage.deleteAll();
  }
}
