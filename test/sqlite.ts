/// <reference types="node" />
// The SQLite of a Durable Object, played by Node's own, so that the account book runs in the tests as it does on Cloudflare.
import { DatabaseSync } from "node:sqlite";
import { AccountBook, type Sql, type SqlValue } from "../worker/accountBook.ts";

/** An account book in memory; dump() gives everything it stored, to check what is kept. */
export function memoryBook(clock: () => number = Date.now): AccountBook & { dump(): string } {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  const sql: Sql = {
    exec: (query: string, ...bindings: SqlValue[]) => {
      const rows = db.prepare(query).all(...(bindings as (string | number | null)[])) as Record<string, SqlValue>[];
      return { toArray: () => rows };
    },
  };
  const atomically = <T,>(work: () => T): T => {
    db.exec("BEGIN");
    try {
      const result = work();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  };
  const dump = () => {
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[];
    return JSON.stringify(Object.fromEntries(tables.map(({ name }) => [name, db.prepare(`SELECT * FROM "${name}"`).all()])));
  };
  return Object.assign(new AccountBook(sql, atomically, clock), { dump });
}
