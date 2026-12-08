"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { handbookSession, images, type HandbookSession } from "./data";
import { detailsSchema, idSchema, revisionSchema, tourSchema } from "./schema";
import { removeUnreferencedImages, stopImages } from "@/features/notes/media";
import { storageWriteUncertain } from "@/lib/supabase/storage-fetch";
import { inspectCover } from "./upload";

export type Feedback = { error?: string; success?: string };
const invalid = { error: "Check the highlighted requirements and try again." };
const stale = {
  error: "This item changed or is unavailable. Reload the page and try again.",
};
const optionalId = z.union([idSchema, z.literal("")]);
const versionSchema = z.object({
  id: optionalId,
  revision: z.union([revisionSchema, z.literal("")]),
});

function refreshTours(id: string) {
  revalidatePath("/");
  revalidatePath(`/tours/${id}`);
  revalidatePath(`/tours/${id}/edit`);
}

async function clearCover({ db, owner }: HandbookSession, path: string | null) {
  // Only manage objects created by the tour cover workflow.
  if (!path?.startsWith(`${owner}/tour-covers/`)) return true;
  const { count, error } = await db
    .from("tours")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", owner)
    .eq("cover_path", path);
  if (error || count === null) return false;
  if (count > 0) return true;
  return !(await db.storage.from(images).remove([path])).error;
}

export async function saveTour(
  _state: Feedback,
  form: FormData,
): Promise<Feedback> {
  const session = await handbookSession(true);
  const { db, owner } = session;
  const version = versionSchema.safeParse(Object.fromEntries(form));
  const fields = tourSchema.safeParse(Object.fromEntries(form));
  if (!version.success || !fields.success)
    return {
      error:
        "Enter a title (up to 200 characters), a description up to 4,000 characters, and a duration up to 80 characters.",
    };
  const { id, revision } = version.data;
  let oldPath: string | null = null;
  if (id) {
    const current = await db
      .from("tours")
      .select("cover_path")
      .eq("id", id)
      .eq("owner_id", owner)
      .eq("updated_at", revision)
      .maybeSingle();
    if (current.error || !current.data) return stale;
    oldPath = current.data.cover_path;
  }

  const candidate = form.get("cover");
  // A multipart form can send an empty File for an unselected optional input.
  const file =
    candidate instanceof File && candidate.size > 0 ? candidate : null;
  const remove = form.get("removeCover") === "yes";
  let newPath: string | null = null;
  if (file) {
    if (remove)
      return { error: "Choose a replacement or remove the current cover." };
    const image = await inspectCover(file);
    if (!image)
      return { error: "Choose a valid JPEG, PNG or WebP image up to 3 MiB." };
    newPath = `${owner}/tour-covers/${randomUUID()}.${image.extension}`;
    const uploaded = await db.storage
      .from(images)
      .upload(newPath, file.slice(0, file.size, image.contentType), {
        cacheControl: "0",
        upsert: false,
      });
    if (uploaded.error) {
      const cleaned = await clearCover(session, newPath);
      if (storageWriteUncertain(uploaded.error)) {
        return {
          error:
            "The cover upload couldn’t be confirmed. Your previous cover is unchanged. Choose the file again to retry. An abandoned upload may need cleanup.",
        };
      }
      return {
        error: cleaned
          ? "The cover couldn’t upload. Try again."
          : "The cover couldn’t upload and cleanup couldn’t be confirmed.",
      };
    }
  }
  const payload = {
    ...fields.data,
    cover_path: newPath ?? (remove ? null : oldPath),
  };
  const saved = id
    ? await db
        .from("tours")
        .update(payload)
        .eq("id", id)
        .eq("owner_id", owner)
        .eq("updated_at", revision)
        .select("id")
        .maybeSingle()
    : await db.from("tours").insert(payload).select("id").single();
  if (saved.error || !saved.data) {
    // An ambiguous response can arrive after a commit. Preserve the uploaded object in that case.
    const definite =
      !saved.error ||
      (/^[0-9A-Z]{5}$/.test(saved.error.code) && saved.status < 500);
    if (!definite && !newPath) {
      return {
        error:
          "The save couldn’t be confirmed. Check your tours before retrying.",
      };
    }
    const cleaned =
      !newPath || (definite && (await clearCover(session, newPath)));
    if (!cleaned)
      return {
        error:
          "The save couldn’t be confirmed. Check your tours before retrying. Cover cleanup couldn’t be confirmed.",
      };
    return saved.error
      ? { error: "The tour couldn’t be saved. Try again." }
      : stale;
  }
  const cleaned =
    oldPath === payload.cover_path || (await clearCover(session, oldPath));
  refreshTours(saved.data.id);
  redirect(
    `/tours/${saved.data.id}?notice=${cleaned ? (id ? "saved" : "created") : "cover-cleanup"}`,
  );
}

export async function deleteTour(
  id: string,
  revision: string,
): Promise<Feedback> {
  const session = await handbookSession(true);
  if (
    !idSchema.safeParse(id).success ||
    !revisionSchema.safeParse(revision).success
  )
    return invalid;
  const { db, owner } = session;
  const result = await db
    .from("tours")
    .delete()
    .eq("id", id)
    .eq("owner_id", owner)
    .eq("updated_at", revision)
    .select("cover_path")
    .maybeSingle();
  if (result.error) return { error: "The tour couldn’t be deleted." };
  if (!result.data) return stale;
  const cleaned = await clearCover(session, result.data.cover_path);
  refreshTours(id);
  revalidatePath("/stops");
  revalidatePath("/stops/[stopId]", "page");
  redirect(`/?notice=${cleaned ? "deleted" : "delete-cleanup"}`);
}

async function appendStop(
  { db, owner }: HandbookSession,
  tour: string,
  stop: string,
): Promise<Feedback> {
  const [tourResult, stopResult] = await Promise.all([
    db
      .from("tours")
      .select("id")
      .eq("owner_id", owner)
      .eq("id", tour)
      .maybeSingle(),
    db
      .from("stops")
      .select("id")
      .eq("owner_id", owner)
      .eq("id", stop)
      .maybeSingle(),
  ]);
  if (!tourResult.data || !stopResult.data)
    return { error: "This tour or stop is unavailable." };
  for (let attempt = 0; attempt < 3; attempt++) {
    const last = await db
      .from("tour_stops")
      .select("sort_order")
      .eq("owner_id", owner)
      .eq("tour_id", tour)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (last.error) break;
    const tail = last.data?.sort_order ?? -1;
    if (tail === 2_147_483_647) break;
    const added = await db
      .from("tour_stops")
      .insert({ tour_id: tour, stop_id: stop, sort_order: tail + 1 });
    if (!added.error) return { success: "Stop added to itinerary." };
    if (added.error.code !== "23505") break;
    const exists = await db
      .from("tour_stops")
      .select("stop_id")
      .eq("owner_id", owner)
      .eq("tour_id", tour)
      .eq("stop_id", stop)
      .maybeSingle();
    if (exists.data) return { error: "This stop is already on the itinerary." };
  }
  return {
    error: "The stop couldn’t be added. Reload the itinerary and try again.",
  };
}

export async function saveStop(
  _state: Feedback,
  form: FormData,
): Promise<Feedback> {
  const session = await handbookSession(true);
  const { db, owner } = session;
  const version = versionSchema.safeParse(Object.fromEntries(form));
  const parsedTour = optionalId.safeParse(form.get("tourId"));
  const fields = detailsSchema.safeParse(Object.fromEntries(form));
  if (!version.success || !parsedTour.success || !fields.success)
    return {
      error:
        "Enter a title (up to 200 characters) and a description up to 4,000 characters.",
    };
  const { id, revision } = version.data;
  const tour = parsedTour.data;
  if (tour) {
    const context = await db
      .from("tours")
      .select("id")
      .eq("owner_id", owner)
      .eq("id", tour)
      .maybeSingle();
    if (context.error || !context.data)
      return { error: "This tour is unavailable." };
  }
  const saved = id
    ? await db
        .from("stops")
        .update(fields.data)
        .eq("owner_id", owner)
        .eq("id", id)
        .eq("updated_at", revision)
        .select("id")
        .maybeSingle()
    : await db.from("stops").insert(fields.data).select("id").single();
  if (saved.error) return { error: "The stop couldn’t be saved. Try again." };
  if (!saved.data) return stale;
  revalidatePath("/stops");
  revalidatePath(`/stops/${saved.data.id}`);
  if (!id && tour) {
    const attached = await appendStop(session, tour, saved.data.id);
    refreshTours(tour);
    if (!attached.error) redirect(`/tours/${tour}?notice=stop-added`);
    redirect(`/stops/${saved.data.id}?notice=attach-failed`);
  }
  revalidatePath("/tours/[tourId]", "page");
  redirect(`/stops/${saved.data.id}?notice=${id ? "saved" : "created"}`);
}

export async function deleteStop(
  id: string,
  revision: string,
): Promise<Feedback> {
  const session = await handbookSession(true);
  const { db, owner } = session;
  if (
    !idSchema.safeParse(id).success ||
    !revisionSchema.safeParse(revision).success
  )
    return invalid;
  const paths = await stopImages(session, id);
  if (!paths)
    return { error: "Couldn’t check the stop’s note images. Try again." };
  const result = await db
    .from("stops")
    .delete()
    .eq("id", id)
    .eq("owner_id", owner)
    .eq("updated_at", revision)
    .select("id")
    .maybeSingle();
  if (result.error?.code === "23503")
    return {
      error:
        "This stop is still on an itinerary. Remove it from every tour before deleting it.",
    };
  if (result.error) return { error: "The stop couldn’t be deleted." };
  if (!result.data) return stale;
  const cleaned = await removeUnreferencedImages(session, paths);
  revalidatePath("/stops");
  redirect(cleaned ? "/stops?notice=deleted" : "/stops?notice=stop-cleanup");
}

const linkSchema = z.object({ tour: idSchema, stop: idSchema });
export async function attachStop(
  _state: Feedback,
  form: FormData,
): Promise<Feedback> {
  const session = await handbookSession(true);
  const fields = linkSchema.safeParse(Object.fromEntries(form));
  if (!fields.success) return { error: "Select a stop to add." };
  const result = await appendStop(session, fields.data.tour, fields.data.stop);
  if (result.success) {
    refreshTours(fields.data.tour);
    revalidatePath("/stops");
    revalidatePath(`/stops/${fields.data.stop}`);
  }
  return result;
}

export async function detachStop(
  tour: string,
  stop: string,
  linkedAt: string,
): Promise<Feedback> {
  const { db, owner } = await handbookSession(true);
  if (
    !linkSchema.safeParse({ tour, stop }).success ||
    !revisionSchema.safeParse(linkedAt).success
  )
    return invalid;
  const removed = await db
    .from("tour_stops")
    .delete()
    .eq("owner_id", owner)
    .eq("tour_id", tour)
    .eq("stop_id", stop)
    .eq("created_at", linkedAt)
    .select("stop_id")
    .maybeSingle();
  if (removed.error) return { error: "The stop couldn’t be removed." };
  if (!removed.data) return stale;
  refreshTours(tour);
  revalidatePath("/stops");
  revalidatePath(`/stops/${stop}`);
  return { success: "Stop removed from this itinerary." };
}

const moveSchema = z.object({
  tour: idSchema,
  left: idSchema,
  right: idSchema,
  leftPosition: z.number().int().nonnegative(),
  rightPosition: z.number().int().nonnegative(),
});

export async function moveStop(
  input: z.input<typeof moveSchema>,
): Promise<Feedback> {
  const { db } = await handbookSession(true);
  const move = moveSchema.safeParse(input);
  if (!move.success) return invalid;
  const { tour, left, right, leftPosition, rightPosition } = move.data;
  const moved = await db.rpc("swap_itinerary_stops", {
    p_tour_id: tour,
    p_left_stop_id: left,
    p_right_stop_id: right,
    p_left_position: leftPosition,
    p_right_position: rightPosition,
  });
  refreshTours(tour);
  if (moved.error?.code === "PGRST202")
    return {
      error:
        "Reordering is unavailable until the itinerary database update is installed.",
    };
  if (moved.error)
    return {
      error: "The stop couldn’t be moved. Reload the itinerary and try again.",
    };
  return moved.data ? { success: "Itinerary order saved." } : stale;
}
