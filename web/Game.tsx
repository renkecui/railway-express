import { useEffect, useState } from "react";
import type { Action, ClientMessage, GameView, RoomView } from "../shared/types.ts";
import { Choices } from "./Choices.tsx";
import { Commissions, Offer } from "./Commissions.tsx";
import { HandTray } from "./Hand.tsx";
import { LaneDialog } from "./LaneDialog.tsx";
import { Log } from "./Log.tsx";
import { Market } from "./Market.tsx";
import { Players } from "./Players.tsx";
import { Results } from "./Results.tsx";
import { navigate } from "./router.ts";
import { RulesButton } from "./Rules.tsx";
import { SeaChart, type Route } from "./SeaChart.tsx";
import { useGameSounds } from "./soundCues.ts";
import { SoundSwitch } from "./soundSwitch.tsx";
import { count, describeLane, freshLanes, laneById, latestMove, turnText } from "./words.ts";

export function Game({ room, game, live, send }: { room: RoomView; game: GameView; live: boolean; send: (m: ClientMessage) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  // What someone looked at gives way to the next move, as a touch never "leaves" a lane.
  const [look, setLook] = useState<{ lane: string | null; at: number }>({ lane: null, at: 0 });
  const latest = game.log.at(-1)?.n ?? 0;
  const looking = look.at === latest ? look.lane : null;
  const [routes, setRoutes] = useState<Route[]>([]);
  const [highlightedPlayer, setHighlightedPlayer] = useState<string | null>(null);
  const act = (action: Action) => send({ t: "act", action });

  const turn = turnText(game);
  const yours = game.phase !== "over" && (game.offer !== null || game.legal.must || game.current === game.you);
  useTitle(yours ? `${turn} | Railway Express` : "Railway Express");
  useGameSounds(game);

  const pickedLane = picked === null ? undefined : laneById(picked, game.voyage);
  const payments = picked === null ? undefined : game.legal.light[picked];
  // A lane that can no longer be lit must not reopen its dialog on a later turn.
  if (picked !== null && !payments) setPicked(null);
  const lookedAt = looking === null ? undefined : laneById(looking, game.voyage);
  const owner = looking === null ? undefined : game.players.find((p) => p.id === game.lit[looking]);

  // The table waits for an absent player until a bot takes over.
  const awaited = game.players.filter((p) => p.choosing || p.id === game.current).map((p) => p.id);
  const absent = game.phase === "over" ? undefined : room.seats.find((s) => awaited.includes(s.id) && !s.bot && !s.connected && !s.autopilot);

  const choices = <Choices game={game} live={live} onMark={setRoutes} onChoose={(id) => act({ type: "choose", id })} />;

  return (
    <main className={yours ? "game is-yours" : "game"}>
      <header className="bar">
        <span className="wordmark">Railway Express</span>
        <h1 className="turn">{turn}</h1>
        <p className="sr" aria-live="polite">{turn}</p>
        <div className="bar-actions">
          <SoundSwitch />
          <RulesButton voyage={game.voyage} />
          <button type="button" className="btn btn-quiet" aria-label="Quit to the lobby. Your seat is kept."
            onClick={() => navigate("/")}>Quit</button>
        </div>
      </header>

      <section className="sea" aria-label="Map">
        {game.lastTurns !== null && game.phase !== "over" && (
          <p className="last-turns" role="status">Last turns! {count(game.lastTurns, "turn")} left in the game.</p>
        )}
        {game.extras.status && <p className="extras-status" role="status">{game.extras.status}</p>}
        {absent && (
          <div className="absent" role="status">
            <p>{absent.name} is offline and {game.phase === "setup" ? "has not chosen tickets" : "it is their turn"}.{room.you !== room.host && " The host can let a bot play."}</p>
            {room.you === room.host && (
              <button type="button" className="btn btn-small" disabled={!live} onClick={() => send({ t: "autopilot", seat: absent.id, on: true })}>Let a bot play</button>
            )}
          </div>
        )}
        <SeaChart state={game} fresh={freshLanes(game)} open={live ? Object.keys(game.legal.light) : []} routes={routes}
          highlightedPlayer={highlightedPlayer} onPick={setPicked} onLook={(lane) => setLook({ lane, at: latest })} />
        <p className="lane-note" aria-hidden="true">
          {lookedAt
            ? <>{describeLane(lookedAt, game.voyage)}{owner && ` Claimed by ${owner.id === game.you ? "you" : owner.name}.`}</>
            : latestMove(game)}
        </p>
      </section>

      <div className="tray">
        <HandTray hand={game.hand} yourTurn={game.current === game.you} />
        <Commissions voyage={game.voyage} commissions={game.commissions} onMark={setRoutes} />
      </div>

      <div className="side">
        {game.final
          ? <Results room={room} game={game} final={game.final} live={live} onRematch={() => send({ t: "rematch" })} />
          : game.offer
            ? <Offer key={game.offer.commissions.map((c) => c.id).join()} offer={game.offer} voyage={game.voyage} live={live} onMark={setRoutes} onKeep={(commissions) => act({ type: "keep", commissions })} />
            : game.legal.must ? choices : <><Market game={game} live={live} act={act} />{choices}</>}
        <Players room={room} game={game} live={live} onHighlight={setHighlightedPlayer}
          onAutopilot={(seat, on) => send({ t: "autopilot", seat, on })} />
        <Log game={game} />
      </div>

      {pickedLane && payments && (
        <LaneDialog key={pickedLane.id} lane={pickedLane} payments={payments} voyage={game.voyage} live={live}
          lanterns={game.players.find((p) => p.id === game.you)?.lanterns ?? 0}
          onClose={() => setPicked(null)}
          onLight={({ cargo, cargoCount, moonCount, with: variant }) => {
            setPicked(null);
            act({ type: "light", lane: pickedLane.id, cargo, cargoCount, moonCount, ...(variant !== undefined && { with: variant }) });
          }} />
      )}
    </main>
  );
}

function useTitle(title: string) {
  useEffect(() => {
    document.title = title;
    return () => { document.title = "Railway Express"; };
  }, [title]);
}
