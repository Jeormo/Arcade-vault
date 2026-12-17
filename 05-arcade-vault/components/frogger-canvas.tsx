"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { PlayerScreen, type GameStartup } from "@/components/player-screen";
import type { GameSkin } from "@/lib/game-skins";
import {
  advanceFaro, CANVAS_H, CANVAS_W, createFaroGame,
  type Direction, type FaroState, type FaroStats,
} from "@/lib/games/frogger";
import { createFaroPainter } from "@/lib/games/frogger-draw";

const directions = new Map<string, Direction>([
  ["ArrowLeft", "left"], ["ArrowRight", "right"], ["ArrowUp", "up"], ["ArrowDown", "down"],
]);

type Props = {
  skin: GameSkin;
  paused: boolean;
  finished: boolean;
  onStartup: (status: GameStartup) => void;
  onStats: (stats: FaroStats) => void;
  onGameOver: (score: number) => void;
};

export function FaroCanvas({ skin, paused, finished, onStartup, onStats, onGameOver }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef<FaroState | null>(null);
  const painter = useRef<ReturnType<typeof createFaroPainter> | null>(null);
  const paint = useEffectEvent((game: FaroState, reducedMotion: boolean) => {
    painter.current?.(game, skin, reducedMotion);
  });
  const report = useEffectEvent((stats: FaroStats) => {
    onStats({ ...stats });
    if (stats.lives === 0) onGameOver(stats.score);
  });

  useEffect(() => {
    if (paused || finished) return;
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) {
      onStartup("error");
      return;
    }
    painter.current ??= createFaroPainter(ctx);
    const game = state.current ??= createFaroGame();
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let previous: number | undefined;

    const tick = (now: number) => {
      const { score, lives, level } = game.stats;
      if (previous !== undefined) advanceFaro(game, Math.min(now - previous, 100));
      previous = now;
      paint(game, motion.matches);
      if (score !== game.stats.score || lives !== game.stats.lives || level !== game.stats.level) {
        report(game.stats);
      }
      if (game.stats.lives > 0) frame = requestAnimationFrame(tick);
    };

    function onKey(event: KeyboardEvent) {
      if (game.stats.lives === 0) return;
      if (event.ctrlKey || event.altKey || event.metaKey || event.target instanceof HTMLSelectElement) return;
      const direction = directions.get(event.key);
      if (!direction) return;
      event.preventDefault();
      if (!event.repeat && !game.pendingDir) game.pendingDir = direction;
    }
    function clearInput() {
      game.pendingDir = null;
      previous = undefined;
    }

    paint(game, motion.matches);
    onStartup("ready");
    frame = requestAnimationFrame(tick);
    window.addEventListener("keydown", onKey);
    window.addEventListener("blur", clearInput);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("blur", clearInput);
      clearInput();
    };
  }, [paused, finished, onStartup]);

  useEffect(() => {
    if (!paused || finished) return;
    const game = state.current;
    if (!game) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const redraw = () => painter.current?.(game, skin, motion.matches);
    redraw();
    motion.addEventListener("change", redraw);
    return () => motion.removeEventListener("change", redraw);
  }, [paused, finished, skin]);

  return (
    <PlayerScreen size="harbour" paused={paused}>
      <canvas ref={canvas} width={CANVAS_W} height={CANVAS_H} className="absolute inset-0 h-full w-full"
        aria-label="Faro a Faro. Usa las flechas para guiar la chispa por el muelle y la bahía hasta los cinco faros." />
    </PlayerScreen>
  );
}
