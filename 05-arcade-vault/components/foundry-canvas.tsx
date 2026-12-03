"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import {
  createFoundry,
  FOUNDRY_COLUMNS,
  FOUNDRY_ROWS,
  type FoundryAction,
  type FoundryStats,
} from "@/lib/games/foundry";

const CELL = 40;
const ACTIONS = [
  { code: "ArrowLeft", action: "left", label: "Mover a la izquierda", glyph: "←" },
  { code: "ArrowRight", action: "right", label: "Mover a la derecha", glyph: "→" },
  { code: "ArrowUp", action: "rotate", label: "Girar", glyph: "↻" },
  { code: "ArrowDown", action: "down", label: "Bajar", glyph: "↓" },
  { code: "Space", action: "drop", label: "Caída rápida", glyph: "⇊" },
] as const;

type Props = {
  paused: boolean;
  finished: boolean;
  onStats: (stats: FoundryStats) => void;
  onGameOver: (score: number) => void;
};

export function FoundryCanvas({ paused, finished, onStats, onGameOver }: Props) {
  const board = useRef<HTMLCanvasElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const press = useRef<(source: string | number, action: FoundryAction) => void>(null);
  const held = useRef(new Map<string | number, FoundryAction>());
  const game = useRef<ReturnType<typeof createFoundry> | null>(null);
  const report = useEffectEvent(onGameOver);

  useEffect(() => {
    game.current = createFoundry();
  }, []);

  useEffect(() => {
    const currentGame = game.current;
    const ctx = board.current?.getContext("2d");
    const nextCtx = preview.current?.getContext("2d");
    if (!currentGame || !ctx || !nextCtx || paused || finished) return;
    const engine = currentGame;
    const context = ctx;
    const nextContext = nextCtx;
    const inputs = held.current;
    const repeats = new Map<FoundryAction, number>();
    let frame = 0;
    let lastTime = performance.now();
    let lastStats = engine.view().stats;

    function tile(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, ghost = false) {
      ctx.fillStyle = color;
      if (ghost) {
        ctx.strokeStyle = color + "80";
        ctx.strokeRect(x * CELL + 3, y * CELL + 3, CELL - 6, CELL - 6);
        return;
      }
      ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
      ctx.fillStyle = "#22182755";
      ctx.fillRect(x * CELL + 5, y * CELL + 5, CELL - 10, CELL - 10);
    }

    function draw() {
      const { board, piece, next, landing, stats, finished } = engine.view();
      board.forEach((row, y) => row.forEach((color, x) => tile(context, x, y, color ?? "#251c2c")));
      if (!finished) {
        piece.shape.forEach((row, y) => row.forEach((filled, x) => {
          if (filled) tile(context, piece.x + x, landing + y, piece.color, true);
        }));
        piece.shape.forEach((row, y) => row.forEach((filled, x) => {
          if (filled) tile(context, piece.x + x, piece.y + y, piece.color);
        }));
      }
      nextContext.clearRect(0, 0, nextContext.canvas.width, nextContext.canvas.height);
      next.shape.forEach((row, y) => row.forEach((filled, x) => {
        if (filled) tile(nextContext, x, y, next.color);
      }));
      if (lastStats !== stats) onStats(stats);
      lastStats = stats;
      return finished;
    }

    function animate(now: number) {
      const active = new Set(inputs.values());
      for (const [action, deadline] of repeats) {
        if (!active.has(action)) repeats.delete(action);
        else if (now >= deadline) {
          engine.act(action);
          repeats.set(action, now + 70);
        }
      }
      engine.tick(Math.min(now - lastTime, 50));
      lastTime = now;
      if (draw()) report(lastStats.score);
      else frame = requestAnimationFrame(animate);
    }

    press.current = (source, action) => {
      if (inputs.has(source)) return;
      inputs.set(source, action);
      engine.act(action);
      if (action !== "rotate" && action !== "drop") repeats.set(action, performance.now() + 170);
    };
    function keyDown(event: KeyboardEvent) {
      const binding = ACTIONS.find(({ code }) => code === event.code);
      if (!binding || event.ctrlKey || event.metaKey || event.altKey ||
        (event.code === "Space" && event.target instanceof HTMLButtonElement)) return;
      event.preventDefault();
      if (!event.repeat) press.current?.(event.code, binding.action);
    }
    function keyUp(event: KeyboardEvent) {
      inputs.delete(event.code);
    }
    function clearInput() {
      inputs.clear();
      repeats.clear();
    }

    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", clearInput);
    document.addEventListener("visibilitychange", clearInput);
    draw();
    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", clearInput);
      document.removeEventListener("visibilitychange", clearInput);
      press.current = null;
      clearInput();
    };
  }, [paused, finished, onStats]);

  return (
    <div className="grid gap-3 p-3 sm:absolute sm:inset-0 sm:grid-rows-[minmax(0,1fr)_auto] sm:gap-4 sm:p-5">
      <div className="flex min-h-0 items-start justify-center gap-3 sm:gap-6">
        <canvas ref={board} width={FOUNDRY_COLUMNS * CELL} height={FOUNDRY_ROWS * CELL}
          aria-label="Tablero de Fundición"
          className="block h-auto w-[min(54vw,260px)] shrink-0 rounded border border-orange-300/50 bg-[#130f19] sm:h-full sm:w-auto" />
        <div className="grid gap-2">
          <span className="font-arcade text-[8px] text-orange-300">SIGUIENTE</span>
          <canvas ref={preview} width={3 * CELL} height={3 * CELL} aria-label="Próxima pieza"
            className="h-auto w-16 sm:w-[clamp(72px,8vw,120px)]" />
        </div>
      </div>
      <div role="group" aria-label="Controles de Fundición"
        className="mx-auto grid w-full max-w-md touch-none select-none grid-cols-5 gap-1.5">
        {ACTIONS.map(({ action, label, glyph }) => (
          <button key={action} type="button" aria-label={label} disabled={paused || finished}
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              press.current?.(event.pointerId, action);
            }}
            onPointerUp={(event) => held.current.delete(event.pointerId)}
            onPointerCancel={(event) => held.current.delete(event.pointerId)}
            onLostPointerCapture={(event) => held.current.delete(event.pointerId)}
            onClick={(event) => {
              if (event.detail !== 0) return;
              press.current?.("button", action);
              held.current.delete("button");
            }}
            className="min-h-11 touch-none rounded border border-orange-300/50 px-1 text-lg font-bold text-orange-300 active:bg-orange-300 active:text-bg disabled:opacity-40">
            {glyph}
          </button>
        ))}
      </div>
    </div>
  );
}
