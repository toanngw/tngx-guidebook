import "server-only";
import type { Json } from "@/types/database";
import { images, type HandbookSession } from "@/features/management/data";
import { imagePath } from "./content";

export const isSavedImage = (owner: string, path: string) =>
  path.startsWith(`${owner}/note-images/`) && imagePath.safeParse(path).success;
export const isStagedImage = (owner: string, path: string) =>
  path.startsWith(`${owner}/note-staging/`) &&
  imagePath.safeParse(path).success;

export async function signedNoteImages(
  session: HandbookSession,
  paths: string[],
) {
  const permitted = paths.filter((path) => isSavedImage(session.owner, path));
  if (!permitted.length) return {};
  const { data } = await session.db.storage
    .from(images)
    .createSignedUrls(permitted, 600);
  return Object.fromEntries(
    (data ?? []).flatMap((item) =>
      item.path && item.signedUrl ? [[item.path, item.signedUrl]] : [],
    ),
  );
}

export async function removeStaged(session: HandbookSession, paths: string[]) {
  const permitted = [
    ...new Set(paths.filter((path) => isStagedImage(session.owner, path))),
  ];
  if (!permitted.length) return true;
  return !(await session.db.storage.from(images).remove(permitted)).error;
}

export function savedDocumentImages(value: Json) {
  // Scan raw JSON so cleanup also respects references in legacy or malformed
  // documents that the application refuses to render.
  const paths = new Set<string>();
  const pending: Json[] = [value];
  while (pending.length) {
    const current = pending.pop();
    if (typeof current === "string" && imagePath.safeParse(current).success)
      paths.add(current);
    else if (Array.isArray(current)) {
      for (const next of current) pending.push(next);
    } else if (current && typeof current === "object") {
      for (const next of Object.values(current))
        if (next !== undefined) pending.push(next);
    }
  }
  return [...paths];
}

export async function removeUnreferencedImages(
  session: HandbookSession,
  paths: string[],
) {
  const { db, owner } = session;
  const candidates = new Set(paths.filter((path) => isSavedImage(owner, path)));
  if (!candidates.size) return true;
  const pageSize = 100;
  for (let offset = 0; candidates.size; offset += pageSize) {
    const { data, error } = await db
      .from("notes")
      .select("content")
      .eq("owner_id", owner)
      .order("id")
      .range(offset, offset + pageSize - 1);
    if (error) return false;
    for (const row of data) {
      for (const path of savedDocumentImages(row.content))
        candidates.delete(path);
    }
    if (data.length < pageSize) break;
  }
  if (!candidates.size) return true;
  const covers = await db
    .from("tours")
    .select("cover_path")
    .eq("owner_id", owner)
    .in("cover_path", [...candidates]);
  if (covers.error) return false;
  for (const row of covers.data)
    if (row.cover_path) candidates.delete(row.cover_path);
  return (
    !candidates.size ||
    !(await db.storage.from(images).remove([...candidates])).error
  );
}

export async function stopImages(session: HandbookSession, stop: string) {
  const { db, owner } = session;
  const images = new Set<string>();
  const pageSize = 100;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await db
      .from("notes")
      .select("content")
      .eq("owner_id", owner)
      .eq("stop_id", stop)
      .order("id")
      .range(offset, offset + pageSize - 1);
    if (error) return null;
    for (const row of data) {
      for (const path of savedDocumentImages(row.content)) images.add(path);
    }
    if (data.length < pageSize) return [...images];
  }
}
