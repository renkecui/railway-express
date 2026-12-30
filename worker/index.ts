import { handle } from "./api.ts";
import type { Accounts } from "./accounts.ts";
import type { OAuthSecrets } from "./oauth.ts";
import type { Room } from "./room.ts";
import type { STAND_IN_SETTING } from "./standIn.ts";
import type { TableLimit } from "./tableLimit.ts";

export { Accounts } from "./accounts.ts";
export { Room } from "./room.ts";
export { TableLimit } from "./tableLimit.ts";

export interface Env extends OAuthSecrets {
  ROOMS: DurableObjectNamespace<Room>;
  TABLE_LIMIT: DurableObjectNamespace<TableLimit>;
  ACCOUNTS: DurableObjectNamespace<Accounts>;
  /** Browser tests only; see vite.config.ts. */
  BOT_DELAY_MS?: number;
  TABLES_A_MINUTE?: number;
  /** Local development and tests only; see standIn.ts. */
  [STAND_IN_SETTING]?: string;
}

export default {
  fetch: (request, env, ctx) => handle(request, env, ctx),
} satisfies ExportedHandler<Env>;
