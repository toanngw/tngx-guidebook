"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  handbookSession,
  images,
  type HandbookSession,
} from "@/features/management/data";
import { idSchema, revisionSchema } from "@/features/management/schema";
import { storageWriteUncertain } from "@/lib/supabase/storage-fetch";
import { inspectCover } from "@/features/management/upload";
import { isNoteType, type NoteType } from "@/features/preview/note-types";
import { withTour } from "@/features/preview/data";
import {
  documentLimit,
  imagePath,
  mapNoteImages,
  maxImages,
  noteImagePaths,
} from "./content";
import { noteHref, noteNotice, noteTour } from "./data";
import {
  isSavedImage,
  isStagedImage,
  removeStaged,
  removeUnreferencedImages,
  savedDocumentImages,
} from "./media";
import { parseNote } from "./validation";

const invalid = { error: "Check the note title and content, then try again." };
const stale = {
  error:
    "This note changed in another session or was deleted. Your draft is still here. Copy your changes before reloading.",
};
const noteInput = z.strictObject({
  stop: idSchema,
  existing: z
    .strictObject({ id: idSchema, revision: revisionSchema })
    .optional(),
  tour: idSchema.optional(),
  title: z.string().trim().min(1).max(200),
  type: z.custom<NoteType>(isNoteType),
  document: z.string().max(documentLimit),
});

function refreshNote(stop: string, id: string) {
  revalidatePath("/");
  revalidatePath("/stops");
  revalidatePath("/tours/[tourId]", "page");
  revalidatePath(`/stops/${stop}`);
  revalidatePath(`/notes/${id}`);
  revalidatePath(`/notes/${id}/edit`);
}

async function ownsStop({ db, owner }: HandbookSession, stop: string) {
  const { data } = await db
    .from("stops")
    .select("id")
    .eq("owner_id", owner)
    .eq("id", stop)
    .maybeSingle();
  return !!data;
}

export async function uploadNoteImage(input: string, form: FormData) {
  const session = await handbookSession(true);
  if (!idSchema.safeParse(input).success || !(await ownsStop(session, input)))
    return { error: "This stop is unavailable." };
  const file = form.get("image");
  const image = file instanceof File ? await inspectCover(file) : null;
  if (!(file instanceof File) || !image)
    return { error: "Choose a valid JPEG, PNG or WebP image up to 3 MiB." };
  const path = `${session.owner}/note-staging/${randomUUID()}.${image.extension}`;
  const result = await session.db.storage
    .from(images)
    .upload(path, file.slice(0, file.size, image.contentType), {
      cacheControl: "0",
      upsert: false,
    });
  if (result.error) {
    const clean = await removeStaged(session, [path]);
    if (storageWriteUncertain(result.error)) {
      return {
        error:
          "The image upload couldn’t be confirmed. Your draft is still here. You can retry Save. An abandoned upload may need cleanup.",
      };
    }
    return {
      error: clean
        ? "The image couldn’t upload. Your draft is still here."
        : "The image couldn’t upload, and temporary cleanup couldn’t be confirmed.",
    };
  }
  return { path };
}

export async function discardNoteUploads(input: string[]) {
  const session = await handbookSession(true);
  const paths = z.array(imagePath).max(maxImages).safeParse(input);
  return { ok: paths.success && (await removeStaged(session, paths.data)) };
}

export async function saveGuideNote(
  input: z.input<typeof noteInput>,
): Promise<{ error?: string; href?: string }> {
  const session = await handbookSession(true);
  const { db, owner } = session;
  const parsed = noteInput.safeParse(input);
  if (!parsed.success) return invalid;
  const { stop, existing, tour, title, type, document } = parsed.data;
  const stopOwned = await ownsStop(session, stop);
  if (!stopOwned) return { error: "This stop is unavailable." };
  let content: ReturnType<typeof parseNote>;
  try {
    content = parseNote(JSON.parse(document));
  } catch {
    return invalid;
  }
  if (!content)
    return {
      error:
        "Some formatting, links, or images in this note aren’t supported. Your draft is still here.",
    };

  let previous: string[] = [];
  if (existing) {
    const current = await db
      .from("notes")
      .select("content")
      .eq("owner_id", owner)
      .eq("id", existing.id)
      .eq("stop_id", stop)
      .eq("updated_at", existing.revision)
      .maybeSingle();
    if (current.error)
      return { error: "Couldn’t check for newer changes. Try again." };
    if (!current.data) return stale;
    previous = savedDocumentImages(current.data.content);
  }

  const previousPaths = new Set(previous);
  const paths = noteImagePaths(content.doc);
  if (
    paths.some(
      (path) =>
        !isStagedImage(owner, path) &&
        !(isSavedImage(owner, path) && previousPaths.has(path)),
    )
  ) {
    return { error: "One or more images are unavailable for this note." };
  }
  const stage = paths.filter((path) => isStagedImage(owner, path));
  const promoted = new Map<string, string>();
  for (const path of stage) {
    const destination = `${owner}/note-images/${randomUUID()}.${path.split(".").at(-1)}`;
    promoted.set(path, destination);
    const copied = await db.storage.from(images).copy(path, destination);
    if (copied.error) {
      const clean = await removeUnreferencedImages(session, [
        ...promoted.values(),
      ]);
      if (storageWriteUncertain(copied.error)) {
        return {
          error:
            "An image copy couldn’t be confirmed. Your draft and previously saved images are intact. An abandoned copy may need cleanup.",
        };
      }
      return {
        error: clean
          ? "An image couldn’t be saved. Your draft and previously saved images are intact."
          : "An image couldn’t be saved. Your draft is intact, but image cleanup couldn’t be confirmed.",
      };
    }
  }

  const doc = mapNoteImages(content.doc, promoted);
  const payload = { title, type, content: doc, content_text: content.text };
  const saved = existing
    ? await db
        .from("notes")
        .update(payload)
        .eq("owner_id", owner)
        .eq("id", existing.id)
        .eq("stop_id", stop)
        .eq("updated_at", existing.revision)
        .select("id")
        .maybeSingle()
    : await db
        .from("notes")
        .insert({ ...payload, stop_id: stop })
        .select("id")
        .single();
  if (saved.error || !saved.data) {
    const definite =
      !saved.error ||
      (saved.status < 500 && /^[0-9A-Z]{5}$/.test(saved.error.code));
    if (!definite)
      return {
        error:
          "The save couldn’t be confirmed. Your draft is still here. Check the saved note before trying again.",
      };
    const clean = await removeUnreferencedImages(session, [
      ...promoted.values(),
    ]);
    if (!clean)
      return {
        error:
          "The note couldn’t be saved. Your draft is intact, but image cleanup couldn’t be confirmed.",
      };
    return saved.error
      ? { error: "The note couldn’t be saved. Your draft is still here." }
      : stale;
  }
  const keep = new Set(noteImagePaths(doc));
  const [clean, staged, context] = await Promise.all([
    removeUnreferencedImages(
      session,
      previous.filter((path) => !keep.has(path)),
    ),
    removeStaged(session, stage),
    noteTour(session, stop, tour),
  ]);
  refreshNote(stop, saved.data.id);
  return {
    href: noteNotice(
      noteHref(saved.data.id, context),
      clean && staged ? "saved" : "note-cleanup",
    ),
  };
}

export async function deleteGuideNote(
  id: string,
  revision: string,
  tour?: string,
) {
  const session = await handbookSession(true);
  const { db, owner } = session;
  if (
    !idSchema.safeParse(id).success ||
    !revisionSchema.safeParse(revision).success
  )
    return invalid;
  const deleted = await db
    .from("notes")
    .delete()
    .eq("owner_id", owner)
    .eq("id", id)
    .eq("updated_at", revision)
    .select("stop_id,content")
    .maybeSingle();
  if (deleted.error) return { error: "The note couldn’t be deleted." };
  if (!deleted.data)
    return {
      error: "This note changed or is unavailable. Reload before deleting it.",
    };
  const { stop_id, content } = deleted.data;
  const [clean, context] = await Promise.all([
    removeUnreferencedImages(session, savedDocumentImages(content)),
    noteTour(session, stop_id, tour),
  ]);
  refreshNote(stop_id, id);
  redirect(
    noteNotice(
      withTour(`/stops/${stop_id}`, context),
      clean ? "note-deleted" : "note-delete-cleanup",
    ),
  );
}
