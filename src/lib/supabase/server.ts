import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";
import { getSupabaseConfig } from "./env";

export async function createServerSupabase(writeCookies = false) {
  const config = getSupabaseConfig();
  if (!config) return null;
  const store = await cookies();

  return createServerClient<Database>(config.url, config.key, {
    cookieOptions: {
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    },
    cookies: {
      getAll: () => store.getAll(),
      setAll(values) {
        // Server Components are read-only. Proxy persists their refreshed sessions.
        if (writeCookies) {
          for (const { name, value, options } of values) {
            store.set(name, value, options);
          }
        }
      },
    },
  });
}
