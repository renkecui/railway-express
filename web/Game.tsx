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
import { RulesButton } from "./Rules.tsx";
import { SeaChart, type Route } from "./SeaChart.tsx";
import { TideGauge } from "./TideGauge.tsx";
import { count, describeLane, laneById, turnText } from "./words.ts";

export function Game({ room, game, live, send }: { room: RoomView; game: GameView; live: boolean; send: (m: ClientMessage) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [looking, setLooking] = useState<string | null>(null);
  const [routes, setRoutes] = useState<Route[]>([]);
  const act = (action: Action) => send({ t: "act", action });

  const turn = turnText(game);
  const yours = game.phase !== "over" && (game.offer !== null || game.legal.must || game.current === game.you);
  useTitle(yours ? `${turn} | Lantern Tide` : "Lantern Tide");

  const pickedLane = picked === null ? undefined : laneById(picked, game.voyage);
  const payments = picked === null ? undefined : game.legal.light[picked];
  const lookedAt = looking === null ? undefined : laneById(looking, game.voyage);
  const owner = looking === null ? undefined : game.players.find((p) => p.id === game.lit[looking]);

  const choices = <Choices game={game} live={live} onMark={setRoutes} onChoose={(id) => act({ type: "choose", id })} />;

  return (
    <div className={yours ? "game is-yours" : "game"}>
      <header className="bar">
        <span className="wordmark">Lantern Tide</span>
        <h1 className="turn">{turn}</h1>
        <p className="sr" aria-live="polite">{turn}</p>
        <TideGauge tide={game.tide} voyage={game.voyage} />
        <RulesButton voyage={game.voyage} />
      </header>

      <section className="sea" aria-label="Map">
        {game.lastTurns !== null && game.phase !== "over" && (
          <p className="last-turns" role="status">The oil is running out. {count(game.lastTurns, "turn")} left in the game.</p>
        )}
        {game.extras.status && <p className="extras-status" role="status">{game.extras.status}</p>}
        <SeaChart state={game} open={live ? Object.keys(game.legal.light) : []} routes={routes} onPick={setPicked} onLook={setLooking} />
        <p className="lane-note" aria-hidden="true">
          {lookedAt && <>{describeLane(lookedAt, game.tide, game.voyage)}{owner && ` Lit by ${owner.id === game.you ? "you" : owner.name}.`}</>}
        </p>
      </section>

      <div className="tray">
        <HandTray hand={game.hand} />
        <Commissions voyage={game.voyage} commissions={game.commissions} onMark={setRoutes} />
      </div>

      <div className="side">
        {game.final
          ? <Results room={room} game={game} final={game.final} live={live} onRematch={() => send({ t: "rematch" })} />
          : game.offer
            ? <Offer key={game.offer.commissions.map((c) => c.id).join()} offer={game.offer} voyage={game.voyage} live={live} onMark={setRoutes} onKeep={(commissions) => act({ type: "keep", commissions })} />
            : game.legal.must ? choices : <><Market game={game} live={live} act={act} />{choices}</>}
        <Players room={room} game={game} live={live} onAutopilot={(seat, on) => send({ t: "autopilot", seat, on })} />
        <Log game={game} />
      </div>

      {pickedLane && payments && (
        <LaneDialog key={pickedLane.id} lane={pickedLane} payments={payments} tide={game.tide} voyage={game.voyage} live={live}
          lanterns={game.players.find((p) => p.id === game.you)?.lanterns ?? 0}
          onClose={() => setPicked(null)}
          onLight={({ cargo, with: variant }) => { setPicked(null); act({ type: "light", lane: pickedLane.id, cargo, ...(variant !== undefined && { with: variant }) }); }} />
      )}
    </div>
  );
}

function useTitle(title: string) {
  useEffect(() => {
    document.title = title;
    return () => { document.title = "Lantern Tide"; };
  }, [title]);
}
