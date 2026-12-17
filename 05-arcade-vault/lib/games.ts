export type GameCategory =
  "Bloques" | "Clásico" | "Puzle" | "Laberinto" | "Disparos";
export type GameId =
  "arkanoid" | "snake" | "tetris" | "pacman" | "invaders" | "asteroids" | "cambio-de-agujas" | "frogger";
export function hasPlayableEngine(id: string): boolean {
  return id === "frogger" || id === "cambio-de-agujas" || id === "asteroids" ||
    id === "tetris" || id === "arkanoid" || id === "snake";
}
export type Game = {
  id: GameId;
  title: string;
  category: GameCategory;
  /** Acento principal (hex). */
  color: string;
  /** Acento secundario para text-shadow (hex). */
  shadowColor: string;
  glyph: string;
  /** Una frase, para la tarjeta. */
  description: string;
  longDescription: string;
  controls: string;
  sortOrder: number;
};
/** Número de cartucho con 2 dígitos según su posición en el catálogo. */
export function gameNumber(game: Game): string {
  return String(game.sortOrder).padStart(2, "0");
}
