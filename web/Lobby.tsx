import { useEffect, useRef, useState } from "react";
import { seatsFor } from "../shared/catalogue.ts";
import { MAX_SEATS, type ClientMessage, type RoomView } from "../shared/types.ts";
import { Backdrop } from "./Backdrop.tsx";
import { RulesButton } from "./Rules.tsx";
import { Emblem } from "./symbols.tsx";
import { VoyagePicker } from "./VoyagePicker.tsx";

export function Lobby({ room, live, send, previewReady }: { room: RoomView; live: boolean; send: (m: ClientMessage) => void; previewReady: boolean }) {
  const hosting = room.you === room.host;
  const host = room.seats.find((s) => s.id === room.host);
  const { min, max } = seatsFor(room.voyage);
  const wrongSeats = room.seats.length < min || room.seats.length > max;
  const free = MAX_SEATS - room.seats.length;

  return (
    <Backdrop voyage={room.voyage} previewReady={previewReady}>
      <h1>Table {room.code}</h1>
      <InviteLink code={room.code} />
      <ul className="seats" aria-label="Players">
        {room.seats.map((seat, i) => (
          <li key={seat.id} className={seat.connected || seat.bot ? "seat" : "seat is-away"}>
            <Emblem seat={i} />
            <span className="seat-name">{seat.name}</span>
            <span className="seat-note">
              {[seat.id === room.you && "you", seat.id === room.host && "host", seat.bot && "bot", !seat.bot && !seat.connected && "offline"].filter(Boolean).join(", ")}
            </span>
            {hosting && seat.id !== room.you && (
              <button type="button" className="btn btn-quiet" disabled={!live} aria-label={`Remove ${seat.name}`}
                onClick={() => send({ t: "removeSeat", seat: seat.id })}>Remove</button>
            )}
          </li>
        ))}
        {free > 0 && <li className="seat is-free">{free === 1 ? "1 seat free" : `${free} seats free`}</li>}
      </ul>
      <VoyagePicker voyage={room.voyage} hosting={hosting} live={live} onChange={(voyage) => send({ t: "voyage", voyage })} />
      {hosting ? (
        <>
          <div className="button-row">
            <button type="button" className="btn btn-primary" disabled={!live || wrongSeats} onClick={() => send({ t: "start" })}>Start the game</button>
            <button type="button" className="btn" aria-disabled={!live || free === 0}
              onClick={() => { if (live && free > 0) send({ t: "addBot" }); }}>Add a bot</button>
          </div>
          {room.seats.some((s) => !s.bot && !s.connected) && <p className="hint">Anyone offline when you start is left out.</p>}
          {wrongSeats && <p className="hint">{room.seats.length < min ? `You need at least ${min === 2 ? "two" : min} players. Bots count.` : `This map seats ${max} at most.`}</p>}
        </>
      ) : (
        <p role="status">Waiting for {host?.name ?? "the host"} to start the game.</p>
      )}
      <footer className="panel-foot"><span>New to this?</span><RulesButton voyage={room.voyage} /></footer>
    </Backdrop>
  );
}

function InviteLink({ code }: { code: string }) {
  const field = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => setNote(""), 2500);
    return () => window.clearTimeout(timer);
  }, [note]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(field.current!.value);
      setNote("Link copied.");
    } catch {
      field.current!.select();
      setNote("Press copy on your keyboard.");
    }
  }

  return (
    <div className="join">
      <label htmlFor="invite">Send this link to your friends</label>
      <div className="field-row">
        <input id="invite" ref={field} readOnly value={`${window.location.origin}/${code}`} onFocus={(e) => e.target.select()} />
        <button type="button" className="btn" onClick={copy}>Copy</button>
      </div>
      <p className="hint" role="status">{note}</p>
    </div>
  );
}
