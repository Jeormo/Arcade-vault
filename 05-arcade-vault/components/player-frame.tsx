"use client";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AsteroidsCanvas } from "@/components/asteroids-canvas";
import { FoundryCanvas } from "@/components/foundry-canvas";
import { ReboteCanvas } from "@/components/rebote-canvas";
import { RailCanvas } from "@/components/cambio-de-agujas-canvas";
import { RAIL_START, type RailStats } from "@/lib/games/cambio-de-agujas";
import { SnakeCanvas } from "@/components/snake-canvas";
import { GameOverModal, type PublicationState } from "@/components/game-over-modal";
import { GameStartupContext, PlayerScreen, type GameStartup } from "@/components/player-screen";
import { useTouchPhoneMode } from "@/components/touch-controls";
import { gameVars } from "@/components/game-style";
import { publishGameScore } from "@/app/(player)/juegos/[id]/jugar/actions";
import { useSession } from "@/components/session-provider";
import { GAME_SKINS, type GameSkin } from "@/lib/game-skins";
import { hasPlayableEngine, type Game } from "@/lib/games";
import { ASTEROIDS_START, type AsteroidsStats } from "@/lib/games/asteroids";
import { FOUNDRY_START, type FoundryStats } from "@/lib/games/foundry";
import { FARO_START } from "@/lib/games/frogger";
import { REBOTE_START } from "@/lib/games/rebote";
import { SNAKE_START, type SnakeStats } from "@/lib/games/snake";
import { formatRank, formatScore } from "@/lib/scores";
const FaroCanvas = dynamic(() => import("@/components/frogger-canvas").then(module => module.FaroCanvas), {
  ssr: false,
  loading: () => <PlayerScreen size="harbour" loadingLabel="CARGANDO PARTIDA…" />,
});
const hudButton =
  "cursor-pointer border-2 bg-transparent px-3 py-2.5 font-arcade text-[9px] active:translate-y-0.5 active:scale-93 disabled:cursor-not-allowed disabled:opacity-50";
function HudStat({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className: string;
}) {
  return (
    <span className="flex flex-col gap-1">
      <span className="text-[11px] font-bold tracking-[1px] text-dim">
        {label}
      </span>
      <span className={`font-arcade text-xs ${className}`}>{value}</span>
    </span>
  );
}
export function PlayerFrame({ game }: { game: Game }) {
  const isAsteroids = game.id === "asteroids";
  const isFoundry = game.id === "tetris";
  const isRebote = game.id === "arkanoid";
  const isSnake = game.id === "snake";
  const isFaro = game.id === "frogger";
  const hasSkins = isAsteroids || isSnake || isFaro;
  const isPlayable = hasPlayableEngine(game.id);
  const isRail = game.id === "cambio-de-agujas";
  const phoneMode = useTouchPhoneMode();
  const isTouchPhone = phoneMode !== "unavailable";
  const controlsHint = isTouchPhone && (isAsteroids || isRebote || isRail)
    ? phoneMode === "landscape"
      ? "Gira el teléfono a vertical para usar el panel táctil."
      : isAsteroids ? "← → Girar · B Acelerar · A Disparar"
        : isRebote ? "Mantén ← o → para mover la pala." : "Pulsa 1, 2 o 3 en el panel para cambiar de vía."
    : game.controls;
  const initialStats = isFaro ? FARO_START : isRail ? RAIL_START : isFoundry ? FOUNDRY_START
    : isRebote ? REBOTE_START : isSnake ? SNAKE_START : ASTEROIDS_START;
  const router = useRouter();
  const { user, playerName, saveScore } = useSession();
  // Cada «JUGAR DE NUEVO» incrementa run y reinicia la carga.
  const [run, setRun] = useState(0);
  const [startup, setStartup] = useState<GameStartup>("loading");
  const [paused, setPaused] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [skin, setSkin] = useState<GameSkin>("classic");
  const [stats, setStats] = useState<AsteroidsStats | FoundryStats | SnakeStats | RailStats>(initialStats);
  const [finalScore, setFinalScore] = useState<number | null>(null);
  const [publication, setPublication] = useState<PublicationState | null>(null);
  const activePublication = useRef<symbol | null>(null);
  const runClosed = useRef(false);
  const finished = finalScore !== null || exiting;
  const canPause = (!isPlayable || startup === "ready") && !finished;
  useEffect(() => {
    if (!canPause) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLSelectElement) return;
      if (!e.repeat && (e.key === "p" || e.key === "P" || e.key === "Escape")) {
        setPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canPause]);
  const exit = () => {
    runClosed.current = true;
    activePublication.current = null;
    setExiting(true);
    router.push("/biblioteca");
  };
  const replay = () => {
    runClosed.current = false;
    activePublication.current = null;
    setPublication(null);
    setFinalScore(null);
    setPaused(false);
    setStats(initialStats);
    setStartup("loading");
    setRun((r) => r + 1);
  };
  const publish = async (score: number) => {
    if (activePublication.current) return;
    const request = Symbol();
    activePublication.current = request;
    setPublication({ status: "saving" });
    let result: PublicationState;
    try {
      result = await publishGameScore(game.id, score);
    } catch {
      result = { status: "error", message: "No se pudo publicar la puntuación. Inténtalo de nuevo." };
    }
    if (activePublication.current === request) {
      activePublication.current = null;
      setPublication(result);
    }
  };
  const finishGame = (score: number) => {
    if (runClosed.current) return;
    runClosed.current = true;
    if (user) {
      void publish(score);
    } else {
      saveScore(game.id, score);
    }
    setFinalScore(score);
  };
  const simulateEnd = () => {
    setPaused(false);
    setFinalScore(2000 + Math.floor(Math.random() * 30000));
  };
  return (
    <main
      style={gameVars(game)}
      className={`mx-auto flex animate-fade flex-col gap-4.5 px-4 pt-5 pb-12 ${isFaro ? "max-w-185 max-sm:gap-3 max-sm:px-2 max-sm:py-3" : isSnake ? "max-w-170" : "max-w-250"}`}
    >
      {/* HUD */}
      <div className={`flex flex-wrap items-center gap-x-6 gap-y-3 border-2 border-cyan/33 bg-bg/87 px-4 py-3 ${isFaro ? "max-sm:flex-col max-sm:gap-2.5 max-sm:p-2.5" : ""}`}>
        <h1 className="m-0 font-arcade text-[11px] font-normal text-(--game) [text-shadow:0_0_8px_var(--game)]">
          {game.title}
        </h1>
        <div className={isFaro
          ? "flex flex-1 flex-wrap gap-x-5 gap-y-2 max-sm:w-full max-sm:justify-between max-sm:gap-x-2 max-sm:text-center [&>span:last-child]:[overflow-wrap:anywhere] max-sm:[&>span:last-child]:max-w-[36%]"
          : "flex flex-1 flex-wrap gap-5"}>
          <HudStat
            label="PUNTUACIÓN"
            value={formatScore(stats.score)}
            className="text-yellow"
          />
          <HudStat
            label={isRail ? "LLEGADOS" : isFoundry ? "FILAS" : isSnake ? "LONGITUD" : "VIDAS"}
            value={"arrived" in stats ? `${stats.arrived}/20` : "lines" in stats ? formatRank(stats.lines) : "length" in stats ? formatRank(stats.length) : "♥".repeat(stats.lives) || "—"}
            className="text-magenta"
          />
          <HudStat
            label={isRail ? "RACHA" : "NIVEL"}
            value={formatRank("streak" in stats ? stats.streak : stats.level)}
            className="text-cyan"
          />
          <HudStat label="JUGADOR" value={playerName} className="text-ink" />
        </div>
        <div className={isFaro
          ? "flex items-center gap-2.5 [&>button]:min-h-11 max-sm:grid max-sm:w-full max-sm:grid-cols-[1.2fr_0.8fr_auto] max-sm:gap-1.5 max-sm:[&>button]:px-1"
          : `flex gap-2.5 ${hasSkins ? "flex-wrap items-center" : ""}`}>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            disabled={!canPause}
            aria-pressed={paused}
            className={`${hudButton} border-yellow text-yellow enabled:hover:bg-yellow enabled:hover:text-bg`}
          >
            {paused ? "CONTINUAR" : "PAUSA"}
          </button>
          <button
            type="button"
            onClick={exit}
            className={`${hudButton} border-magenta text-magenta hover:bg-magenta hover:text-bg`}
          >
            SALIR
          </button>
          {hasSkins && (
            <label className="flex min-h-11 items-center gap-2 font-arcade text-[9px] text-cyan">
              <span className={isFaro ? "max-[370px]:sr-only" : undefined}>Skin</span>
              <select
                value={skin}
                onChange={(event) => setSkin(event.currentTarget.value as GameSkin)}
                className="min-h-11 cursor-pointer rounded-none border-2 border-cyan/60 bg-bg px-2 text-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow"
              >
                {Object.entries(GAME_SKINS).map(([id, label]) => (
                  <option key={id} value={id}>{label}</option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>
      {/* Carcasa CRT */}
      <div className="rounded-[34px] bg-[linear-gradient(160deg,#26262f,#121218_55%,#0b0b10)] p-[clamp(14px,3vw,34px)] shadow-[0_30px_80px_#000c,inset_0_2px_0_#ffffff14,inset_0_-6px_18px_#0009,0_0_0_2px_#1d1d26]">
        <GameStartupContext.Provider value={isPlayable ? startup : "ready"}>
          {isFaro ? (
            <FaroCanvas key={run} onStartup={setStartup} skin={skin} paused={paused} finished={finished} onStats={setStats} onGameOver={finishGame} />
          ) : isRail ? (
            <RailCanvas key={run} onStartup={setStartup} paused={paused} finished={finished} isTouchPhone={isTouchPhone} onStats={setStats} onGameOver={finishGame} />
          ) : isFoundry ? (
            <FoundryCanvas key={run} onStartup={setStartup} paused={paused} finished={finished} onStats={setStats} onGameOver={finishGame} />
          ) : isAsteroids ? (
            <AsteroidsCanvas key={run} onStartup={setStartup} skin={skin} paused={paused} finished={finished} onStats={setStats} onGameOver={finishGame} />
          ) : isRebote ? (
            <ReboteCanvas key={run} onStartup={setStartup} paused={paused} finished={finished} isTouchPhone={isTouchPhone} onStats={setStats} onGameOver={finishGame} />
          ) : isSnake ? (
            <SnakeCanvas key={run} onStartup={setStartup} skin={skin} paused={paused} finished={finished} onStats={setStats} onGameOver={finishGame} />
          ) : (
            <PlayerScreen paused={paused}>
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4.5 p-6 text-center">
                <span className="font-arcade text-[clamp(16px,3vw,22px)] text-(--game) [text-shadow:0_0_12px_var(--game)]">
                  {game.title}
                </span>
                <span className="font-bold text-yellow">
                  CARTUCHO NO CARGADO
                </span>
                <span className="max-w-[36ch] leading-normal text-muted">
                  Este juego todavía no tiene motor. Simula el final de una
                  partida para probar el guardado de puntuaciones.
                </span>
              </div>
              <button
                type="button"
                onClick={simulateEnd}
                disabled={!canPause}
                className="absolute right-4 bottom-4 cursor-pointer border-2 border-magenta bg-bg/80 px-3 py-2.5 font-arcade text-[8px] text-magenta hover:bg-magenta hover:text-bg"
              >
                SIMULAR FIN DE PARTIDA
              </button>
            </PlayerScreen>
          )}
        </GameStartupContext.Provider>
        <div className={`mt-3.5 flex flex-wrap items-center justify-between gap-3 px-1.5 ${isFaro ? "max-sm:gap-y-2" : ""}`}>
          <span className="font-arcade text-[8px] text-faint">
            ARCADE VAULT · CRT-84
          </span>
          <span className={isFaro ? "text-[13px] text-muted max-sm:order-last max-sm:w-full" : "text-[13px] text-dim"}>{controlsHint}</span>
          <span
            aria-hidden="true"
            className="size-2.5 rounded-full bg-green shadow-[0_0_10px_#39ff88]"
          />
        </div>
      </div>
      {finalScore !== null && (
        <GameOverModal
          score={finalScore}
          {...(isPlayable
            ? publication
              ? {
                  saveMode: "publish" as const,
                  publication,
                  onRetry: () => void publish(finalScore),
                }
              : { saveMode: "automatic" as const }
            : {
                saveMode: "manual" as const,
                saveNote: "Esta puntuación se guarda en este dispositivo.",
                onSave: () => saveScore(game.id, finalScore),
              })}
          onReplay={replay}
          onExit={exit}
        />
      )}
    </main>
  );
}
