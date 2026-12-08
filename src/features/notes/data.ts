import "server-only";
import { notFound } from "next/navigation";
import type { HandbookSession } from "@/features/management/data";
import { idSchema } from "@/features/management/schema";
import { withTour } from "@/features/preview/data";

export const noteHref = (id: string, tour?: { id: string }, edit = false) =>
  withTour(`/notes/${id}${edit ? "/edit" : ""}`, tour);

export async function readNote({ db, owner }: HandbookSession, id: string) {
  if (!idSchema.safeParse(id).success) notFound();
  const { data, error } = await db
    .from("notes")
    .select("*")
    .eq("id", id)
    .eq("owner_id", owner)
    .maybeSingle();
  if (error) throw Error("Could not load this note.");
  if (!data) notFound();
  return data;
}

export async function noteTour(
  { db, owner }: HandbookSession,
  stop: string,
  raw: unknown,
) {
  if (!idSchema.safeParse(raw).success || typeof raw !== "string")
    return undefined;
  const { data } = await db
    .from("tour_stops")
    .select("tours!tour_stops_tour_id_owner_id_fkey(id,title)")
    .eq("owner_id", owner)
    .eq("stop_id", stop)
    .eq("tour_id", raw)
    .maybeSingle();
  return data?.tours ?? undefined;
}

export function noteNotice(href: string, notice: string) {
  return href + (href.includes("?") ? "&" : "?") + `notice=${notice}`;
}
