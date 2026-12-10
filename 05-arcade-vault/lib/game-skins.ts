export const GAME_SKINS = {
  classic: "Clásico",
  neon: "Neón",
  retro: "Retro",
} as const;

export type GameSkin = keyof typeof GAME_SKINS;
