import { NextResponse, type NextRequest } from "next/server";
import { isGameMissing } from "@/lib/supabase/games";
import { refreshSupabaseSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const match = /^\/juegos\/([^/]+)(?:\/jugar)?\/?$/.exec(request.nextUrl.pathname);
  if (match && (request.method === "GET" || request.method === "HEAD")) {
    let id: string;
    try {
      id = decodeURIComponent(match[1]);
    } catch {
      return new NextResponse("Juego no encontrado.", { status: 404 });
    }
    // La comprobación previa al streaming conserva el estado HTTP 404.
    if (await isGameMissing(id)) {
      return new NextResponse("Juego no encontrado.", { status: 404 });
    }
  }

  return refreshSupabaseSession(request);
}
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
