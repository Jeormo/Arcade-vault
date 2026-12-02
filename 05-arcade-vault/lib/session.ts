import type { GameId } from "./games";
import type { ScoreEntry } from "./scores";
export type User = { id: string; name: string };
export type LocalScores = Partial<Record<GameId, ScoreEntry[]>>;
export const GUEST_NAME = "INVITADO";
export const MAX_NAME_LENGTH = 14;
const SCORES_KEY = "av_scores";
const EMPTY_SCORES: LocalScores = {};
let scores: LocalScores | null = null;
const listeners = new Set<() => void>();
function readScores(): LocalScores {
  try {
    const raw = window.localStorage.getItem(SCORES_KEY);
    const value: unknown = raw === null ? null : JSON.parse(raw);
    if (value && typeof value === "object" && !Array.isArray(value))
      return value as LocalScores;
  } catch {
    // El navegador puede bloquear el almacenamiento o guardar JSON dañado.
  }
  return EMPTY_SCORES;
}
export function subscribeScores(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function getScoresSnapshot(): LocalScores {
  scores ??= readScores();
  return scores;
}
export function getServerScoresSnapshot(): LocalScores {
  return EMPTY_SCORES;
}
export function addLocalScore(id: GameId, entry: ScoreEntry): void {
  const current = getScoresSnapshot();
  scores = { ...current, [id]: [...(current[id] ?? []), entry] };
  try {
    window.localStorage.setItem(SCORES_KEY, JSON.stringify(scores));
  } catch {
    // Si no se puede guardar, la marca permanece en memoria.
  }
  listeners.forEach((listener) => listener());
}
