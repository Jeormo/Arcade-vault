import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
export async function refreshSupabaseSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return response;
  const supabase = createServerClient(url, key, {
    cookieOptions: { httpOnly: true },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet)
          request.cookies.set(name, value);
        const nextResponse = NextResponse.next({ request });
        for (const cookie of response.cookies.getAll())
          nextResponse.cookies.set(cookie);
        for (const { name, value, options } of cookiesToSet) {
          nextResponse.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(headers))
          nextResponse.headers.set(name, value);
        response = nextResponse;
      },
    },
  });
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) response.headers.set("Cache-Control", "private, no-store");
  return response;
}
