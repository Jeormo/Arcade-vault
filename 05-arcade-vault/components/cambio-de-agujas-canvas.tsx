import { useEffect, useEffectEvent, useRef } from "react";
import { PlayerScreen, type GameStartup } from "@/components/player-screen";
import { TouchControlButton, TouchControls, useTouchPointers } from "@/components/touch-controls";
import { ARRIVAL_X, createStation, DESTINATIONS, PLATFORMS, SWITCHES, trainY, type RailStats, type Station } from "@/lib/games/cambio-de-agujas";

const symbols = ["●", "▲", "■", "◆"];
const colors = ["#61edff", "#ff849f", "#ffdc65", "#80ffae"];
const switchMarkerClass = "absolute grid min-h-11 min-w-11 -translate-x-1/2 -translate-y-full place-items-center text-yellow";

function toggleSwitch(station: Station | null, index: number) {
  if (station) station.switches[index] = !station.switches[index];
}

function draw(ctx: CanvasRenderingContext2D, station: Station) {
  ctx.fillStyle = "#0a1620";
  ctx.fillRect(0, 0, 800, 600);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  function rail(x: number, y: number, endX: number, endY: number, active: boolean) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(endX, endY);
    ctx.lineWidth = 12;
    ctx.strokeStyle = active ? "#8cf3d9" : "#546878";
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#152730";
    ctx.stroke();
  }
  rail(0, 300, 230, 300, true);
  for (let i = 0; i < 2; i++) {
    const [x, y] = SWITCHES[i + 1];
    rail(230, 300, x, y, Number(station.switches[0]) === i);
    for (let j = 0; j < 2; j++) {
      const id = i * 2 + j;
      rail(x, y, ARRIVAL_X, PLATFORMS[id], Number(station.switches[i + 1]) === j);
      ctx.fillStyle = colors[id];
      ctx.fillRect(ARRIVAL_X, PLATFORMS[id] - 27, 53, 54);
      ctx.fillStyle = "#0a1620";
      ctx.font = "bold 34px sans-serif";
      ctx.fillText(symbols[id], ARRIVAL_X + 26, PLATFORMS[id]);
    }
  }
  for (const train of station.trains) {
    const y = trainY(train);
    ctx.fillStyle = colors[train.destination];
    ctx.fillRect(train.x - 38, y - 25, 38, 38);
    ctx.fillRect(train.x, y - 6, 9, 19);
    ctx.fillStyle = "#111821";
    ctx.font = "bold 27px sans-serif";
    ctx.fillText(symbols[train.destination], train.x - 19, y - 5);
    ctx.fillStyle = "#cfdbeb";
    ctx.fillRect(train.x - 33, y + 14, 8, 6);
    ctx.fillRect(train.x - 8, y + 14, 8, 6);
  }
}

type Props = {
  paused: boolean;
  finished: boolean;
  isTouchPhone: boolean;
  onStartup: (status: GameStartup) => void;
  onStats: (stats: RailStats) => void;
  onGameOver: (score: number) => void;
};

export function RailCanvas({ paused, finished, isTouchPhone, onStartup, onStats, onGameOver }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const station = useRef<Station | null>(null);
  const { bind } = useTouchPointers<number>({
    disabled: paused || finished,
    onTap: (index) => toggleSwitch(station.current, index),
  });
  const report = useEffectEvent((stats: RailStats) => {
    onStats({ ...stats });
    if (stats.arrived === DESTINATIONS.length) onGameOver(stats.score);
  });
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (paused || finished) return;
    if (!ctx) {
      onStartup("error");
      return;
    }
    const game = station.current ??= createStation();
    let previous: number | undefined;
    let frame = 0;
    function tick(now: number) {
      const arrived = game.stats.arrived;
      game.advance(previous === undefined ? 0 : Math.min((now - previous) / 1000, 0.1));
      previous = now;
      draw(ctx!, game);
      if (game.stats.arrived !== arrived) report(game.stats);
      if (game.stats.arrived < DESTINATIONS.length) frame = requestAnimationFrame(tick);
    }
    function onKey(event: KeyboardEvent) {
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || !/^[123]$/.test(event.key)) return;
      toggleSwitch(game, Number(event.key) - 1);
    }
    draw(ctx, game);
    onStartup("ready");
    frame = requestAnimationFrame(tick);
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
    };
  }, [paused, finished, onStartup]);

  return (
    <>
      <PlayerScreen paused={paused}>
        <canvas width={800} height={600} ref={canvas} aria-label="Estación con tres agujas y cuatro andenes identificados por símbolos" className="absolute inset-0 h-full w-full" />
        {SWITCHES.map(([x, y], index) => {
          const position = { left: `${x / 8}%`, top: `${y / 6}%` };
          const number = <span className="rounded-sm border border-yellow bg-bg px-2 font-arcade text-xs">{index + 1}</span>;
          return isTouchPhone ? (
            <span key={index} className={`pointer-events-none ${switchMarkerClass}`} style={position}>{number}</span>
          ) : (
            <button key={index} type="button" disabled={paused || finished} aria-label={`Cambiar aguja ${index + 1}`}
              className={`cursor-pointer touch-manipulation ${switchMarkerClass}`} style={position}
              onClick={() => toggleSwitch(station.current, index)}>
              {number}
            </button>
          );
        })}
      </PlayerScreen>
      <TouchControls label="Controles táctiles de Cambio de agujas" paused={paused} finished={finished}>
        <div className="mx-auto grid max-w-md grid-cols-3 gap-1.5">
          {SWITCHES.map((_, index) => (
            <TouchControlButton key={index} label={`Cambiar aguja ${index + 1}`} {...bind(index)}>
              {index + 1}
            </TouchControlButton>
          ))}
        </div>
      </TouchControls>
    </>
  );
}
