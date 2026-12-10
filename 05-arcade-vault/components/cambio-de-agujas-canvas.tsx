import { useEffect, useEffectEvent, useRef } from "react";
import { ARRIVAL_X, createStation, DESTINATIONS, PLATFORMS, SWITCHES, trainY, type RailStats, type Station } from "@/lib/games/cambio-de-agujas";

const symbols = ["●", "▲", "■", "◆"];
const colors = ["#61edff", "#ff849f", "#ffdc65", "#80ffae"];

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
  onStats: (stats: RailStats) => void;
  onGameOver: (score: number) => void;
};

export function RailCanvas({ paused, finished, onStats, onGameOver }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const station = useRef<Station | null>(null);
  const report = useEffectEvent((stats: RailStats) => {
    onStats({ ...stats });
    if (stats.arrived === DESTINATIONS.length) onGameOver(stats.score);
  });
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || paused || finished) return;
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
      const index = Number(event.key) - 1;
      game.switches[index] = !game.switches[index];
    }
    frame = requestAnimationFrame(tick);
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
    };
  }, [paused, finished]);

  return <>
    <canvas width={800} height={600} ref={canvas} aria-label="Estación con tres agujas y cuatro andenes identificados por símbolos" className="absolute inset-0 h-full w-full" />
    {SWITCHES.map(([x, y], i) => (
      <button key={i} type="button" disabled={paused || finished} aria-label={`Cambiar aguja ${i + 1}`}
        className="absolute grid min-h-11 min-w-11 -translate-x-1/2 -translate-y-full cursor-pointer touch-manipulation place-items-center text-yellow"
        style={{ left: `${x / 8}%`, top: `${y / 6}%` }}
        onClick={() => {
          const game = station.current;
          if (game) game.switches[i] = !game.switches[i];
        }}>
        <span className="rounded-sm border border-yellow bg-bg px-2 font-arcade text-xs">{i + 1}</span>
      </button>
    ))}
  </>;
}
