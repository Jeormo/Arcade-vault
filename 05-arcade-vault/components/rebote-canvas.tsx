"use client";

import { useEffect, useEffectEvent, useRef, type PointerEvent } from "react";
import { createReboteGame, REBOTE_HEIGHT, REBOTE_WIDTH, type ReboteStats } from "@/lib/games/rebote";

export function ReboteCanvas({ paused, finished, onStats, onGameOver }: {
  paused: boolean;
  finished: boolean;
  onStats: (stats: ReboteStats) => void;
  onGameOver: (score: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<ReturnType<typeof createReboteGame>>(undefined);
  const pointer = useRef<number | null>(null);
  const reportGameOver = useEffectEvent(onGameOver);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createReboteGame(canvas, { onStats, onGameOver: (score) => reportGameOver(score) });
    gameRef.current = game;
    return () => {
      game?.dispose();
      gameRef.current = undefined;
    };
  }, [onStats]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const game = gameRef.current;
    game?.setPaused(paused || finished);
    if (paused || finished) return;

    function onKey(event: KeyboardEvent) {
      if (event.code !== "ArrowLeft" && event.code !== "ArrowRight") return;
      const pressed = event.type === "keydown";
      if (pressed && (event.altKey || event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      if (!event.repeat) game?.setDirection(event.code === "ArrowLeft" ? -1 : 1, pressed);
    }

    function clearInput() {
      const id = pointer.current;
      pointer.current = null;
      if (id !== null && canvas?.hasPointerCapture(id)) canvas.releasePointerCapture(id);
      game?.clearInput();
    }

    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    window.addEventListener("blur", clearInput);
    document.addEventListener("visibilitychange", clearInput);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", clearInput);
      document.removeEventListener("visibilitychange", clearInput);
      clearInput();
    };
  }, [paused, finished, onStats]);

  function move(event: PointerEvent<HTMLCanvasElement>) {
    if (paused || finished) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    gameRef.current?.movePaddle((event.clientX - bounds.left) * REBOTE_WIDTH / bounds.width);
  }

  function release(event: PointerEvent<HTMLCanvasElement>) {
    if (pointer.current === event.pointerId) pointer.current = null;
  }

  return (
    <canvas
      ref={canvasRef}
      width={REBOTE_WIDTH}
      height={REBOTE_HEIGHT}
      className="block size-full touch-none"
      aria-label="Tablero de Rebote"
      onPointerDown={(event) => {
        if (paused || finished || pointer.current !== null || event.button !== 0) return;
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
  );
}
