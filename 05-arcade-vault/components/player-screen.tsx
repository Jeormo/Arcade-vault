"use client";

import { createContext, useContext, type ReactNode } from "react";

export type GameStartup = "loading" | "ready" | "error";
export const GameStartupContext = createContext<GameStartup>("ready");

const screenSizes = {
  wide: "aspect-4/3",
  harbour: "aspect-8/7",
  square: "aspect-square",
  foundry: "min-h-[min(440px,115vw)] sm:aspect-4/3 sm:min-h-0",
};

const spinnerCells = [
  "bg-cyan", "bg-cyan/53", "bg-cyan/27",
  "bg-magenta", "", "bg-cyan/13",
  "bg-magenta/53", "bg-yellow", "bg-yellow/53",
];

export function PlayerScreen({
  size = "wide",
  paused = false,
  loadingLabel,
  children,
}: {
  size?: keyof typeof screenSizes;
  paused?: boolean;
  loadingLabel?: string;
  children?: ReactNode;
}) {
  const startup = useContext(GameStartupContext);
  const label = loadingLabel ?? (startup === "loading" ? "CARGANDO PARTIDA…" : undefined);
  return (
    <div aria-busy={label ? true : undefined} className={`relative overflow-hidden rounded-[22px/26px] bg-screen shadow-[inset_0_0_50px_#000,0_0_30px_var(--game-faint)] ${screenSizes[size]}`}>
      {children}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_58%,#0008_100%),repeating-linear-gradient(0deg,#0000004d_0_1px,transparent_1px_3px)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,#ffffff10,transparent_35%)]" />
      {label && (
        <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-5.5 overflow-hidden bg-screen">
          <div className="absolute inset-x-0 h-[30%] animate-wipe bg-[linear-gradient(transparent,#00f5ff33,transparent)]" />
          <div aria-hidden="true" className="grid size-10 animate-spin grid-cols-3 gap-1">
            {spinnerCells.map((cell, index) => <span key={index} className={cell} />)}
          </div>
          <span className="font-arcade text-[11px] text-cyan">{label}</span>
        </div>
      )}
      {startup === "error" && (
        <p role="alert" className="absolute inset-0 grid place-items-center bg-screen p-6 text-center text-yellow">
          No se pudo iniciar el juego. Recarga la página para reintentar.
        </p>
      )}
      {paused && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-screen/80">
          <span className="animate-[blink_1s_steps(1)_infinite] font-arcade motion-reduce:animate-none text-[28px] text-yellow [text-shadow:0_0_14px_#f5ff00]">
            PAUSA
          </span>
          <span className="text-muted">Pulsa P o el botón CONTINUAR</span>
        </div>
      )}
    </div>
  );
}
