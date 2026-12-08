import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isPreviewEnabled } from "@/features/preview/mode";
import { getSupabaseConfig } from "@/lib/supabase/env";
import type { Database } from "@/types/database";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const config = getSupabaseConfig();
  if (config && !isPreviewEnabled()) {
    const supabase = createServerClient<Database>(config.url, config.key, {
      cookieOptions: {
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
      },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(values, headers) {
          for (const { name, value } of values)
            request.cookies.set(name, value);
          const refreshed = NextResponse.next({ request });
          for (const cookie of response.cookies.getAll()) {
            refreshed.cookies.set(cookie);
          }
          for (const { name, value, options } of values) {
            refreshed.cookies.set(name, value, options);
          }
          Object.entries(headers ?? {}).forEach(([name, value]) =>
            refreshed.headers.set(name, value),
          );
          response = refreshed;
        },
      },
    });
    await supabase.auth.getClaims();
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/account",
    "/tours/:path*",
    "/stops/:path*",
    "/notes/:path*",
  ],
};
