/**
 * Profiles, the provider ids that sign in to them, and sessions, kept in SQLite. Accounts (accounts.ts) runs it in
 * one Durable Object; the tests run it on Node's own SQLite. It knows nothing of HTTP, cookies or providers' APIs.
 *
 * Kept per profile: a random id, the username, the picture and when it was made. Per sign-in: the provider and the
 * id it gives the player, nothing else. Per session: a hash of its token and when it ends.
 */
import { PICTURES, PROVIDERS, type Picture, type Profile, type Provider } from "../shared/types.ts";
import { SESSION_DAYS } from "./session.ts";
import { checkUsername, usernameKey } from "./username.ts";

export type SqlValue = string | number | null | ArrayBuffer;
export interface Sql {
  exec(query: string, ...bindings: SqlValue[]): { toArray(): Record<string, SqlValue>[] };
}

/** A real provider, or the stand-in of local development and tests. */
export type LoginKind = Provider | "stand-in";

export interface Me { id: string; profile: Profile; /** The session was extended: send its cookie again. */ renewed: boolean }

export type Update = { ok: true; profile: Profile } | { ok: false; status: 400 | 401 | 409 | 429; error: string };

const DAY = 86_400_000;
/** Sessions of one profile beyond this many end, oldest first. */
const MAX_SESSIONS = 10;
/**
 * Changes to one profile in a day. Every one is a row written, and on the Free plan a day's writes are shared by the
 * whole account, the games included.
 */
export const CHANGES_A_DAY = 30;

/**
 * Each entry upgrades the database by one version; never change one that has shipped.
 * Later features add here: a train symbol on profiles, the emojis a player keeps ready, and so on.
 */
const MIGRATIONS: string[][] = [[
  `CREATE TABLE profiles (
    id TEXT PRIMARY KEY,
    username TEXT,
    username_key TEXT UNIQUE,
    picture TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    -- Changes since changes_from, for the daily limit.
    changes INTEGER NOT NULL DEFAULT 0,
    changes_from INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE logins (
    provider TEXT NOT NULL,
    subject TEXT NOT NULL,
    profile_id TEXT NOT NULL REFERENCES profiles (id),
    created_at INTEGER NOT NULL,
    PRIMARY KEY (provider, subject)
  )`,
  "CREATE INDEX logins_by_profile ON logins (profile_id)",
  `CREATE TABLE sessions (
    token_hash TEXT PRIMARY KEY,
    profile_id TEXT NOT NULL REFERENCES profiles (id),
    expires_at INTEGER NOT NULL
  )`,
  "CREATE INDEX sessions_by_profile ON sessions (profile_id)",
  "CREATE INDEX sessions_by_end ON sessions (expires_at)",
]];

const STAND_IN_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export class AccountBook {
  constructor(
    private readonly sql: Sql,
    /** Runs the work as one transaction. */
    private readonly atomically: <T>(work: () => T) => T,
    private readonly clock: () => number = Date.now,
  ) {
    this.sql.exec("CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL)");
    const version = Number(this.rows("SELECT version FROM schema_version")[0]?.version ?? 0);
    if (version >= MIGRATIONS.length) return;
    this.atomically(() => {
      for (const step of MIGRATIONS.slice(version)) for (const statement of step) this.sql.exec(statement);
      this.sql.exec("DELETE FROM schema_version");
      this.sql.exec("INSERT INTO schema_version (version) VALUES (?)", MIGRATIONS.length);
    });
  }

  /** Who a session belongs to, or null if it has ended or never was. A session in use lasts another 30 days. */
  me(session: string): Me | null {
    const now = this.clock();
    const row = this.rows("SELECT profile_id, expires_at FROM sessions WHERE token_hash = ?", session)[0];
    if (!row) return null;
    const id = String(row.profile_id);
    if (Number(row.expires_at) <= now) {
      this.sql.exec("DELETE FROM sessions WHERE token_hash = ?", session);
      return null;
    }
    const profile = this.profile(id);
    if (!profile) return null;
    // At most one write a day for each session.
    const renewed = Number(row.expires_at) < now + (SESSION_DAYS - 1) * DAY;
    if (renewed) this.sql.exec("UPDATE sessions SET expires_at = ? WHERE token_hash = ?", now + SESSION_DAYS * DAY, session);
    return { id, profile, renewed };
  }

  /**
   * Signs in with the id a provider gave: to the profile that uses it, or to a new one without a username.
   * Starts the session and ends the one it replaces. Whether the profile still needs a username.
   */
  signIn(kind: LoginKind, subject: string, session: string, replaced: string | null): { named: boolean } {
    return this.atomically(() => {
      let id = this.owner(kind, subject);
      if (!id) {
        id = this.newProfile(null);
        this.addLogin(kind, subject, id);
      }
      if (replaced) this.sql.exec("DELETE FROM sessions WHERE token_hash = ?", replaced);
      this.startSession(id, session);
      return { named: this.profile(id)?.username != null };
    });
  }

  /** Lets the profile of this session also sign in with another provider. */
  link(session: string, kind: LoginKind, subject: string): "linked" | "taken" | "already" | "signed out" {
    const me = this.me(session);
    if (!me) return "signed out";
    const owner = this.owner(kind, subject);
    if (owner === me.id) return "linked";
    if (owner) return "taken";
    if (this.rows("SELECT 1 FROM logins WHERE profile_id = ? AND provider = ?", me.id, kind).length) return "already";
    this.addLogin(kind, subject, me.id);
    return "linked";
  }

  /** Stops a provider signing in to this profile. Null if signed out; "last" if it is the only way in. */
  unlink(session: string, provider: Provider): Profile | "last" | null {
    const me = this.me(session);
    if (!me) return null;
    const logins = this.rows("SELECT provider FROM logins WHERE profile_id = ?", me.id);
    if (!logins.some((l) => l.provider === provider)) return me.profile;
    if (logins.length < 2) return "last";
    this.sql.exec("DELETE FROM logins WHERE profile_id = ? AND provider = ?", me.id, provider);
    return this.profile(me.id);
  }

  /** Changes the username, the picture or both. Nothing changes unless all of it can. */
  update(session: string, changes: { username?: unknown; picture?: unknown }): Update {
    const me = this.me(session);
    if (!me) return { ok: false, status: 401, error: "Sign in again." };
    const { profile } = me;
    let { username } = profile;
    let key: string | null = null;
    if (changes.username !== undefined) {
      const check = checkUsername(changes.username);
      if (!check.ok) return { ok: false, status: 400, error: check.error };
      const holder = this.rows("SELECT id FROM profiles WHERE username_key = ?", check.key)[0];
      if (holder && holder.id !== me.id) return { ok: false, status: 409, error: `The username ${check.name} is taken. Try another.` };
      ({ name: username, key } = check);
    }
    if (changes.picture !== undefined && !PICTURES.includes(changes.picture as Picture)) {
      return { ok: false, status: 400, error: "There is no such picture." };
    }
    const picture = (changes.picture as Picture | undefined) ?? profile.picture;
    if (username === profile.username && picture === profile.picture) return { ok: true, profile };

    const now = this.clock();
    const counted = this.rows("SELECT changes, changes_from FROM profiles WHERE id = ?", me.id)[0]!;
    const fresh = Number(counted.changes_from) <= now - DAY;
    const done = fresh ? 0 : Number(counted.changes);
    if (done >= CHANGES_A_DAY) return { ok: false, status: 429, error: "That is enough changes for today. Try again tomorrow." };
    this.sql.exec(
      `UPDATE profiles SET username = ?, username_key = COALESCE(?, username_key), picture = ?, changes = ?, changes_from = ? WHERE id = ?`,
      username, key, picture, done + 1, fresh ? now : Number(counted.changes_from), me.id);
    return { ok: true, profile: this.profile(me.id)! };
  }

  signOut(session: string): void {
    this.sql.exec("DELETE FROM sessions WHERE token_hash = ?", session);
  }

  /** A new profile for the stand-in sign-in, with a username of its own. */
  standIn(session: string): Profile {
    return this.atomically(() => {
      let name: string;
      do name = `Tester ${Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => STAND_IN_LETTERS[b & 31]).join("")}`;
      while (this.rows("SELECT 1 FROM profiles WHERE username_key = ?", usernameKey(name)).length);
      const id = this.newProfile(name);
      this.addLogin("stand-in", crypto.randomUUID(), id);
      this.startSession(id, session);
      return this.profile(id)!;
    });
  }

  /** Deletes ended sessions. Whether any are left. */
  sweep(): boolean {
    this.sql.exec("DELETE FROM sessions WHERE expires_at <= ?", this.clock());
    return this.rows("SELECT 1 FROM sessions LIMIT 1").length > 0;
  }

  private profile(id: string): Profile | null {
    const row = this.rows("SELECT username, picture FROM profiles WHERE id = ?", id)[0];
    if (!row) return null;
    const kinds = new Set(this.rows("SELECT provider FROM logins WHERE profile_id = ?", id).map((l) => l.provider));
    return {
      username: row.username === null ? null : String(row.username),
      picture: PICTURES.includes(row.picture as Picture) ? (row.picture as Picture) : PICTURES[0],
      logins: PROVIDERS.filter((p) => kinds.has(p)),
    };
  }

  private owner(kind: LoginKind, subject: string): string | null {
    const row = this.rows("SELECT profile_id FROM logins WHERE provider = ? AND subject = ?", kind, subject)[0];
    return row ? String(row.profile_id) : null;
  }

  private newProfile(username: string | null): string {
    const id = crypto.randomUUID();
    const picture = PICTURES[crypto.getRandomValues(new Uint8Array(1))[0]! % PICTURES.length]!;
    const key = username === null ? null : usernameKey(username);
    this.sql.exec("INSERT INTO profiles (id, username, username_key, picture, created_at) VALUES (?, ?, ?, ?, ?)",
      id, username, key, picture, this.clock());
    return id;
  }

  private addLogin(kind: LoginKind, subject: string, profile: string) {
    this.sql.exec("INSERT INTO logins (provider, subject, profile_id, created_at) VALUES (?, ?, ?, ?)", kind, subject, profile, this.clock());
  }

  private startSession(profile: string, session: string) {
    this.sql.exec("INSERT INTO sessions (token_hash, profile_id, expires_at) VALUES (?, ?, ?)", session, profile, this.clock() + SESSION_DAYS * DAY);
    this.sql.exec(`DELETE FROM sessions WHERE profile_id = ? AND token_hash NOT IN
      (SELECT token_hash FROM sessions WHERE profile_id = ? ORDER BY expires_at DESC LIMIT ?)`, profile, profile, MAX_SESSIONS);
  }

  private rows(query: string, ...bindings: SqlValue[]) {
    return this.sql.exec(query, ...bindings).toArray();
  }
}
