import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isPreviewEnabled } from "@/features/preview/mode";
import { serverCookieOptions } from "@/lib/supabase/cookies";
import { getSupabaseConfig } from "@/lib/supabase/env";
import type { Database } from "@/types/database";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const config = getSupabaseConfig();
  if (config && !isPreviewEnabled()) {
    const supabase = createServerClient<Database>(config.url, config.key, {
      cookieOptions: serverCookieOptions,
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
  response.headers.set("CDN-Cache-Control", "no-store");
  response.headers.set("Vercel-CDN-Cache-Control", "no-store");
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
    "/media/:path*",
  ],
};
