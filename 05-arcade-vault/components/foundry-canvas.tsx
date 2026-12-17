"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { PlayerScreen, type GameStartup } from "@/components/player-screen";
import { TouchControlButton, TouchControls, useTouchPointers } from "@/components/touch-controls";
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
  onStartup: (status: GameStartup) => void;
  onStats: (stats: FoundryStats) => void;
  onGameOver: (score: number) => void;
};

export function FoundryCanvas({ paused, finished, onStartup, onStats, onGameOver }: Props) {
  const board = useRef<HTMLCanvasElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const press = useRef<(source: string | number, action: FoundryAction) => void>(null);
  const held = useRef(new Map<string | number, FoundryAction>());
  const game = useRef<ReturnType<typeof createFoundry> | null>(null);
  const report = useEffectEvent(onGameOver);
  const { bind } = useTouchPointers<FoundryAction>({
    disabled: paused || finished,
    onPress: (action, pointerId) => press.current?.(pointerId, action),
    onRelease: (_, pointerId) => held.current.delete(pointerId),
    onClear: () => held.current.clear(),
  });

  useEffect(() => {
    game.current = createFoundry();
  }, []);

  useEffect(() => {
    const currentGame = game.current;
    const ctx = board.current?.getContext("2d");
    const nextCtx = preview.current?.getContext("2d");
    if (paused || finished) return;
    if (!currentGame || !ctx || !nextCtx) {
      onStartup("error");
      return;
    }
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
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    draw();
    onStartup("ready");
    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      press.current = null;
      inputs.clear();
    };
  }, [paused, finished, onStartup, onStats]);

  return (
    <>
      <PlayerScreen size="foundry" paused={paused}>
        <div className="flex items-start justify-center gap-3 p-3 sm:absolute sm:inset-0 sm:gap-6 sm:p-5">
          <canvas ref={board} width={FOUNDRY_COLUMNS * CELL} height={FOUNDRY_ROWS * CELL}
            aria-label="Tablero de Fundición"
            className="block h-auto w-[min(54vw,260px)] shrink-0 rounded border border-orange-300/50 bg-[#130f19] sm:h-full sm:w-auto" />
          <div className="grid gap-2">
            <span className="font-arcade text-[8px] text-orange-300">SIGUIENTE</span>
            <canvas ref={preview} width={3 * CELL} height={3 * CELL} aria-label="Próxima pieza"
              className="h-auto w-16 sm:w-[clamp(72px,8vw,120px)]" />
          </div>
        </div>
      </PlayerScreen>
      <TouchControls label="Controles táctiles de Fundición" paused={paused} finished={finished}>
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1.5">
          {ACTIONS.map(({ action, label, glyph }) => (
            <TouchControlButton key={action} label={label}
              {...bind(action)}
              onClick={(event) => {
                if (event.detail !== 0 || paused || finished || document.hidden) return;
                press.current?.("button", action);
                held.current.delete("button");
              }}
            >
              {glyph}
            </TouchControlButton>
          ))}
        </div>
      </TouchControls>
    </>
  );
}
