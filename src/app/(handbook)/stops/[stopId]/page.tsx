import { Plus } from "lucide-react";
import { RouteLink } from "@/components/handbook/route-link";
import { NoteListItem } from "@/components/handbook/collection";
import { PageContainer } from "@/components/handbook/layout";
import { Breadcrumb, EmptyState, PageHeader } from "@/components/handbook/page";
import { buttonClass } from "@/components/ui/button";
import { countLabel, getPreviewData, withTour } from "@/features/preview/data";

export default async function StopDetail({
  params,
  searchParams,
}: PageProps<"/stops/[stopId]">) {
  const data = await getPreviewData();
  const stop = data.stop((await params).stopId);
  const tour = data.tourContext((await searchParams).tourId, stop.id);
  const notes = data.notesFor(stop.id);
  const tours = data.linkedTours(stop.id);

  return (
    <PageContainer width="detail" className="pt-5 sm:pt-8">
      <Breadcrumb
        href={tour ? `/tours/${tour.id}` : "/"}
        label={tour?.title ?? "Explore"}
      />
      <PageHeader title={stop.title} description={stop.description}>
        {tours.length > 1 && (
          <p className="mt-3 text-sm font-medium text-accent-foreground">
            Shared across {countLabel(tours.length, "tour")}
          </p>
        )}
      </PageHeader>
      <section
        aria-labelledby="guide-notes"
        className="mt-8 border-t border-border pt-5 sm:mt-10"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2
            id="guide-notes"
            className="text-2xl font-semibold tracking-tight"
          >
            Guide notes
          </h2>
          <RouteLink
            href={withTour(`/stops/${stop.id}/notes/new`, tour)}
            className={buttonClass("outline")}
          >
            <Plus aria-hidden="true" className="size-4" /> Draft note
          </RouteLink>
        </div>
        {notes.length ? (
          <ul>
            {notes.map((note) => (
              <NoteListItem key={note.id} note={note} tour={tour} />
            ))}
          </ul>
        ) : (
          <EmptyState title="No notes for this stop">
            Open a draft to try the note editor preview.
          </EmptyState>
        )}
      </section>
    </PageContainer>
  );
}
