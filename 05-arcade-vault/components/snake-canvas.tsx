"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  createSnakeGame,
  SNAKE_GRID,
  type SnakeDirection,
  type SnakeStats,
} from "@/lib/games/snake";

const CELL = 24;
const SIZE = SNAKE_GRID * CELL;
const FRUIT_ROW = 136;
const FRUIT_HEIGHT = 160;
// Source rectangles for the middle row of fruits.png.
const FRUIT_CROPS = [
  [34, 110], [186, 150], [378, 110], [540, 130], [712, 130], [894, 110],
  [1066, 110], [1228, 130], [1400, 130], [1582, 110], [1734, 150], [1906, 150],
  [2068, 170], [2250, 140], [2432, 130], [2604, 130], [2786, 110], [2948, 130],
  [3110, 150], [3302, 110], [3454, 150], [3637, 130],
];

const CONTROLS = [
  { key: "ArrowUp", symbol: "↑", label: "Arriba", position: "col-start-2" },
  { key: "ArrowLeft", symbol: "←", label: "Izquierda", position: "row-start-2" },
  { key: "ArrowDown", symbol: "↓", label: "Abajo", position: "row-start-2 col-start-2" },
  { key: "ArrowRight", symbol: "→", label: "Derecha", position: "row-start-2 col-start-3" },
] as const;

function draw(
  context: CanvasRenderingContext2D,
  { body, direction, fruit }: ReturnType<typeof createSnakeGame>["state"],
  atlas: HTMLImageElement | null,
) {
  context.fillStyle = "#091612";
  context.fillRect(0, 0, SIZE, SIZE);
  context.fillStyle = "#10241b";
  for (let y = 0; y < SNAKE_GRID; y++) {
    for (let x = y % 2; x < SNAKE_GRID; x += 2) {
      context.fillRect(x * CELL, y * CELL, CELL, CELL);
    }
  }

  if (fruit) {
    const [sourceX, sourceWidth] = FRUIT_CROPS[fruit.kind];
    const x = fruit.x * CELL + CELL / 2;
    const y = fruit.y * CELL + CELL / 2;
    if (atlas) {
      const scale = (CELL - 4) / Math.max(sourceWidth, FRUIT_HEIGHT);
      const width = sourceWidth * scale;
      const height = FRUIT_HEIGHT * scale;
      context.drawImage(atlas, sourceX, FRUIT_ROW, sourceWidth, FRUIT_HEIGHT, x - width / 2, y - height / 2, width, height);
    } else {
      context.fillStyle = "#ff805d";
      context.beginPath();
      context.arc(x, y, 8, 0, Math.PI * 2);
      context.fill();
    }
  }

  body.forEach(({ x, y }, index) => {
    context.fillStyle = index === 0 ? "#b7ff82" : "#43dc81";
    context.fillRect(x * CELL + 2, y * CELL + 2, CELL - 4, CELL - 4);
  });
  const x = body[0].x * CELL + CELL / 2 + direction.x * 4;
  const y = body[0].y * CELL + CELL / 2 + direction.y * 4;
  context.fillStyle = "#091612";
  for (const side of [-1, 1]) {
    context.fillRect(x + side * direction.y * 4 - 1, y + side * direction.x * 4 - 1, 3, 3);
  }
}

export function SnakeCanvas({ paused, finished, onStats, onGameOver }: {
  paused: boolean;
  finished: boolean;
  onStats: (stats: SnakeStats) => void;
  onGameOver: (score: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controlsRef = useRef<{
    turn: (direction: SnakeDirection) => void;
    setPaused: (paused: boolean) => void;
  }>(null);
  const [started, setStarted] = useState(false);
  const reportGameOver = useEffectEvent(onGameOver);

  useEffect(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;

    const game = createSnakeGame(FRUIT_CROPS.length);
    const image = new Image();
    let atlas: HTMLImageElement | null = null;
    let timer: number | undefined;
    let isPaused = false;

    const render = () => draw(context, game.state, atlas);

    function stop() {
      window.clearTimeout(timer);
      timer = undefined;
      game.clearInput();
    }

    function schedule() {
      const { started, finished, stepMs } = game.state;
      if (timer !== undefined || isPaused || document.hidden || !started || finished) return;
      timer = window.setTimeout(() => {
        timer = undefined;
        const previousScore = game.state.stats.score;
        game.step();
        const state = game.state;
        render();
        if (state.stats.score !== previousScore) onStats(state.stats);
        if (state.finished) reportGameOver(state.stats.score);
        else schedule();
      }, stepMs);
    }

    function turn(direction: SnakeDirection) {
      if (isPaused || document.hidden) return;
      const wasStarted = game.state.started;
      game.turn(direction);
      if (!wasStarted && game.state.started) setStarted(true);
      schedule();
    }

    function onKey(event: KeyboardEvent) {
      if (isPaused || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const control = CONTROLS.find(({ key }) => key === event.key);
      if (!control) return;
      event.preventDefault();
      if (!event.repeat) turn(control.key);
    }

    function onVisibilityChange() {
      if (document.hidden) stop();
      else schedule();
    }

    controlsRef.current = {
      turn,
      setPaused(paused) {
        isPaused = paused;
        if (paused) stop();
        else schedule();
      },
    };

    image.onload = () => {
      atlas = image;
      render();
    };
    image.src = "/games/snake/fruits.png";
    render();
    window.addEventListener("keydown", onKey);
    window.addEventListener("blur", game.clearInput);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      stop();
      image.onload = null;
      controlsRef.current = null;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("blur", game.clearInput);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [onStats]);

  useEffect(() => {
    controlsRef.current?.setPaused(paused || finished);
  }, [paused, finished, onStats]);

  return (
    <div className="flex flex-col items-center">
      <div className="relative aspect-square w-full">
        <canvas ref={canvasRef} width={SIZE} height={SIZE} className="block size-full" aria-label="Tablero de Snake" />
        {!started && !paused && (
          <p className="pointer-events-none absolute inset-x-0 bottom-[14%] mx-3 bg-screen/90 p-3 text-center font-bold text-ink">
            Pulsa ↑, ↓ o → para empezar
          </p>
        )}
      </div>
      <div role="group" aria-label="Dirección de la serpiente" className="grid grid-cols-3 gap-1.5 p-3">
        {CONTROLS.map(({ key, symbol, label, position }) => (
          <button
            key={key}
            type="button"
            aria-label={label}
            disabled={paused || finished}
            onClick={() => controlsRef.current?.turn(key)}
            className={`size-11 touch-manipulation cursor-pointer rounded-md border border-green/55 bg-bg text-xl font-bold text-green hover:bg-green/15 active:bg-green/30 disabled:cursor-not-allowed disabled:opacity-50 ${position}`}
          >
            {symbol}
          </button>
        ))}
      </div>
    </div>
  );
}
