"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { PlayerScreen, type GameStartup } from "@/components/player-screen";
import { TouchControlButton, TouchControls, useTouchPointers } from "@/components/touch-controls";
import "./asteroids-gamepad.css";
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
const NO_TOUCHES: ReadonlySet<AsteroidsAction> = new Set();
type Props = {
  skin: GameSkin;
  paused: boolean;
  finished: boolean;
  onStartup: (status: GameStartup) => void;
  onStats: (stats: AsteroidsStats) => void;
  onGameOver: (score: number) => void;
};
export function AsteroidsCanvas({
  skin,
  paused,
  finished,
  onStartup,
  onStats,
  onGameOver,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<ReturnType<typeof createAsteroidsGame>>(null);
  const keyboard = useRef(new Set<AsteroidsAction>());
  const [pressed, setPressed] = useState(NO_TOUCHES);
  const reportGameOver = useEffectEvent(onGameOver);
  const readSkin = useEffectEvent(() => skin);
  const { bind, isHeld } = useTouchPointers<AsteroidsAction>({
    disabled: paused || finished,
    onPress(action) {
      gameRef.current?.setAction(action, true, action === "fire");
      setPressed((actions) => actions.has(action) ? actions : new Set([...actions, action]));
    },
    onRelease(action) {
      const heldByPointer = isHeld(action);
      gameRef.current?.setAction(action, keyboard.current.has(action) || heldByPointer, heldByPointer);
      if (!heldByPointer) {
        setPressed((actions) => new Set([...actions].filter((held) => held !== action)));
      }
    },
    onClear() {
      keyboard.current.clear();
      gameRef.current?.clearInput();
      setPressed(NO_TOUCHES);
    },
  });
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createAsteroidsGame(canvas, {
      onStats,
      onGameOver: (score) => reportGameOver(score),
    }, readSkin());
    gameRef.current = game;
    onStartup(game ? "ready" : "error");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => game?.setReducedMotion(motion.matches);
    updateMotion();
    motion.addEventListener("change", updateMotion);
    return () => {
      motion.removeEventListener("change", updateMotion);
      game?.dispose();
      gameRef.current = null;
    };
  }, [onStartup, onStats]);
  useEffect(() => {
    gameRef.current?.setSkin(skin);
  }, [skin]);
  useEffect(() => {
    const game = gameRef.current;
    if (!game || paused || finished) return;
    const { setAction } = game;
    function onKeyDown(event: KeyboardEvent) {
      const action = KEY_ACTIONS[event.code];
      if (!action || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target instanceof HTMLSelectElement) return;
      if (action === "fire" && event.target instanceof HTMLButtonElement)
        return;
      event.preventDefault();
      if (event.repeat) return;
      keyboard.current.add(action);
      setAction(action, true, isHeld(action));
    }
    function onKeyUp(event: KeyboardEvent) {
      const action = KEY_ACTIONS[event.code];
      if (!action) return;
      keyboard.current.delete(action);
      if (!isHeld(action)) setAction(action, false);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [paused, finished, isHeld, onStats]);
  useEffect(() => {
    gameRef.current?.setPaused(paused || finished);
  }, [paused, finished, onStats]);
  return (
    <>
      <PlayerScreen paused={paused}>
        <canvas
          ref={canvasRef}
          width={ASTEROIDS_WIDTH}
          height={ASTEROIDS_HEIGHT}
          aria-label="Área de juego de Asteroids"
          className="block h-full w-full"
        />
      </PlayerScreen>
      <TouchControls label="Gamepad MK-II de Asteroids" paused={paused} finished={finished}>
        <div className="asteroids-gamepad">
          <div role="group" aria-label="Giro" className="asteroids-gamepad-directions">
            <TouchControlButton label="Girar a la izquierda" className="asteroids-gamepad-direction" data-pressed={pressed.has("left")} {...bind("left")}>
              ←
            </TouchControlButton>
            <span aria-hidden="true" className="asteroids-gamepad-hub" />
            <TouchControlButton label="Girar a la derecha" className="asteroids-gamepad-direction" data-pressed={pressed.has("right")} {...bind("right")}>
              →
            </TouchControlButton>
          </div>
          <div role="group" aria-label="Aceleración y disparo" className="asteroids-gamepad-actions">
            <TouchControlButton label="B, acelerar" className="asteroids-gamepad-action" data-pressed={pressed.has("thrust")} {...bind("thrust")}>
              B
            </TouchControlButton>
            <TouchControlButton label="A, disparar" className="asteroids-gamepad-action asteroids-gamepad-fire" data-pressed={pressed.has("fire")} {...bind("fire")}>
              A
            </TouchControlButton>
          </div>
        </div>
      </TouchControls>
    </>
  );
}
