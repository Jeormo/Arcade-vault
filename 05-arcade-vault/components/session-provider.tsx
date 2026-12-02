"use client";
import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { GameId } from "@/lib/games";
import type { ScoreEntry } from "@/lib/scores";
import {
  GUEST_NAME,
  addLocalScore,
  getServerScoresSnapshot,
  getScoresSnapshot,
  subscribeScores,
  type LocalScores,
  type User,
} from "@/lib/session";
type SessionValue = {
  user: User | null;
  /** Nombre con el que se juega: el del usuario o "INVITADO". */
  playerName: string;
  localScores: LocalScores;
  /** Guarda una partida con el nombre del jugador actual y la fecha de ahora. */
  saveScore: (id: GameId, score: number) => ScoreEntry;
};
const SessionContext = createContext<SessionValue | null>(null);
export function SessionProvider({
  children,
  user,
}: {
  children: React.ReactNode;
  user: User | null;
}) {
  const localScores = useSyncExternalStore(
    subscribeScores,
    getScoresSnapshot,
    getServerScoresSnapshot,
  );
  const value = useMemo<SessionValue>(() => {
    const playerName = user?.name ?? GUEST_NAME;
    return {
      user,
      playerName,
      localScores,
      saveScore: (id, score) => {
        const entry: ScoreEntry = {
          name: playerName,
          score,
          date: new Date().toISOString(),
          ...(user ? { userId: user.id } : {}),
        };
        addLocalScore(id, entry);
        return entry;
      },
    };
  }, [user, localScores]);
  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}
export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value)
    throw new Error("useSession debe usarse dentro de <SessionProvider>.");
  return value;
}
