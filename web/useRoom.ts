import { useEffect, useRef, useState } from "react";
import type { ClientMessage, RoomView, ServerMessage } from "../shared/types.ts";
import { forgetGame, rememberGame, saveSeatToken, seatToken } from "./memory.ts";

export type Status =
  | "connecting"
  | "ready"
  /** Something was sent and the server has not answered yet. */
  | "waiting"
  | "reconnecting"
  /** The server ended it; `error` says why. */
  | "failed";

export interface RoomConnection {
  room: RoomView | null;
  status: Status;
  error: string | null;
  /** Does nothing unless status is "ready". */
  send: (message: ClientMessage) => void;
}

const REPLY_TIMEOUT = 10_000;
const PING_EVERY = 20_000;
const ERROR_SHOWN = 7_000;
const SILENCE_LIMIT = 60_000;
const retryDelay = (attempt: number) => Math.min(10_000, 500 * 2 ** attempt) * (0.75 + Math.random() / 2);

/** Joins (or rejoins) a room and stays joined until unmounted. */
export function useRoom(code: string, name: string): RoomConnection {
  const [room, setRoom] = useState<RoomView | null>(null);
  const [status, setStatus] = useState<Status>("connecting");
  const [error, setError] = useState<string | null>(null);
  const link = useRef<ReturnType<typeof openLink> | null>(null);

  useEffect(() => {
    const opened = openLink(code, name, { room: setRoom, status: setStatus, error: setError });
    link.current = opened;
    return () => {
      opened.close();
      link.current = null;
    };
  }, [code, name]);

  return { room, status, error, send: (message) => link.current?.send(message) };
}

/** Keeps the start screen's list of games to return to. */
function noteGame({ code, you, seats, game }: RoomView) {
  if (game && game.phase !== "over") rememberGame(code, seats.filter((s) => s.id !== you).map((s) => s.name));
  else forgetGame(code);
}

interface Listener {
  room: (room: RoomView) => void;
  status: (status: Status) => void;
  error: (message: string | null) => void;
}

/** One lasting link to a room, over as many sockets as it takes. */
function openLink(code: string, name: string, tell: Listener) {
  let socket: WebSocket | null = null;
  let ready = false;
  let finished = false;
  let attempts = 0;
  let retryTimer: number | undefined;
  let replyTimer: number | undefined;
  let heartbeat: number | undefined;
  let errorTimer: number | undefined;
  let lastHeard = 0;

  function connect() {
    if (finished || socket) return;
    window.clearTimeout(retryTimer);
    const ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/api/rooms/${code}/ws`);
    socket = ws;
    expectReply();
    ws.onopen = () => {
      if (socket !== ws) return;
      lastHeard = Date.now();
      heartbeat = window.setInterval(beat, PING_EVERY);
      const token = seatToken(code);
      const hello: ClientMessage = token ? { t: "hello", name, token } : { t: "hello", name };
      ws.send(JSON.stringify(hello));
    };
    ws.onmessage = (event) => {
      if (socket !== ws) return;
      lastHeard = Date.now();
      if (event.data !== "pong") receive(JSON.parse(String(event.data)) as ServerMessage);
    };
    ws.onclose = () => {
      if (socket === ws) lost();
    };
  }

  /** A socket can die without closing, so silence counts as a lost connection. */
  function beat() {
    if (socket?.readyState !== WebSocket.OPEN) return;
    if (Date.now() - lastHeard >= SILENCE_LIMIT) lost();
    else socket.send("ping");
  }

  /** What we send is always answered, and sooner than the heartbeat would notice. */
  function expectReply() {
    window.clearTimeout(replyTimer);
    replyTimer = window.setTimeout(lost, REPLY_TIMEOUT);
  }

  function dropSocket() {
    window.clearTimeout(replyTimer);
    window.clearInterval(heartbeat);
    const old = socket;
    socket = null;
    ready = false;
    old?.close();
  }

  function lost() {
    dropSocket();
    tell.status("reconnecting");
    retryTimer = window.setTimeout(connect, retryDelay(attempts++));
  }

  function receive(message: ServerMessage) {
    if (message.t === "welcome") {
      saveSeatToken(code, message.token);
      return;
    }
    window.clearTimeout(replyTimer);
    if (message.t === "room") {
      attempts = 0;
      ready = true;
      noteGame(message.room);
      tell.room(message.room);
      tell.status("ready");
      return;
    }
    window.clearTimeout(errorTimer);
    tell.error(message.message);
    if (message.fatal) {
      forgetGame(code);
      close();
      tell.status("failed");
    } else if (ready) {
      tell.status("ready");
      errorTimer = window.setTimeout(() => tell.error(null), ERROR_SHOWN);
    }
  }

  function send(message: ClientMessage) {
    if (!ready || socket?.readyState !== WebSocket.OPEN) return;
    tell.error(null);
    tell.status("waiting");
    expectReply();
    socket.send(JSON.stringify(message));
  }

  function wake() {
    if (document.visibilityState !== "visible") return;
    if (socket) beat();
    else connect();
  }

  function close() {
    finished = true;
    window.clearTimeout(retryTimer);
    window.clearTimeout(errorTimer);
    window.removeEventListener("online", connect);
    document.removeEventListener("visibilitychange", wake);
    dropSocket();
  }

  window.addEventListener("online", connect);
  document.addEventListener("visibilitychange", wake);
  // Deferred so that StrictMode's trial mount never opens a socket.
  retryTimer = window.setTimeout(connect, 0);

  return { send, close };
}
