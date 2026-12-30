import { DurableObject } from "cloudflare:workers";
import type { Profile, Provider } from "../shared/types.ts";
import { AccountBook, type LoginKind, type Me, type Update } from "./accountBook.ts";
import type { Env } from "./index.ts";
import { STAND_IN_SETTING, STAND_IN_VALUE } from "./standIn.ts";

/** Ended sessions are deleted once a day. */
const SWEEP_MS = 86_400_000;

/**
 * Every profile, in one SQLite-backed Durable Object named "accounts", so that a username is unique the moment it
 * is taken. Its methods are called over RPC by the Worker (api.ts), which alone reads cookies and talks to the
 * providers; session tokens arrive here only as hashes.
 */
export class Accounts extends DurableObject<Env> {
  private readonly book: AccountBook;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.book = new AccountBook(ctx.storage.sql, (work) => ctx.storage.transactionSync(work));
  }

  me(session: string): Me | null {
    return this.book.me(session);
  }

  async signIn(kind: LoginKind, subject: string, session: string, replaced: string | null): Promise<{ named: boolean }> {
    const result = this.book.signIn(kind, subject, session, replaced);
    await this.sweepLater();
    return result;
  }

  link(session: string, kind: LoginKind, subject: string): "linked" | "taken" | "already" | "signed out" {
    return this.book.link(session, kind, subject);
  }

  unlink(session: string, provider: Provider): Profile | "last" | null {
    return this.book.unlink(session, provider);
  }

  update(session: string, changes: { username?: unknown; picture?: unknown }): Update {
    return this.book.update(session, changes);
  }

  signOut(session: string): void {
    this.book.signOut(session);
  }

  /** The Worker checks the setting and the host first; this is a second lock on the same door. */
  async standIn(session: string): Promise<Profile> {
    if (this.env[STAND_IN_SETTING] !== STAND_IN_VALUE) throw new Error("The stand-in sign-in is off.");
    const profile = this.book.standIn(session);
    await this.sweepLater();
    return profile;
  }

  override async alarm(): Promise<void> {
    if (this.book.sweep()) await this.ctx.storage.setAlarm(Date.now() + SWEEP_MS);
  }

  private async sweepLater() {
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now() + SWEEP_MS);
  }
}
