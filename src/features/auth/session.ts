import "server-only";

import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";

export async function getVerifiedUser() {
  const supabase = await createServerSupabase();
  const result = await supabase?.auth.getClaims();
  if (result?.error || typeof result?.data?.claims.sub !== "string")
    return null;
  return result.data.claims.sub;
}

export async function requireUser() {
  const userId = await getVerifiedUser();
  if (!userId) redirect("/login");
  return userId;
}
