import { DurableObject } from "cloudflare:workers";
import { applyAction, createGame, RULES_VERSION, viewFor, waitingOn, type GameState } from "../shared/game.ts";
import { MAX_SEATS, type ClientMessage, type PlayerId, type RoomView, type ServerMessage, type Voyage } from "../shared/types.ts";
import { HOME, seatsFor } from "../shared/catalogue.ts";
import { checkVoyage } from "../shared/expansions/index.ts";
import { isOffered } from "../shared/withheld.ts";
import { autoplay } from "./autoplay.ts";
import type { Env } from "./index.ts";
import { botName, cleanName, distinctName } from "./names.ts";

/** Bots take their time, so that people can follow. Browser tests set a shorter one. */
const BOT_DELAY_MS = 900;
const BOT_RETRY_MS = 60_000;
const ROOM_LIFETIME_MS = 14 * 24 * 60 * 60 * 1000;
/** Clients ping every 20 s, or about once a minute from a background tab. */
const SILENT_MS = 150_000;
const PRESENCE_CHECK_MS = 60_000;
const MAX_FRAME_BYTES = 4096;
const MAX_SOCKETS = 50;
/** Per socket: this many messages at once, refilled at this rate. */
const FLOOD_BURST = 20;
const FLOOD_PER_SECOND = 10;
/** Messages dropped in a row before the socket is closed. */
const FLOOD_PATIENCE = 100;

interface StoredSeat {
  id: PlayerId;
  name: string;
  bot: boolean;
  autopilot: boolean;
  /** SHA-256 of the seat's secret token; null for bots. */
  tokenHash: string | null;
}

/** Everything that must survive hibernation, stored as one record. Never sent to clients. */
interface StoredRoom {
  code: string;
  /** "" until the first human joins. */
  host: PlayerId;
  nextSeat: number;
  seats: StoredSeat[];
  /** Absent in rooms made before there were expansions. */
  voyage?: Voyage;
  game: GameState | null;
  /** When the next bot action is due, or null. */
  botAt: number | null;
  expiresAt: number;
}

/** Per-connection state, kept in the WebSocket attachment. */
interface Connection {
  seat: PlayerId | null;
  openedAt: number;
  allowance: number;
  at: number;
}

/** A refusal to show to the client. */
class Refusal extends Error {
  constructor(message: string, readonly fatal = false) {
    super(message);
  }
}

/**
 * One game room. Each event loads the room from storage, changes it, and commits it,
 * so nothing is lost when the object hibernates and a failed handler changes nothing.
 */
export class Room extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Answered by the runtime without waking the object.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  /** Returns false if the code is already in use. */
  async create(code: string): Promise<boolean> {
    if (this.load()) return false;
    this.save({ code, host: "", nextSeat: 1, seats: [], game: null, botAt: null, expiresAt: 0 });
    return true;
  }

  override async fetch(_request: Request): Promise<Response> {
    const { 0: client, 1: server } = new WebSocketPair();
    if (!this.load()) {
      server.accept();
      refuse(server, "This room does not exist. Check the code.");
    } else if (this.ctx.getWebSockets().length >= MAX_SOCKETS) {
      server.accept();
      server.close(1013, "Room is busy");
    } else {
      this.ctx.acceptWebSocket(server);
      setConnection(server, { seat: null, openedAt: Date.now(), allowance: FLOOD_BURST, at: Date.now() });
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  override async webSocketMessage(ws: WebSocket, frame: string | ArrayBuffer): Promise<void> {
    await this.guard(ws, async () => {
      if (!admit(ws)) return;
      const message = parse(frame);
      if (message.t !== "hello") return this.handle(ws, message);
      // Hashing is asynchronous: hold back other events so that messages stay in order.
      await this.ctx.blockConcurrencyWhile(() => this.guard(ws, () => this.hello(ws, message)));
    });
  }

  override async webSocketClose(ws: WebSocket): Promise<void> {
    await this.guard(ws, () => this.left(ws));
    // A hibernatable socket must answer the Close frame itself.
    try {
      ws.close();
    } catch {
      // Already closed.
    }
  }

  override async webSocketError(ws: WebSocket): Promise<void> {
    await this.guard(ws, () => this.left(ws));
  }

  override async alarm(): Promise<void> {
    try {
      const room = this.load();
      if (!room) return;
      const now = Date.now();
      this.dropSilent(now);
      if (room.botAt !== null && room.botAt <= now) this.playBot(room);
      else if (room.expiresAt <= now) await this.expire();
      else this.refresh(room);
    } catch (error) {
      console.error("alarm failed", error);
      await this.ctx.storage.setAlarm(Date.now() + BOT_RETRY_MS);
    }
  }

  // ---- Client messages ----

  private async hello(ws: WebSocket, message: { name?: unknown; token?: unknown }): Promise<void> {
    const offered = typeof message.token === "string" && message.token ? message.token : null;
    const offeredHash = offered && (await sha256(offered));
    const fresh = randomToken();
    const freshHash = await sha256(fresh);

    const connection = getConnection(ws);
    if (connection.seat) throw new Refusal("You have already joined.");
    const room = this.mustLoad();

    const known = offeredHash ? room.seats.find((s) => s.tokenHash === offeredHash) : undefined;
    let seat: StoredSeat;
    if (known) {
      seat = known;
      seat.autopilot = false;
    } else {
      if (room.game) throw new Refusal("This game has already started.", true);
      if (room.seats.length >= MAX_SEATS) throw new Refusal("This room is full.", true);
      const name = cleanName(message.name);
      if (!name) throw new Refusal("Enter a name.");
      seat = {
        id: `p${room.nextSeat++}`,
        name: distinctName(name, room.seats.map((s) => s.name)),
        bot: false,
        autopilot: false,
        tokenHash: freshHash,
      };
      room.seats.push(seat);
    }
    setConnection(ws, { ...connection, seat: seat.id });
    this.save(room);
    send(ws, { t: "welcome", token: known && offered ? offered : fresh });
    this.broadcast(room);
  }

  private handle(ws: WebSocket, message: Exclude<ClientMessage, { t: "hello" }>): void {
    const you = getConnection(ws).seat;
    if (!you) throw new Refusal("Join the room first.", true);
    const room = this.mustLoad();
    if (message.t === "act") {
      if (!room.game) throw new Refusal("The game has not started.");
      const result = applyAction(room.game, you, message.action);
      if (!result.ok) throw new Refusal(result.error);
      room.game = result.state;
    } else {
      if (room.host !== you) throw new Refusal("Only the host can do that.");
      this.handleHost(room, message);
    }
    this.save(room);
    this.broadcast(room);
  }

  private handleHost(room: StoredRoom, message: Exclude<ClientMessage, { t: "hello" | "act" }>): void {
    const lobbyOnly = () => {
      if (room.game) throw new Refusal("The game has already started.");
    };
    switch (message.t) {
      case "addBot": {
        lobbyOnly();
        if (room.seats.length >= MAX_SEATS) throw new Refusal("This room is full.");
        const name = botName(room.seats.map((s) => s.name));
        room.seats.push({ id: `p${room.nextSeat++}`, name, bot: true, autopilot: false, tokenHash: null });
        return;
      }
      case "removeSeat": {
        lobbyOnly();
        if (message.seat === room.host) throw new Refusal("The host cannot be removed.");
        if (!room.seats.some((s) => s.id === message.seat)) throw new Refusal("That seat is already empty.");
        room.seats = room.seats.filter((s) => s.id !== message.seat);
        for (const ws of this.socketsOf(message.seat)) {
          setConnection(ws, { ...getConnection(ws), seat: null });
          refuse(ws, "The host removed you from the room.");
        }
        return;
      }
      case "voyage": {
        lobbyOnly();
        const voyage = checkVoyage(message.voyage);
        if (!voyage) throw new Refusal("There is no such chart or add-on.");
        room.voyage = voyage;
        return;
      }
      case "start": {
        lobbyOnly();
        const present = room.seats.filter((s) => this.isPresent(s));
        if (present.length < 2) throw new Refusal("You need at least two players.");
        const { min, max } = seatsFor(voyageOf(room));
        if (present.length < min || present.length > max) {
          throw new Refusal(min === max ? `This chart needs exactly ${min} players.` : `This chart is for ${min} to ${max} players.`);
        }
        room.seats = present;
        // All 53 bits of a safe integer: a smaller seed could be brute-forced from a player's own cards.
        const [high, low] = crypto.getRandomValues(new Uint32Array(2)) as unknown as [number, number];
        const seed = (high >>> 11) * 2 ** 32 + low;
        room.game = createGame(present.map(({ id, name }) => ({ id, name })), seed, voyageOf(room));
        return;
      }
      case "autopilot": {
        if (!room.game) throw new Refusal("The game has not started.");
        const seat = room.seats.find((s) => s.id === message.seat);
        if (!seat || seat.bot) throw new Refusal("That is not a player's seat.");
        if (message.on && this.isPresent(seat)) throw new Refusal("That player is still connected.");
        seat.autopilot = message.on === true;
        return;
      }
      case "rematch": {
        if (!room.game || viewFor(room.game, room.host).phase !== "over") {
          throw new Refusal("The game is not over yet.");
        }
        room.game = null;
        for (const seat of room.seats) seat.autopilot = false;
        return;
      }
    }
  }

  private left(ws: WebSocket): void {
    const connection = getConnection(ws);
    if (!connection.seat) return;
    // The runtime may still list the closing socket, so detach it from its seat.
    setConnection(ws, { ...connection, seat: null });
    const room = this.load();
    if (!room) return;
    this.save(room);
    this.broadcast(room);
  }

  // ---- Alarm work ----

  /** A sleeping laptop never closes its socket, so sockets that stop pinging are closed here. */
  private dropSilent(now: number): void {
    for (const ws of this.ctx.getWebSockets()) {
      const connection = getConnection(ws);
      const heard = Math.max(
        connection.openedAt, connection.at, this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0,
      );
      if (now - heard <= SILENT_MS) continue;
      setConnection(ws, { ...connection, seat: null });
      try {
        ws.close(1001, "No heartbeat");
      } catch {
        // Already closed.
      }
    }
  }

  /** Rechecks presence and hosting without counting as activity. */
  private refresh(room: StoredRoom): void {
    const { expiresAt } = room;
    this.save(room, expiresAt);
    this.broadcast(room);
  }

  private playBot(room: StoredRoom): void {
    const player = nextAutomatic(room);
    room.botAt = null;
    if (room.game && player) {
      const next = autoplay(room.game, player);
      if (next) room.game = next;
      else room.botAt = Date.now() + BOT_RETRY_MS;
    }
    this.save(room);
    this.broadcast(room);
  }

  private async expire(): Promise<void> {
    for (const ws of this.ctx.getWebSockets()) {
      setConnection(ws, { ...getConnection(ws), seat: null });
      refuse(ws, "This room has expired.");
    }
    // Also deletes the alarm (compatibility date 2026-02-24 and later).
    await this.ctx.storage.deleteAll();
  }

  // ---- State ----

  private load(): StoredRoom | undefined {
    const room = this.ctx.storage.kv.get<StoredRoom>("room");
    // A game begun under older rules cannot go on: its players return to the lobby.
    if (room?.game && room.game.version !== RULES_VERSION) {
      room.game = null;
      for (const seat of room.seats) seat.autopilot = false;
    }
    return room;
  }

  private mustLoad(): StoredRoom {
    const room = this.load();
    if (!room) throw new Refusal("This room no longer exists.", true);
    return room;
  }

  /** Restores the invariants (a present host, a due time for bots), then persists. Synchronous, so atomic. */
  private save(room: StoredRoom, expiresAt = Date.now() + ROOM_LIFETIME_MS): void {
    room.host = this.chooseHost(room);
    room.botAt = nextAutomatic(room) ? (room.botAt ?? Date.now() + (this.env.BOT_DELAY_MS ?? BOT_DELAY_MS)) : null;
    room.expiresAt = expiresAt;
    this.ctx.storage.kv.put("room", room);
    this.schedule(room);
  }

  private schedule(room: StoredRoom): void {
    // Not awaited: the output gate holds outgoing messages until the write is durable.
    const watching = this.ctx.getWebSockets().length > 0;
    const checkAt = watching ? Date.now() + PRESENCE_CHECK_MS : Infinity;
    void this.ctx.storage.setAlarm(Math.min(room.botAt ?? Infinity, checkAt, room.expiresAt));
  }

  /** The current host while connected, else the next connected human, else no change. */
  private chooseHost(room: StoredRoom): PlayerId {
    const at = room.seats.findIndex((s) => s.id === room.host);
    const inOrder = [...room.seats.slice(Math.max(at, 0)), ...room.seats.slice(0, Math.max(at, 0))];
    return inOrder.find((s) => !s.bot && this.isPresent(s))?.id ?? room.host;
  }

  private isPresent(seat: StoredSeat): boolean {
    return seat.bot || this.socketsOf(seat.id).length > 0;
  }

  private socketsOf(seat: PlayerId): WebSocket[] {
    return this.ctx.getWebSockets().filter((ws) => ws.readyState === WebSocket.OPEN && getConnection(ws).seat === seat);
  }

  // ---- Output ----

  private broadcast(room: StoredRoom): void {
    const seats = room.seats.map((s) => ({
      id: s.id, name: s.name, bot: s.bot, connected: this.isPresent(s), autopilot: s.autopilot,
    }));
    for (const { id, bot } of room.seats) {
      const sockets = bot ? [] : this.socketsOf(id);
      if (sockets.length === 0) continue;
      const view: RoomView = {
        code: room.code, host: room.host, you: id, seats, voyage: voyageOf(room), game: room.game && viewFor(room.game, id),
      };
      for (const ws of sockets) send(ws, { t: "room", room: view });
    }
  }

  /** Runs a handler and turns anything it throws into an error message. */
  private async guard(ws: WebSocket, work: () => void | Promise<void>): Promise<void> {
    try {
      await work();
    } catch (error) {
      if (!(error instanceof Refusal)) console.error("room handler failed", error);
      const message = error instanceof Refusal ? error.message : "Something went wrong. Try again.";
      if (error instanceof Refusal && error.fatal) refuse(ws, message);
      else send(ws, { t: "error", message, fatal: false });
    }
  }
}

/** A game keeps what it was started with. A lobby falls back to the home map if its choice has been withheld since. */
const voyageOf = (room: StoredRoom): Voyage =>
  room.voyage && (room.game || isOffered(room.voyage)) ? room.voyage : { chart: HOME, addons: [] };

/** The bot or autopiloted player who should act next, if any. */
function nextAutomatic(room: StoredRoom): PlayerId | undefined {
  if (!room.game) return undefined;
  return waitingOn(room.game).find((id) => room.seats.some((s) => s.id === id && (s.bot || s.autopilot)));
}

const MESSAGE_TYPES: ReadonlySet<unknown> = new Set<ClientMessage["t"]>([
  "hello", "addBot", "removeSeat", "voyage", "start", "act", "autopilot", "rematch",
]);

/** Checks the frame and the message type only; fields are checked where they are used. */
function parse(frame: string | ArrayBuffer): ClientMessage {
  if (typeof frame !== "string") throw new Refusal("Only text messages are accepted.");
  if (frame.length > MAX_FRAME_BYTES || new TextEncoder().encode(frame).length > MAX_FRAME_BYTES) {
    throw new Refusal("That message is too long.");
  }
  let message: unknown;
  try {
    message = JSON.parse(frame);
  } catch {
    throw new Refusal("That message is not valid JSON.");
  }
  if (typeof message !== "object" || message === null || !("t" in message) || !MESSAGE_TYPES.has(message.t)) {
    throw new Refusal("Unknown message.");
  }
  return message as ClientMessage;
}

/** Token-bucket flood limit. False if the message must be dropped. */
function admit(ws: WebSocket): boolean {
  const connection = getConnection(ws);
  const now = Date.now();
  const refill = ((now - connection.at) / 1000) * FLOOD_PER_SECOND;
  const allowance = Math.min(FLOOD_BURST, connection.allowance + refill) - 1;
  setConnection(ws, { ...connection, allowance, at: now });
  if (allowance >= 0) return true;
  if (allowance < -FLOOD_PATIENCE) ws.close(1008, "Too many messages");
  else if (allowance >= -1) throw new Refusal("Too many messages. Slow down.");
  return false;
}

function getConnection(ws: WebSocket): Connection {
  return (ws.deserializeAttachment() as Connection | null) ?? { seat: null, openedAt: 0, allowance: 0, at: Date.now() };
}

function setConnection(ws: WebSocket, connection: Connection): void {
  ws.serializeAttachment(connection);
}

function send(ws: WebSocket, message: ServerMessage): void {
  try {
    ws.send(JSON.stringify(message));
  } catch {
    // The socket is closing; its close event updates the room.
  }
}

function refuse(ws: WebSocket, message: string): void {
  send(ws, { t: "error", message, fatal: true });
  try {
    ws.close(1008, "Refused");
  } catch {
    // Already closed.
  }
}

function randomToken(): string {
  return hex(crypto.getRandomValues(new Uint8Array(32)));
}

async function sha256(text: string): Promise<string> {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))));
}

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
