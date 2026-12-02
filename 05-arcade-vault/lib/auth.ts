import { normalizeAlias } from "@/lib/auth-input";
import type { User } from "@/lib/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export async function getCurrentUser(): Promise<User | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return {
    id: data.user.id,
    name: normalizeAlias(data.user.user_metadata.display_name) || "JUGADOR",
  };
}
