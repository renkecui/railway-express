// End-to-end test of the room server over real HTTP and WebSockets.
// Usage: node test/room.integration.mjs [baseUrl] [--rate-limit] [--expansions]
// --expansions runs only the checks about expansions.
// --rate-limit runs only the check of the limit on new tables, which takes a minute. On the live site, open no table in the minute before.
// Creating a table needs an account. Locally the stand-in sign-in gives one (DEV_SIGN_IN=allow in .dev.vars); on the
// live site, sign in in a browser and pass the value of its rx_session cookie as RX_SESSION.
import assert from "node:assert/strict";
import { get } from "node:http";
import { get as getSecure } from "node:https";

const args = process.argv.slice(2);
const base = new URL(args.find((a) => !a.startsWith("--")) ?? "http://localhost:5199");
const CODE = /^[A-HJ-NP-Z2-9]{6}$/;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const allClients = [];

class Client {
  frames = [];
  errors = [];
  room = null;
  token = null;
  sentToken = null;
  closed = false;

  constructor(code) {
    this.ws = new WebSocket(new URL(`/api/rooms/${code}/ws`, base.href.replace(/^http/, "ws")));
    this.opened = new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve);
      this.ws.addEventListener("error", () => reject(new Error("socket failed to open")));
    });
    this.opened.catch(() => {});
    this.ws.addEventListener("close", () => { this.closed = true; });
    this.ws.addEventListener("message", ({ data }) => {
      this.frames.push(data);
      const message = JSON.parse(data);
      if (message.t === "welcome") this.token = message.token;
      if (message.t === "room") { this.room = message.room; this.onRoom?.(message.room); }
      if (message.t === "error") this.errors.push(message);
    });
    allClients.push(this);
  }

  send(message) { this.ws.send(typeof message === "string" || message instanceof Uint8Array ? message : JSON.stringify(message)); }

  async until(what, test, timeout = 8000) {
    const end = Date.now() + timeout;
    while (!test(this)) {
      if (Date.now() > end) {
        throw new Error(`timed out waiting for: ${what}; errors: ${JSON.stringify(this.errors)}; closed: ${this.closed}`);
      }
      await sleep(10);
    }
  }

  async refusal(what, message, fatal = false) {
    const before = this.errors.length;
    this.send(message);
    await this.until(what, () => this.errors.length > before);
    const error = this.errors.at(-1);
    assert.equal(error.fatal, fatal, `${what}: ${JSON.stringify(error)}`);
    if (fatal) await this.until(`${what}: close`, () => this.closed);
    return error.message;
  }

  async leave() {
    this.ws.close();
    await this.until("close", () => this.closed);
  }
}

async function join(code, name, token) {
  const client = new Client(code);
  await client.opened;
  client.sentToken = token ?? null;
  client.send({ t: "hello", name, ...(token && { token }) });
  await client.until(`${name} joins`, (c) => c.token && c.room);
  return client;
}

/** A session cookie for creating tables. */
const session = await (async () => {
  if (process.env.RX_SESSION) return `rx_session=${process.env.RX_SESSION}`;
  const response = await fetch(new URL("/api/auth/stand-in", base), { method: "POST" });
  const cookie = response.headers.getSetCookie().find((c) => c.startsWith("rx_session="))?.split(";")[0];
  if (response.status !== 200 || !cookie) {
    console.error("Creating a table needs an account: set DEV_SIGN_IN=allow in .dev.vars, or pass RX_SESSION.");
    process.exit(1);
  }
  return cookie;
})();

async function createRoom() {
  for (;;) {
    const response = await fetch(new URL("/api/rooms", base), { method: "POST", headers: { Cookie: session } });
    if (response.status === 429) {
      console.log("  (rate limited, waiting)");
      await sleep(10_000);
      continue;
    }
    assert.equal(response.status, 201);
    const { code } = await response.json();
    assert.match(code, CODE);
    return code;
  }
}

/** Status of a raw GET, which unlike fetch may carry Upgrade and Origin headers. */
function rawStatus(path, headers = {}) {
  return new Promise((resolve, reject) => {
    const request = (base.protocol === "https:" ? getSecure : get)(new URL(path, base), { headers }, (response) => {
      response.resume();
      resolve(response.statusCode);
    });
    request.on("upgrade", (response, socket) => { socket.destroy(); resolve(response.statusCode); });
    request.on("error", reject);
  });
}

const upgradeHeaders = {
  Connection: "Upgrade", Upgrade: "websocket",
  "Sec-WebSocket-Version": "13", "Sec-WebSocket-Key": "dGhlIHNhbXBsZSBub25jZQ==",
};

/** A legal move, preferring lanes so that games end quickly. Null if nothing is wanted from this player. */
function chooseMove(game) {
  if (game.offer) return { type: "keep", commissions: game.offer.commissions.slice(0, game.offer.min).map((c) => c.id) };
  const { light, take, blind, commissions, pass, choices, must } = game.legal;
  if (must) return { type: "choose", id: choices[0].id };
  const lanes = Object.entries(light);
  if (lanes.length) {
    const [lane, options] = lanes[Math.floor(Math.random() * lanes.length)];
    return { type: "light", lane, cargo: options[0].cargo, ...(options[0].with !== undefined && { with: options[0].with }) };
  }
  if (blind) return { type: "blind" };
  if (take.length) return { type: "take", card: take[0] };
  if (commissions) return { type: "commissions" };
  if (pass) return { type: "pass" };
  return null;
}

/** Plays automatically on every new view until the game ends. */
function autoPlay(client) {
  let last = "", ready = 0;
  client.onRoom = ({ game }) => {
    if (!game || game.phase === "over") return;
    const move = chooseMove(game);
    // Views also arrive when nothing about the game changed; answer each position once.
    const position = JSON.stringify([game.log.at(-1)?.n, game.current, game.offer, game.hand, game.drawn, game.round, game.legal.choices]);
    if (!move || position === last) return;
    last = position;
    // Never faster than the server's flood limit of ten a second.
    ready = Math.max(Date.now(), ready + 105);
    setTimeout(() => client.send({ t: "act", action: move }), ready - Date.now());
  };
  if (client.room) client.onRoom(client.room);
}

const ROOM_KEYS = ["code", "game", "host", "seats", "voyage", "you"];
const SEAT_KEYS = ["autopilot", "bot", "connected", "id", "name"];
const GAME_KEYS = ["cargo", "closed", "commissionPile", "commissions", "current", "deck", "drawn", "extras", "final", "hand", "lastTurns", "legal", "lit",
  "log", "market", "offer", "phase", "players", "round", "shared", "voyage", "you"];
const PLAYER_KEYS = ["cards", "choosing", "commissions", "id", "lanterns", "name", "score"];
const BLIND_KEYS = ["kind", "n", "player"];
const keys = (object) => Object.keys(object).sort();

/** Every frame every client received: only contract fields, only their own token, only their own view. */
function checkLeaks() {
  const tokens = new Set(allClients.map((c) => c.token).filter(Boolean));
  let views = 0;
  for (const client of allClients) {
    for (const frame of client.frames) {
      const message = JSON.parse(frame);
      if (message.t === "welcome") {
        assert.deepEqual(keys(message), ["t", "token"]);
        assert.equal(message.token, client.token);
        assert.ok(message.token.length >= 32);
        continue;
      }
      for (const token of tokens) assert.ok(!frame.includes(token), "a token leaked");
      assert.ok(!/"\w*(token|hash|seed|rng|twists)\w*":/i.test(frame), `a secret field leaked: ${frame.slice(0, 200)}`);
      if (message.t !== "room") continue;
      const { room } = message;
      assert.deepEqual(keys(room), ROOM_KEYS);
      for (const seat of room.seats) assert.deepEqual(keys(seat), SEAT_KEYS);
      if (!room.game) continue;
      views++;
      const { game } = room;
      assert.deepEqual(keys(game), GAME_KEYS);
      assert.equal(game.you, room.you, "a view for another player");
      for (const player of game.players) assert.deepEqual(keys(player), PLAYER_KEYS);
      for (const entry of game.log) if (entry.kind === "blind") assert.deepEqual(keys(entry), BLIND_KEYS);
      const me = game.players.find((p) => p.id === room.you);
      assert.equal(Object.values(game.hand).reduce((a, b) => a + b, 0), me.cards, "hand is not the player's own");
      assert.equal(game.commissions.length, me.commissions, "commissions are not the player's own");
      if (game.phase !== "over") assert.equal(game.final, null, "final scores before the end");
    }
  }
  assert.ok(views > 0);
  return views;
}

async function test(name, run) {
  if (args.includes("--expansions") && !/expansion|any frame/.test(name)) return;
  if (args.includes("--rate-limit") && !/strictly limited/.test(name)) return;
  const start = Date.now();
  await run();
  console.log(`ok  ${name} (${((Date.now() - start) / 1000).toFixed(1)}s)`);
}

// ---- Tests: later ones build on earlier ones ----

let code, ada, bo, cy, token;

await test("HTTP routes", async () => {
  assert.equal((await fetch(new URL("/api/rooms", base), { method: "POST" })).status, 401, "a table without an account");
  assert.equal((await fetch(new URL("/api/rooms", base), { method: "POST", headers: { Cookie: `rx_session=${"A".repeat(43)}` } })).status, 401);
  assert.equal((await fetch(new URL("/api/rooms", base), { method: "POST", headers: { Cookie: session, Origin: "https://evil.example" } })).status, 403);
  if (base.hostname !== "localhost") assert.equal((await fetch(new URL("/api/auth/stand-in", base), { method: "POST" })).status, 404, "a stand-in on the live site");
  code = await createRoom();
  const ws = `/api/rooms/${code}/ws`;
  assert.equal(await rawStatus("/api/nothing"), 404);
  assert.equal(await rawStatus("/api/rooms"), 404);
  assert.equal(await rawStatus("/api/rooms/abc/ws", upgradeHeaders), 404);
  assert.equal(await rawStatus(ws), 426);
  assert.equal(await rawStatus(ws, { ...upgradeHeaders, Origin: "https://evil.example" }), 403);
  assert.equal(await rawStatus(ws, { ...upgradeHeaders, Origin: "null" }), 403);
  assert.equal(await rawStatus(ws, { ...upgradeHeaders, Origin: base.origin }), 101);
});

await test("unknown room is refused, and asking does not create it", async () => {
  for (let i = 0; i < 2; i++) {
    const client = new Client("ZZZZZ9");
    await client.until("refusal", (c) => c.errors.length === 1 && c.closed);
    assert.equal(client.errors[0].fatal, true);
  }
});

await test("hello must come first", async () => {
  const early = new Client(code);
  await early.opened;
  await early.refusal("addBot before hello", { t: "addBot" }, true);
});

await test("joining, names and a full room", async () => {
  const nameless = new Client(code);
  await nameless.opened;
  await nameless.refusal("empty name", { t: "hello", name: " \u0000\u200b " });
  await nameless.leave();

  ada = await join(code, "  Ada\u0007   L  ");
  assert.equal(ada.room.seats[0].name, "Ada L");
  assert.equal(ada.room.host, ada.room.you);
  assert.equal(ada.room.game, null);
  bo = await join(code, "ada l");
  assert.equal(bo.room.seats[1].name, "ada l 2");
  cy = await join(code, "C".repeat(50));
  assert.equal(cy.room.seats[2].name.length, 20);
  await ada.until("three seats", (c) => c.room.seats.length === 3);
  await ada.refusal("second hello", { t: "hello", name: "Again" });

  ada.send({ t: "addBot" });
  ada.send({ t: "addBot" });
  await cy.until("five seats", (c) => c.room.seats.length === 5);
  await ada.refusal("sixth seat", { t: "addBot" });
  const late = new Client(code);
  await late.opened;
  await late.refusal("join a full room", { t: "hello", name: "Late" }, true);
});

await test("host rules and removal", async () => {
  const bots = ada.room.seats.filter((s) => s.bot);
  for (const message of [{ t: "addBot" }, { t: "removeSeat", seat: bots[0].id }, { t: "start" },
    { t: "autopilot", seat: ada.room.you, on: true }, { t: "rematch" }]) {
    assert.match(await bo.refusal(`${message.t} by a guest`, message), /host/i);
  }
  await ada.refusal("act in the lobby", { t: "act", action: { type: "blind" } });
  await ada.refusal("host removes self", { t: "removeSeat", seat: ada.room.you });
  await ada.refusal("remove nobody", { t: "removeSeat", seat: "nobody" });
  ada.send({ t: "removeSeat", seat: bots[1].id });
  ada.send({ t: "removeSeat", seat: cy.room.you });
  await cy.until("removal", (c) => c.closed && c.errors.at(-1)?.fatal);
  await ada.until("three seats", (c) => c.room.seats.length === 3);
});

await test("lobby: host moves on disconnect, absent seats stay listed", async () => {
  await ada.leave();
  await bo.until("becomes host", (c) => c.room.host === c.room.you);
  assert.equal(bo.room.seats.find((s) => s.id === ada.room.you).connected, false);
  const you = ada.room.you;
  ada = await join(code, "ignored", ada.token);
  assert.equal(ada.room.you, you);
  assert.equal(ada.room.seats[0].name, "Ada L");
  assert.equal(ada.room.host, bo.room.you);
  cy = await join(code, "Cy");
});

await test("malformed frames get an error and do no harm", async () => {
  for (const frame of ["", "{", "null", "[]", "7", '"x"', "{}", '{"t":"nope"}', '{"t":"__proto__"}', new Uint8Array([1, 2, 3])]) {
    await ada.refusal(`frame ${frame}`, frame);
    await sleep(110); // stay under the flood limit
  }
  await ada.refusal("oversized frame", JSON.stringify({ t: "hello", name: "x".repeat(5000) }));
  assert.equal(ada.closed, false);
});

await test("start drops absent humans", async () => {
  const dan = await join(code, "Dan");
  await dan.leave();
  await bo.until("Dan absent", (c) => c.room.seats.some((s) => s.name === "Dan" && !s.connected));
  bo.send({ t: "start" });
  for (const client of [ada, bo, cy]) await client.until("game", (c) => c.room.game);
  assert.equal(bo.room.seats.length, 4);
  assert.ok(!bo.room.seats.some((s) => s.name === "Dan"));
  assert.equal(bo.room.game.phase, "setup");
  const back = new Client(code);
  await back.opened;
  await back.refusal("dropped seat rejoins", { t: "hello", name: "Dan", token: dan.token }, true);
});

await test("after the start: joins, lobby messages and bad actions refused", async () => {
  const late = new Client(code);
  await late.opened;
  await late.refusal("late join", { t: "hello", name: "Late" }, true);
  await bo.refusal("start twice", { t: "start" });
  await bo.refusal("early rematch", { t: "rematch" });
  await bo.refusal("autopilot for a connected player", { t: "autopilot", seat: ada.room.you, on: true });
  for (const action of [undefined, null, 5, "blind", {}, { type: "keep" }, { type: "keep", commissions: "abc" },
    { type: "light", lane: "__proto__", cargo: "moon" }, { type: "constructor" }]) {
    await ada.refusal(`action ${JSON.stringify(action)}`, { t: "act", action });
    await sleep(110);
  }
});

await test("several tabs, and rejoining by token mid-game", async () => {
  token = ada.token;
  const tab = await join(code, "x", token);
  assert.equal(tab.room.you, ada.room.you);
  await tab.leave();
  await sleep(200);
  assert.equal(bo.room.seats.find((s) => s.id === ada.room.you).connected, true, "one tab left, one remains");
  const { hand, offer } = ada.room.game;
  await ada.leave();
  await bo.until("Ada absent", (c) => !c.room.seats[0].connected);
  ada = await join(code, "x", token);
  assert.deepEqual(ada.room.game.hand, hand);
  assert.deepEqual(ada.room.game.offer, offer);
});

await test("autopilot plays for an absent player until they return", async () => {
  autoPlay(bo);
  autoPlay(ada);
  const cyId = cy.room.you;
  const cyInfo = () => bo.room.game.players.find((p) => p.id === cyId);
  await cy.leave();
  await bo.until("Cy absent", (c) => c.room.seats.some((s) => s.id === cyId && !s.connected));
  bo.send({ t: "autopilot", seat: cyId, on: true });
  await bo.until("autopilot chooses commissions", () => !cyInfo().choosing, 15_000);
  await bo.until("autopilot takes a turn", (c) => c.room.game.log.some((e) => e.player === cyId && e.kind !== "kept"), 60_000);
  cy = await join(code, "x", cy.token);
  assert.equal(cy.room.seats.find((s) => s.id === cyId).autopilot, false);
  autoPlay(cy);
});

await test("mid-game: hosting passes on; then the game is played to the end", async () => {
  await bo.leave();
  await cy.until("a new host", (c) => c.room.host !== bo.room.you);
  bo = await join(code, "x", bo.token);
  autoPlay(bo);
  await bo.until("the end", (c) => c.room.game.phase === "over", 900_000);
  for (const client of [ada, bo, cy]) {
    await client.until("final scores", (c) => c.room.game.final);
    assert.equal(client.room.game.final.length, 4);
    assert.deepEqual(client.room.game.final, bo.room.game.final);
    assert.ok(client.room.game.final.some((f) => f.winner));
  }
  const botId = bo.room.seats.find((s) => s.bot).id;
  assert.ok(bo.room.game.players.find((p) => p.id === botId).lanterns < 45, "the bot lit lanes");
});

await test("rematch keeps the seats and can start again", async () => {
  const seats = ada.room.seats.map((s) => s.id);
  const host = [ada, bo, cy].find((c) => c.room.host === c.room.you);
  for (const client of [ada, bo, cy]) client.onRoom = undefined;
  host.send({ t: "rematch" });
  for (const client of [ada, bo, cy]) await client.until("lobby", (c) => c.room.game === null);
  assert.deepEqual(ada.room.seats.map((s) => s.id), seats);
  host.send({ t: "start" });
  for (const client of [ada, bo, cy]) await client.until("new game", (c) => c.room.game?.phase === "setup");
});

await test("the host picks expansions, and the game is played to the end", async () => {
  const room = await createRoom();
  const host = await join(room, "Dot");
  const guest = await join(room, "Eli");
  assert.deepEqual(host.room.voyage, { chart: "", addons: [] });
  const voyage = { chart: "india", addons: ["storehouses", "grand-ledger"] };
  assert.match(await guest.refusal("guest picks", { t: "voyage", voyage }), /host/);
  assert.match(await host.refusal("no such chart", { t: "voyage", voyage: { chart: "atlantis", addons: [] } }), /no such/);
  for (const withheld of [{ chart: "pennsylvania", addons: [] }, { chart: "", addons: ["storm-dice"] }, { chart: "iberia", addons: ["storehouses"] }]) {
    assert.match(await host.refusal("withheld for now", { t: "voyage", voyage: withheld }), /no such/);
  }
  assert.match(await host.refusal("no voyage", { t: "voyage" }), /no such/);
  host.send({ t: "voyage", voyage: { chart: "team-asia", addons: [] } });
  await guest.until("a four-player chart", (c) => c.room.voyage.chart === "team-asia");
  assert.match(await host.refusal("wrong number of players", { t: "start" }), /exactly 4/);
  host.send({ t: "voyage", voyage });
  await guest.until("the voyage", (c) => c.room.voyage.chart === "india");
  assert.deepEqual([...guest.room.voyage.addons].sort(), [...voyage.addons].sort());
  for (const client of [host, guest]) autoPlay(client);
  host.send({ t: "start" });
  for (const client of [host, guest]) await client.until("the end", (c) => c.room.game?.phase === "over", 60_000);
  assert.equal(host.room.game.voyage.chart, "india");
  assert.match(await host.refusal("too late", { t: "voyage", voyage }), /already started/);
});

await test("flood limit", async () => {
  const before = cy.errors.length;
  for (let i = 0; i < 60; i++) cy.send({ t: "start" });
  await cy.until("slow down", (c) => c.errors.slice(before).some((e) => /slow down/i.test(e.message)));
  for (let i = 0; i < 200; i++) cy.send({ t: "start" });
  await cy.until("flooding socket closed", (c) => c.closed);
});

await test("no tokens, hashes or other players' secrets in any frame", async () => {
  console.log(`  ${checkLeaks()} game views checked`);
});

if (args.includes("--rate-limit")) {
  await test("new tables are strictly limited", async () => {
    // Cloudflare notes a visitor's address itself and refuses requests that claim one, so only a local server can be told.
    const local = base.hostname === "localhost";
    const open = async (address) => {
      const headers = { Cookie: session, ...(local && { "CF-Connecting-IP": address }) };
      return (await fetch(new URL("/api/rooms", base), { method: "POST", headers })).status;
    };
    const network = `2001:db8:${(Date.now() % 65536).toString(16)}:${process.pid.toString(16).slice(-4)}`;
    const burst = await Promise.all(Array.from({ length: 30 }, () => open(`${network}::1`)));
    const last = Date.now();
    assert.equal(burst.filter((status) => status === 201).length, 10);
    assert.equal(burst.filter((status) => status === 429).length, 20);
    if (local) {
      assert.equal(await open(`${network}:1:2:3:4`), 429, "another address of the same network");
      assert.equal(await open(`198.51.100.${process.pid % 256}`), 201, "another visitor");
    }
    await sleep(30_000); // Long enough for the object to lose its memory.
    assert.equal(await open(`${network}::1`), 429, "still counted half a minute later");
    await sleep(last + 61_000 - Date.now());
    assert.equal(await open(`${network}::1`), 201, "allowed again after a minute");
  });
}

console.log("all passed");
process.exit(0);
