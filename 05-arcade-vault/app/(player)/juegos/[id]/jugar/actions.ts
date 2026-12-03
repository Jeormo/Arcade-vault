"use server";

import { revalidatePath } from "next/cache";
import { hasPlayableEngine } from "@/lib/games";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function publishGameScore(gameId: string, score: number) {
  if (!hasPlayableEngine(gameId) || !Number.isInteger(score) || score < 0 || score > 2_147_483_647) {
    return { status: "error", message: "La puntuación no es válida." } as const;
  }

  const failure = {
    status: "error",
    message: "No se pudo publicar la puntuación. Inténtalo de nuevo.",
  } as const;

  try {
    const client = await createSupabaseServerClient();
    if (!client) return failure;

    const { data: auth, error: authError } = await client.auth.getUser();
    if (authError && authError.name !== "AuthSessionMissingError") return failure;
    if (!auth.user) {
      return {
        status: "error",
        message: "Necesitas una sesión activa para publicar la puntuación.",
      } as const;
    }

    const { data, error } = await client.rpc("publish_game_score", {
      p_game_id: gameId,
      p_score: score,
    });
    if (error || typeof data !== "boolean") return failure;
    if (!data) return { status: "kept" } as const;

    revalidatePath("/");
    revalidatePath("/salon-de-la-fama");
    revalidatePath(`/juegos/${gameId}`);
    return { status: "published" } as const;
  } catch {
    return failure;
  }
}
