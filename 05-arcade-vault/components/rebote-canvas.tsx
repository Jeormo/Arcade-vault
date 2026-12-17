"use client";

import { useEffect, useEffectEvent, useRef, type PointerEvent } from "react";
import { PlayerScreen, type GameStartup } from "@/components/player-screen";
import { TouchControlButton, TouchControls, useTouchPointers } from "@/components/touch-controls";
import { createReboteGame, REBOTE_HEIGHT, REBOTE_WIDTH, type ReboteStats } from "@/lib/games/rebote";

type Direction = -1 | 1;
const controls = [
  { direction: -1, label: "Mover la pala a la izquierda", glyph: "←" },
  { direction: 1, label: "Mover la pala a la derecha", glyph: "→" },
] as const;

export function ReboteCanvas({ paused, finished, isTouchPhone, onStartup, onStats, onGameOver }: {
  paused: boolean;
  finished: boolean;
  isTouchPhone: boolean;
  onStartup: (status: GameStartup) => void;
  onStats: (stats: ReboteStats) => void;
  onGameOver: (score: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<ReturnType<typeof createReboteGame>>(undefined);
  const pointer = useRef<number | null>(null);
  const keyboard = useRef(new Set<Direction>());
  const reportGameOver = useEffectEvent(onGameOver);
  const { bind, isHeld } = useTouchPointers<Direction>({
    disabled: paused || finished,
    onPress: (direction) => gameRef.current?.setDirection(direction, true),
    onRelease(direction) {
      if (!keyboard.current.has(direction) && !isHeld(direction)) gameRef.current?.setDirection(direction, false);
    },
    onClear() {
      const canvas = canvasRef.current;
      const id = pointer.current;
      pointer.current = null;
      if (id !== null && canvas?.hasPointerCapture(id)) canvas.releasePointerCapture(id);
      keyboard.current.clear();
      gameRef.current?.clearInput();
    },
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createReboteGame(canvas, { onStats, onGameOver: (score) => reportGameOver(score) });
    gameRef.current = game;
    onStartup(game ? "ready" : "error");
    return () => {
      game?.dispose();
      gameRef.current = undefined;
    };
  }, [onStartup, onStats]);

  useEffect(() => {
    const game = gameRef.current;
    game?.setPaused(paused || finished);
    if (paused || finished) return;

    function onKey(event: KeyboardEvent) {
      if (event.code !== "ArrowLeft" && event.code !== "ArrowRight") return;
      const pressed = event.type === "keydown";
      if (pressed && (event.altKey || event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      if (event.repeat) return;
      const direction = event.code === "ArrowLeft" ? -1 : 1;
      if (pressed) keyboard.current.add(direction);
      else keyboard.current.delete(direction);
      game?.setDirection(direction, pressed || isHeld(direction));
    }

    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
    };
  }, [paused, finished, isHeld, onStats]);

  function move(event: PointerEvent<HTMLCanvasElement>) {
    if (isTouchPhone || paused || finished) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    gameRef.current?.movePaddle((event.clientX - bounds.left) * REBOTE_WIDTH / bounds.width);
  }

  function release(event: PointerEvent<HTMLCanvasElement>) {
    if (pointer.current === event.pointerId) pointer.current = null;
  }

  return (
    <>
      <PlayerScreen paused={paused}>
        <canvas
          ref={canvasRef}
          width={REBOTE_WIDTH}
          height={REBOTE_HEIGHT}
          className={`block size-full ${isTouchPhone ? "" : "touch-none"}`}
          aria-label="Tablero de Rebote"
          onPointerDown={(event) => {
            if (isTouchPhone || paused || finished || pointer.current !== null || event.button !== 0) return;
            if (event.pointerType !== "mouse") {
              event.currentTarget.setPointerCapture(event.pointerId);
              pointer.current = event.pointerId;
            }
            move(event);
          }}
          onPointerMove={(event) => {
            if (pointer.current === event.pointerId ||
              (pointer.current === null && event.pointerType === "mouse")) move(event);
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onLostPointerCapture={release}
        />
      </PlayerScreen>
      <TouchControls label="Controles táctiles de Rebote" paused={paused} finished={finished}>
        <div className="mx-auto grid max-w-md grid-cols-2 gap-1.5">
          {controls.map(({ direction, label, glyph }) => (
            <TouchControlButton
              key={direction}
              label={label}
              {...bind(direction)}
            >
              {glyph}
            </TouchControlButton>
          ))}
        </div>
      </TouchControls>
    </>
  );
}
