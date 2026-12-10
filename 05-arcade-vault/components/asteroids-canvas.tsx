"use client";
import { useEffect, useEffectEvent, useRef, type PointerEvent } from "react";
import type { GameSkin } from "@/lib/game-skins";
import {
  ASTEROIDS_HEIGHT,
  ASTEROIDS_WIDTH,
  createAsteroidsGame,
  type AsteroidsAction,
  type AsteroidsStats,
} from "@/lib/games/asteroids";
const KEY_ACTIONS: Partial<Record<string, AsteroidsAction>> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "thrust",
  Space: "fire",
};
const TOUCH_ACTIONS = [
  { action: "left", label: "Girar a la izquierda", text: "←" },
  { action: "right", label: "Girar a la derecha", text: "→" },
  { action: "thrust", label: "Propulsar", text: "↑" },
  { action: "fire", label: "Disparar", text: "●" },
] as const;
type Props = {
  skin: GameSkin;
  paused: boolean;
  finished: boolean;
  onStats: (stats: AsteroidsStats) => void;
  onGameOver: (score: number) => void;
};
export function AsteroidsCanvas({
  skin,
  paused,
  finished,
  onStats,
  onGameOver,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<ReturnType<typeof createAsteroidsGame>>(null);
  const keyboard = useRef(new Set<AsteroidsAction>());
  const pointers = useRef(new Map<number, AsteroidsAction>());
  const reportGameOver = useEffectEvent(onGameOver);
  const readSkin = useEffectEvent(() => skin);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createAsteroidsGame(canvas, {
      onStats,
      onGameOver: (score) => reportGameOver(score),
    }, readSkin());
    gameRef.current = game;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => game?.setReducedMotion(motion.matches);
    updateMotion();
    motion.addEventListener("change", updateMotion);
    return () => {
      motion.removeEventListener("change", updateMotion);
      game?.dispose();
      gameRef.current = null;
    };
  }, [onStats]);
  useEffect(() => {
    gameRef.current?.setSkin(skin);
  }, [skin]);
  useEffect(() => {
    const game = gameRef.current;
    if (!game || finished) return;
    function onKeyDown(event: KeyboardEvent) {
      const action = KEY_ACTIONS[event.code];
      if (!action || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target instanceof HTMLSelectElement) return;
      if (action === "fire" && event.target instanceof HTMLButtonElement)
        return;
      event.preventDefault();
      if (event.repeat) return;
      keyboard.current.add(action);
      game?.setAction(action, true);
    }
    function onKeyUp(event: KeyboardEvent) {
      const action = KEY_ACTIONS[event.code];
      if (!action) return;
      keyboard.current.delete(action);
      if (![...pointers.current.values()].includes(action))
        game?.setAction(action, false);
    }
    function clearInput() {
      keyboard.current.clear();
      pointers.current.clear();
      game?.clearInput();
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clearInput);
    document.addEventListener("visibilitychange", clearInput);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearInput);
      document.removeEventListener("visibilitychange", clearInput);
      clearInput();
    };
  }, [finished, onStats]);
  useEffect(() => {
    keyboard.current.clear();
    pointers.current.clear();
    gameRef.current?.setPaused(paused);
  }, [paused, onStats]);
  function press(
    event: PointerEvent<HTMLButtonElement>,
    action: AsteroidsAction,
  ) {
    if (paused || finished || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, action);
    gameRef.current?.setAction(action, true);
  }
  function release(event: PointerEvent<HTMLButtonElement>) {
    const action = pointers.current.get(event.pointerId);
    if (!action) return;
    pointers.current.delete(event.pointerId);
    if (
      !keyboard.current.has(action) &&
      ![...pointers.current.values()].includes(action)
    )
      gameRef.current?.setAction(action, false);
  }
  return (
    <>
      <canvas
        ref={canvasRef}
        width={ASTEROIDS_WIDTH}
        height={ASTEROIDS_HEIGHT}
        aria-label="Área de juego de Asteroids"
        className="block h-full w-full"
      />
      <div
        role="group"
        aria-label="Controles táctiles de Asteroids"
        className="absolute inset-x-2 bottom-2 hidden touch-none select-none grid-cols-4 gap-1.5 any-pointer-coarse:grid"
      >
        {TOUCH_ACTIONS.map(({ action, label, text }) => (
          <button
            key={action}
            type="button"
            aria-label={label}
            disabled={paused || finished}
            onPointerDown={(event) => press(event, action)}
            onPointerUp={release}
            onPointerCancel={release}
            onLostPointerCapture={release}
            className="h-11 min-w-0 touch-none rounded border border-cyan/60 bg-bg/85 text-lg font-bold text-cyan active:bg-cyan active:text-bg disabled:opacity-40"
          >
            {text}
          </button>
        ))}
      </div>
    </>
  );
}
