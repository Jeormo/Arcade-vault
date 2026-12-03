import { getCurrentUser } from "@/lib/auth";
import type { GameId } from "@/lib/games";
import { createSupabasePublicClient } from "./public";
import { createSupabaseServerClient } from "./server";

type PublicScore = {
  game_id: GameId;
  display_name: string;
  score: number;
  achieved_at: string;
};

export type RankingScore = PublicScore & { rank: number };
export type RecentScore = PublicScore & { game_title: string };

export async function listGameRanking(gameId: GameId) {
  const result = await createSupabasePublicClient()
    ?.rpc("get_game_ranking", { p_game_id: gameId })
    .limit(10)
    .overrideTypes<RankingScore[], { merge: false }>();
  return Array.isArray(result?.data) ? result.data : null;
}

export async function listRecentScores() {
  const result = await createSupabasePublicClient()
    ?.rpc("get_recent_game_scores")
    .limit(8)
    .overrideTypes<RecentScore[], { merge: false }>();
  return Array.isArray(result?.data) ? result.data : null;
}

export async function readPersonalScore(gameId: GameId) {
  const user = await getCurrentUser();
  if (!user) return { signedIn: false, score: null, failed: false };

  const client = await createSupabaseServerClient();
  const result = await client
    ?.rpc("get_my_game_score", { p_game_id: gameId })
    .maybeSingle()
    .overrideTypes<RankingScore, { merge: false }>();
  return { signedIn: true, score: result?.data ?? null, failed: !result || !!result.error };
}
