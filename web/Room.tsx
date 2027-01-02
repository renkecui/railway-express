import { useLayoutEffect, useState, type FormEvent } from "react";
import { MAX_NAME } from "../shared/types.ts";
import { HOME, listing } from "../shared/catalogue.ts";
import { Backdrop } from "./Backdrop.tsx";
import { Downloading } from "./Downloading.tsx";
import { useExpansions } from "./expansions.ts";
import { Game } from "./Game.tsx";
import { Lobby } from "./Lobby.tsx";
import { forgetSeat, rememberedName, rememberName, seatToken } from "./memory.ts";
import { navigate } from "./router.ts";
import { useRoom, type RoomConnection } from "./useRoom.ts";

export function Room({ code }: { code: string }) {
  // Someone who already has a seat here goes straight back to it.
  const [name, setName] = useState<string | null>(() => (seatToken(code) ? rememberedName() || "Keeper" : null));

  if (name === null) return <NamePrompt code={code} onName={setName} />;
  return <Joined code={code} name={name} onLeaveSeat={() => { forgetSeat(code); setName(null); }} />;
}

function NamePrompt({ code, onName }: { code: string; onName: (name: string) => void }) {
  const [name, setName] = useState(rememberedName);

  function submit(event: FormEvent) {
    event.preventDefault();
    const chosen = name.trim();
    if (!chosen) return;
    rememberName(chosen);
    onName(chosen);
  }

  return (
    <Backdrop>
      <h1>Join table {code}</h1>
      <form className="join" onSubmit={submit}>
        <label htmlFor="name">Your name</label>
        <div className="field-row">
          <input id="name" value={name} maxLength={MAX_NAME} required autoFocus autoComplete="nickname" onChange={(e) => setName(e.target.value)} />
          <button type="submit" className="btn btn-primary">Take a seat</button>
        </div>
      </form>
    </Backdrop>
  );
}

function Joined({ code, name, onLeaveSeat }: { code: string; name: string; onLeaveSeat: () => void }) {
  return <RoomScreen code={code} connection={useRoom(code, name)} onLeaveSeat={onLeaveSeat} />;
}

/** Whatever the connection is doing, this shows it. */
export function RoomScreen({ code, connection, onLeaveSeat }: { code: string; connection: RoomConnection; onLeaveSeat: () => void }) {
  const { room, status, error, send } = connection;
  // The lobby preview needs the selected map before the game starts.
  // A started game can keep its original map after the lobby choice was withheld.
  const chart = room?.game?.voyage.chart ?? room?.voyage.chart ?? HOME;
  const download = useExpansions(chart === HOME ? [] : [chart], chart);
  useLayoutEffect(() => {
    if (chart && download === "ready") document.documentElement.dataset.theme = chart;
    return () => { delete document.documentElement.dataset.theme; };
  }, [chart, download]);

  if (status === "failed") {
    return (
      <Backdrop>
        <h1>You are not at this table</h1>
        <p role="alert">{error ?? "The server closed the connection."}</p>
        <div className="button-row">
          <button type="button" className="btn btn-primary" onClick={() => navigate("/")}>Go to the start</button>
          <button type="button" className="btn" onClick={onLeaveSeat}>Join as a new player</button>
        </div>
      </Backdrop>
    );
  }

  if (!room) {
    return (
      <Backdrop>
        <h1>Table {code}</h1>
        {error && <p className="form-error" role="alert">{error}</p>}
        <p role="status">{error ? "The table did not let you in." : status === "reconnecting" ? "The table is not answering. Still trying." : "Finding your table."}</p>
        <div className="button-row">
          {error && <button type="button" className="btn btn-primary" onClick={onLeaveSeat}>Choose another name</button>}
          <button type="button" className="btn" onClick={() => navigate("/")}>Go to the start</button>
        </div>
      </Backdrop>
    );
  }

  const live = status === "ready";
  return (
    <>
      {room.game && download !== "ready"
        ? (
          <Backdrop>
            <h1>Table {code}</h1>
            <Downloading state={download} what={`the map for ${listing(chart).inspiredBy}`} />
          </Backdrop>
        )
        : room.game
        ? <Game room={room} game={room.game} live={live} send={send} />
        : <Lobby room={room} live={live} send={send} previewReady={download === "ready"} />}
      <div className="notices">
        <div role="status">{status === "reconnecting" && <p className="notice">Connection lost. Trying to get you back in.</p>}</div>
        <div role="alert">{error && <p className="notice is-error">{error}</p>}</div>
      </div>
    </>
  );
}
