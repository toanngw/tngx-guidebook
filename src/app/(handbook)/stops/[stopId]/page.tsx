import { Plus } from "lucide-react";
import { RouteLink } from "@/components/handbook/route-link";
import { NoteListItem } from "@/components/handbook/collection";
import { PageContainer } from "@/components/handbook/layout";
import { Breadcrumb, EmptyState, PageHeader } from "@/components/handbook/page";
import { buttonClass } from "@/components/ui/button";
import { countLabel, getPreviewData, withTour } from "@/features/preview/data";

import { handbookSession, stopRecord } from "@/features/management/data";
import { isPreviewEnabled } from "@/features/preview/mode";
import { ConfirmAction } from "@/features/management/controls";
import { isNoteType } from "@/features/preview/note-types";
import { deleteStop } from "@/features/management/actions";

export default async function StopDetail({
  params,
  searchParams,
}: PageProps<"/stops/[stopId]">) {
  if (!isPreviewEnabled())
    return <LiveStop id={(await params).stopId} context={await searchParams} />;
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

async function LiveStop({
  id,
  context,
}: {
  id: string;
  context: { tourId?: string | string[]; notice?: string | string[] };
}) {
  const session = await handbookSession();
  const stop = await stopRecord(session, id);
  const [links, notes] = await Promise.all([
    session.db
      .from("tour_stops")
      .select("tours!tour_stops_tour_id_owner_id_fkey(id,title)")
      .eq("owner_id", session.owner)
      .eq("stop_id", id)
      .order("tour_id"),
    session.db
      .from("notes")
      .select("id,title,type,content_text,updated_at")
      .eq("owner_id", session.owner)
      .eq("stop_id", id)
      .order("updated_at", { ascending: false })
      .order("id"),
  ]);
  if (links.error || notes.error)
    throw new Error("Could not load this stop’s tours or notes.");
  const tours = links.data.flatMap((link) => (link.tours ? [link.tours] : []));
  const tour = tours.find((item) => item.id === context.tourId);
  return (
    <PageContainer width="detail" className="pt-5 sm:pt-8">
      <Breadcrumb
        href={tour ? `/tours/${tour.id}` : "/stops"}
        label={tour?.title ?? "Stop library"}
      />
      <PageHeader
        title={stop.title}
        description={stop.description ?? undefined}
        actions={
          <RouteLink
            href={`/stops/${id}/edit`}
            className={buttonClass("outline")}
          >
            Edit stop
          </RouteLink>
        }
      >
        <p className="mt-3 text-sm font-medium text-accent-foreground">
          {tours.length
            ? `Used on ${countLabel(tours.length, "tour")}`
            : "Unassigned stop"}
        </p>
      </PageHeader>
      {(context.notice === "saved" ||
        context.notice === "created" ||
        context.notice === "attach-failed") && (
        <p role="status" className="mt-4 text-sm text-accent-foreground">
          {context.notice === "saved"
            ? "Stop saved."
            : context.notice === "created"
              ? "Stop created."
              : "Stop saved in your library. It couldn’t be added to the itinerary. Add it from the tour when you’re ready."}
        </p>
      )}
      {tours.length > 0 && (
        <section
          aria-labelledby="used-on"
          className="mt-8 border-t border-border pt-5"
        >
          <h2 id="used-on" className="text-xl font-semibold">
            Tours using this stop
          </h2>
          <ul className="mt-2">
            {tours.map((item) => (
              <li key={item.id}>
                <RouteLink
                  href={`/tours/${item.id}`}
                  className={buttonClass(
                    "quiet",
                    "-ml-4 text-left [overflow-wrap:anywhere]",
                  )}
                >
                  {item.title}
                </RouteLink>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section
        aria-labelledby="guide-notes"
        className="mt-8 border-t border-border pt-5"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="guide-notes" className="text-xl font-semibold">
            Guide notes
          </h2>
          <RouteLink
            href={withTour(`/stops/${id}/notes/new`, tour)}
            className={buttonClass()}
          >
            <Plus aria-hidden="true" className="size-4" />
            New note
          </RouteLink>
        </div>
        {(context.notice === "note-deleted" ||
          context.notice === "note-delete-cleanup") && (
          <p role="status" className="mb-4 text-sm text-accent-foreground">
            {context.notice === "note-deleted"
              ? "Note deleted."
              : "Note deleted. Some image cleanup couldn’t be confirmed."}
          </p>
        )}
        {notes.data.length ? (
          <ul>
            {notes.data.map((note) => (
              <NoteListItem
                key={note.id}
                tour={tour}
                note={{
                  id: note.id,
                  title: note.title,
                  type: isNoteType(note.type) ? note.type : "general",
                  excerpt: note.content_text.slice(0, 280),
                  updated: note.updated_at,
                }}
              />
            ))}
          </ul>
        ) : (
          <EmptyState title="No notes for this stop">
            Create a note for the details you’ll need on tour.
          </EmptyState>
        )}
      </section>
      <section
        aria-label="Stop management"
        className="mt-9 border-t border-border pt-5"
      >
        {tours.length ? (
          <p className="text-sm text-muted-foreground">
            Remove this stop from every itinerary before deleting it.
          </p>
        ) : (
          <ConfirmAction
            label="Delete stop"
            action={deleteStop.bind(null, id, stop.updated_at)}
          >
            This permanently deletes the stop and any guide notes attached to
            it.
          </ConfirmAction>
        )}
      </section>
    </PageContainer>
  );
}
