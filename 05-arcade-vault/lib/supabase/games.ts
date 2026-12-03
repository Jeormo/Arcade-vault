import type { Game } from "@/lib/games";
import { createSupabasePublicClient } from "./public";

type GameRow = Omit<Game, "shadowColor" | "longDescription" | "sortOrder"> & {
  shadow_color: string;
  long_description: string;
  sort_order: number;
};

const columns =
  "id,title,category,color,shadow_color,glyph,description,long_description,controls,sort_order";

function gamesTable() {
  return createSupabasePublicClient()?.from("games");
}

function toGame({ shadow_color, long_description, sort_order, ...game }: GameRow): Game {
  return { ...game, shadowColor: shadow_color, longDescription: long_description, sortOrder: sort_order };
}

export async function listGames(): Promise<Game[] | undefined> {
  const result = await gamesTable()?.select(columns).order("sort_order").overrideTypes<GameRow[]>();
  if (result?.error || !result?.data) return undefined;
  return result.data.map(toGame);
}

/** null indica un ID inexistente. undefined indica un fallo de consulta. */
export async function findGame(id: string): Promise<Game | null | undefined> {
  const result = await gamesTable()?.select(columns).eq("id", id).maybeSingle().overrideTypes<GameRow>();
  if (!result || result.error) return undefined;
  return result.data ? toGame(result.data) : null;
}

export async function isGameMissing(id: string): Promise<boolean> {
  const result = await gamesTable()?.select("id").eq("id", id).maybeSingle();
  return result?.error === null && result.data === null;
}
