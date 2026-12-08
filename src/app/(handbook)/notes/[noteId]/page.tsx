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
import { noteTypes } from "@/features/preview/note-types";

export default async function NoteDetail({
  params,
  searchParams,
}: PageProps<"/notes/[noteId]">) {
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
