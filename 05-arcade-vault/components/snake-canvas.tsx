"use client";

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from "react";
import { PlayerScreen, type GameStartup } from "@/components/player-screen";
import { TouchControlButton, TouchControls, useTouchPointers } from "@/components/touch-controls";
import type { GameSkin } from "@/lib/game-skins";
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

const PALETTES = {
  classic: {
    board: "#091612",
    checker: "#10241b",
    head: "#b7ff82",
    body: "#43dc81",
    eyes: "#091612",
    controlColor: "var(--color-green)",
    controlBorder: "#39ff888c",
  },
  neon: {
    board: "#0d102b",
    checker: "#171a3d",
    head: "#9cfaff",
    body: "#2363a2",
    eyes: "#0d102b",
    controlColor: "var(--color-cyan)",
    controlBorder: "#00f5ff99",
  },
  retro: {
    board: "#b7c677",
    checker: "#a7b96b",
    head: "#192819",
    body: "#344e28",
    eyes: "#d5e78a",
    controlColor: "#d5e78a",
    controlBorder: "#a7b96ba6",
  },
} as const;

function drawFruit(
  context: CanvasRenderingContext2D,
  fruit: NonNullable<ReturnType<typeof createSnakeGame>["state"]["fruit"]>,
  atlas: HTMLImageElement | null,
  skin: GameSkin,
) {
  const x = fruit.x * CELL + CELL / 2;
  const y = fruit.y * CELL + CELL / 2;
  if (skin === "retro") {
    // Sprite de cuatro niveles con tallo y dos píxeles de brillo.
    context.fillStyle = "#263a21";
    context.fillRect(x + 1, y - 10, 4, 5);
    context.fillRect(x - 6, y - 6, 12, 3);
    context.fillRect(x - 9, y - 3, 18, 9);
    context.fillRect(x - 6, y + 6, 12, 3);
    context.fillStyle = "#d5e78a";
    context.fillRect(x - 6, y - 2, 3, 3);
    context.fillRect(x - 3, y - 4, 2, 2);
    return;
  }

  if (skin === "neon") {
    context.save();
    context.shadowColor = "#ff67e4";
    context.shadowBlur = 5;
    context.strokeStyle = "#ff9cec";
    context.lineWidth = 2;
    context.beginPath();
    context.arc(x, y, 10, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  }

  if (atlas) {
    const [sourceX, sourceWidth] = FRUIT_CROPS[fruit.kind];
    const scale = (CELL - 4) / Math.max(sourceWidth, FRUIT_HEIGHT);
    const width = sourceWidth * scale;
    const height = FRUIT_HEIGHT * scale;
    context.drawImage(atlas, sourceX, FRUIT_ROW, sourceWidth, FRUIT_HEIGHT, x - width / 2, y - height / 2, width, height);
  } else {
    context.fillStyle = skin === "neon" ? "#ff9cec" : "#ff805d";
    context.beginPath();
    context.arc(x, y, 8, 0, Math.PI * 2);
    context.fill();
  }
}

function draw(
  context: CanvasRenderingContext2D,
  { body, direction, fruit }: ReturnType<typeof createSnakeGame>["state"],
  atlas: HTMLImageElement | null,
  skin: GameSkin,
) {
  const palette = PALETTES[skin];
  context.fillStyle = palette.board;
  context.fillRect(0, 0, SIZE, SIZE);
  context.fillStyle = palette.checker;
  for (let y = 0; y < SNAKE_GRID; y++) {
    for (let x = y % 2; x < SNAKE_GRID; x += 2) {
      context.fillRect(x * CELL, y * CELL, CELL, CELL);
    }
  }

  if (fruit) drawFruit(context, fruit, atlas, skin);

  body.forEach(({ x, y }, index) => {
    const left = x * CELL + 2;
    const top = y * CELL + 2;
    context.fillStyle = index === 0 ? palette.head : palette.body;
    context.fillRect(left, top, CELL - 4, CELL - 4);
    if (skin === "neon" && index > 0) {
      context.strokeStyle = "#6edffd";
      context.lineWidth = 2;
      context.strokeRect(left + 1, top + 1, CELL - 6, CELL - 6);
    }
    if (skin === "retro" && index > 0) {
      context.fillStyle = "#7a924e";
      context.fillRect(left + 6, top + 6, 8, 8);
    }
  });
  const x = body[0].x * CELL + CELL / 2 + direction.x * 4;
  const y = body[0].y * CELL + CELL / 2 + direction.y * 4;
  context.fillStyle = palette.eyes;
  for (const side of [-1, 1]) {
    context.fillRect(x + side * direction.y * 4 - 1, y + side * direction.x * 4 - 1, 3, 3);
  }
}

export function SnakeCanvas({ skin, paused, finished, onStartup, onStats, onGameOver }: {
  skin: GameSkin;
  paused: boolean;
  finished: boolean;
  onStartup: (status: GameStartup) => void;
  onStats: (stats: SnakeStats) => void;
  onGameOver: (score: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controlsRef = useRef<{
    turn: (direction: SnakeDirection) => void;
    clearInput: () => void;
    setPaused: (paused: boolean) => void;
    setSkin: (skin: GameSkin) => void;
  }>(null);
  const [started, setStarted] = useState(false);
  const reportGameOver = useEffectEvent(onGameOver);
  const readSkin = useEffectEvent(() => skin);
  const { bind } = useTouchPointers<SnakeDirection>({
    disabled: paused || finished,
    onTap: (direction) => controlsRef.current?.turn(direction),
    onClear: () => controlsRef.current?.clearInput(),
  });

  useEffect(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) {
      onStartup("error");
      return;
    }

    const game = createSnakeGame(FRUIT_CROPS.length);
    const image = new Image();
    let atlas: HTMLImageElement | null = null;
    let timer: number | undefined;
    let isPaused = false;
    let currentSkin = readSkin();

    const render = () => draw(context, game.state, atlas, currentSkin);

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
      if (event.target instanceof HTMLSelectElement) return;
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
      clearInput: game.clearInput,
      setPaused(paused) {
        isPaused = paused;
        if (paused) stop();
        else schedule();
      },
      setSkin(nextSkin) {
        if (currentSkin === nextSkin) return;
        currentSkin = nextSkin;
        render();
      },
    };

    image.onload = () => {
      atlas = image;
      render();
    };
    image.src = "/games/snake/fruits.png";
    render();
    onStartup("ready");
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      stop();
      image.onload = null;
      controlsRef.current = null;
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [onStartup, onStats]);

  useEffect(() => {
    controlsRef.current?.setSkin(skin);
  }, [skin]);

  useEffect(() => {
    controlsRef.current?.setPaused(paused || finished);
  }, [paused, finished, onStats]);

  return (
    <>
      <PlayerScreen size="square" paused={paused}>
        <canvas ref={canvasRef} width={SIZE} height={SIZE} className="block size-full" aria-label="Tablero de Snake" />
        {!started && !paused && (
          <p className="pointer-events-none absolute inset-x-0 bottom-[14%] mx-3 bg-screen/90 p-3 text-center font-bold text-ink">
            Elige una dirección para empezar
          </p>
        )}
      </PlayerScreen>
      <TouchControls label="Dirección de la serpiente" paused={paused} finished={finished}>
        <div
          className="mx-auto grid w-fit grid-cols-3 gap-1.5"
          style={{ "--game": PALETTES[skin].controlColor, "--game-dim": PALETTES[skin].controlBorder } as CSSProperties}
        >
          {CONTROLS.map(({ key, symbol, label, position }) => (
            <TouchControlButton
              key={key}
              label={label}
              {...bind(key)}
              className={position}
            >
              {symbol}
            </TouchControlButton>
          ))}
        </div>
      </TouchControls>
    </>
  );
}
