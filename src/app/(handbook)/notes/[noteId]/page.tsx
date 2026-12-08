import { PageContainer } from "@/components/handbook/layout";
import { ConfirmAction } from "@/features/management/controls";
import { handbookSession, stopRecord } from "@/features/management/data";
import { isPreviewEnabled } from "@/features/preview/mode";
import { deleteGuideNote } from "@/features/notes/actions";
import { noteHref, noteTour, readNote } from "@/features/notes/data";
import { NoteContent } from "@/features/notes/reader";
import { signedNoteImages } from "@/features/notes/media";
import { noteImagePaths } from "@/features/notes/content";
import { parseNote } from "@/features/notes/validation";
import { Pencil } from "lucide-react";
import { RouteLink } from "@/components/handbook/route-link";
import { Breadcrumb, PageHeader } from "@/components/handbook/page";
import { ReadingLayout } from "@/components/handbook/reading";
import { buttonClass } from "@/components/ui/button";
import {
  getPreviewData,
  notePath,
  stopPath,
  updatedLabel,
} from "@/features/preview/data";
import { isNoteType, noteTypes } from "@/features/preview/note-types";

export default async function NoteDetail({
  params,
  searchParams,
}: PageProps<"/notes/[noteId]">) {
  if (!isPreviewEnabled()) {
    const { tourId, notice } = await searchParams;
    return (
      <LiveNote id={(await params).noteId} tourId={tourId} notice={notice} />
    );
  }
  const data = await getPreviewData();
  const note = data.note((await params).noteId);
  const stop = data.stop(note.stopId);
  const tour = data.tourContext((await searchParams).tourId, stop.id);

  return (
    <ReadingLayout
      note={note}
      header={
        <>
          <Breadcrumb href={stopPath(stop.id, tour)} label={stop.title} />
          <PageHeader title={note.title} eyebrow={noteTypes[note.type]}>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Updated{" "}
                <time dateTime={note.updated}>
                  {updatedLabel(note.updated)}
                </time>
              </p>
              <RouteLink
                href={notePath(note.id, tour, true)}
                className={buttonClass("outline")}
              >
                <Pencil aria-hidden="true" className="size-4" /> Edit note
              </RouteLink>
            </div>
          </PageHeader>
        </>
      }
    />
  );
}

async function LiveNote({
  id,
  tourId,
  notice,
}: {
  id: string;
  tourId: unknown;
  notice: unknown;
}) {
  const session = await handbookSession();
  const note = await readNote(session, id);
  const [stop, tour] = await Promise.all([
    stopRecord(session, note.stop_id),
    noteTour(session, note.stop_id, tourId),
  ]);
  const parsed = parseNote(note.content);
  const images = parsed
    ? await signedNoteImages(session, noteImagePaths(parsed.doc))
    : {};
  return (
    <PageContainer width="reading" className="pt-5 sm:pt-8">
      <article>
        <Breadcrumb href={stopPath(stop.id, tour)} label={stop.title} />
        <PageHeader
          title={note.title}
          eyebrow={noteTypes[isNoteType(note.type) ? note.type : "general"]}
          actions={
            parsed ? (
              <RouteLink
                href={noteHref(note.id, tour, true)}
                className={buttonClass("outline")}
              >
                <Pencil aria-hidden="true" className="size-4" />
                Edit note
              </RouteLink>
            ) : undefined
          }
        >
          <p className="mt-3 text-sm text-muted-foreground">
            Updated{" "}
            <time dateTime={note.updated_at}>
              {updatedLabel(note.updated_at)}
            </time>
            {tour && (
              <>
                {" "}
                ·{" "}
                <RouteLink
                  className="underline decoration-border underline-offset-4"
                  href={`/tours/${tour.id}`}
                >
                  {tour.title}
                </RouteLink>
              </>
            )}
          </p>
        </PageHeader>
        {(notice === "saved" || notice === "note-cleanup") && (
          <p role="status" className="mt-4 text-sm text-accent-foreground">
            {notice === "saved"
              ? "Note saved."
              : "Note saved. Some image cleanup couldn’t be confirmed."}
          </p>
        )}
        <div className="mt-6 border-t border-border pt-6 sm:mt-8 sm:pt-8">
          {parsed ? (
            <NoteContent doc={parsed.doc} images={images} />
          ) : (
            <p role="alert" className="text-sm text-destructive">
              This note contains formatting that can’t be displayed safely.
            </p>
          )}
        </div>
      </article>
      <section
        aria-label="Note management"
        className="mt-10 border-t border-border pt-5"
      >
        <ConfirmAction
          label="Delete note"
          action={deleteGuideNote.bind(
            null,
            note.id,
            note.updated_at,
            tour?.id,
          )}
        >
          This permanently removes the note everywhere this stop is used.
        </ConfirmAction>
      </section>
    </PageContainer>
  );
}
