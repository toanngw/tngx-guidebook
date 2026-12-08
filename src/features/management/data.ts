import "server-only";
import { notFound, redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { isPreviewEnabled } from "@/features/preview/mode";
import { idSchema } from "./schema";
import { privateImageUrl } from "@/lib/supabase/image-path";

export async function handbookSession(write = false) {
  if (isPreviewEnabled()) notFound();
  const db = await createServerSupabase(write);
  if (!db) redirect("/login");
  const { data, error } = await db.auth.getClaims();
  const owner = idSchema.safeParse(data?.claims.sub);
  if (error || !owner.success) redirect("/login");
  return { db, owner: owner.data };
}

export type HandbookSession = Awaited<ReturnType<typeof handbookSession>>;
export const images = "handbook-images";

export function coverUrl({ owner }: HandbookSession, path: string | null) {
  return privateImageUrl(owner, path);
}

export async function tourRecord({ db, owner }: HandbookSession, id: string) {
  if (!idSchema.safeParse(id).success) notFound();
  const { data, error } = await db
    .from("tours")
    .select("*")
    .eq("owner_id", owner)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Could not load this tour.");
  if (!data) notFound();
  return data;
}

export async function stopRecord({ db, owner }: HandbookSession, id: string) {
  if (!idSchema.safeParse(id).success) notFound();
  const { data, error } = await db
    .from("stops")
    .select("*")
    .eq("owner_id", owner)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Could not load this stop.");
  if (!data) notFound();
  return data;
}
