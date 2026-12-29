import { CODE_PATTERN } from "../shared/types.ts";
import type { Room } from "./room.ts";

export { Room } from "./room.ts";

export interface Env {
  ROOMS: DurableObjectNamespace<Room>;
  CREATE_LIMIT: RateLimit;
  /** Browser tests only; see vite.config.ts. */
  BOT_DELAY_MS?: number;
}

/** 32 characters, so the low five bits of a random byte pick one without bias. */
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/rooms" && request.method === "POST") {
      return isForeignOrigin(request, url) ? fail(403, "Wrong origin") : createRoom(request, env);
    }
    const code = /^\/api\/rooms\/([^/]+)\/ws$/.exec(url.pathname)?.[1];
    if (code && CODE_PATTERN.test(code) && request.method === "GET") {
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return fail(426, "Expected a WebSocket");
      if (isForeignOrigin(request, url)) return fail(403, "Wrong origin");
      return env.ROOMS.getByName(code).fetch(request);
    }
    return fail(404, "Not found");
  },
} satisfies ExportedHandler<Env>;

async function createRoom(request: Request, env: Env): Promise<Response> {
  const key = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const { success } = await env.CREATE_LIMIT.limit({ key });
  if (!success) return fail(429, "Too many new rooms. Try again in a minute.");
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = randomCode();
    if (await env.ROOMS.getByName(code).create(code)) return Response.json({ code }, { status: 201 });
  }
  return fail(503, "Could not create a room. Try again.");
}

function randomCode(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (byte) => CODE_ALPHABET[byte & 31]).join("");
}

/** Browsers always send Origin with a WebSocket or a POST; a client without one is not a browser. */
function isForeignOrigin(request: Request, url: URL): boolean {
  const origin = request.headers.get("Origin");
  if (origin === null) return false;
  try {
    return new URL(origin).host !== url.host;
  } catch {
    return true;
  }
}

function fail(status: number, error: string): Response {
  return Response.json({ error }, { status });
}
