import { Cover } from "@/components/handbook/cover";
import {
  ItineraryTimeline,
  TourMetadata,
} from "@/components/handbook/collection";
import { PageContainer } from "@/components/handbook/layout";
import { Breadcrumb, EmptyState, PageHeader } from "@/components/handbook/page";
import { getPreviewData } from "@/features/preview/data";

import {
  handbookSession,
  coverUrl,
  tourRecord,
} from "@/features/management/data";
import { isPreviewEnabled } from "@/features/preview/mode";
import {
  AddExistingStop,
  ConfirmAction,
  MoveActions,
} from "@/features/management/controls";
import {
  deleteTour,
  detachStop,
  moveStop,
} from "@/features/management/actions";
import { RouteLink } from "@/components/handbook/route-link";
import { buttonClass } from "@/components/ui/button";

export default async function TourDetail({
  params,
  searchParams,
}: PageProps<"/tours/[tourId]">) {
  if (!isPreviewEnabled())
    return (
      <LiveTour
        id={(await params).tourId}
        notice={(await searchParams).notice}
      />
    );
  const data = await getPreviewData();
  const tour = data.tour((await params).tourId);
  const itinerary = data.itinerary(tour);

  return (
    <PageContainer width="detail" className="pt-5 sm:pt-8">
      <Breadcrumb href="/" label="Explore" />
      <PageHeader title={tour.title} description={tour.description}>
        <TourMetadata tour={tour} />
      </PageHeader>
      <div className="mt-6">
        <Cover cover={tour.cover} panoramic eager />
      </div>
      <section aria-labelledby="itinerary" className="mt-8">
        <h2 id="itinerary" className="text-2xl font-semibold tracking-tight">
          Itinerary
        </h2>
        {itinerary.length ? (
          <ItineraryTimeline itinerary={itinerary} tour={tour} />
        ) : (
          <div className="mt-4">
            <EmptyState title="No stops on this itinerary">
              Stops will appear here in the order they’re visited.
            </EmptyState>
          </div>
        )}
      </section>
    </PageContainer>
  );
}

async function LiveTour({
  id,
  notice,
}: {
  id: string;
  notice: string | string[] | undefined;
}) {
  const session = await handbookSession();
  const record = await tourRecord(session, id);
  const [linked, library, src] = await Promise.all([
    session.db
      .from("tour_stops")
      .select(
        "stop_id,sort_order,created_at,stops!tour_stops_stop_id_owner_id_fkey(id,title,description,notes(count))",
      )
      .eq("owner_id", session.owner)
      .eq("tour_id", id)
      .order("sort_order")
      .order("stop_id"),
    session.db
      .from("stops")
      .select("id,title")
      .eq("owner_id", session.owner)
      .order("title")
      .order("id"),
    coverUrl(session, record.cover_path),
  ]);
  if (linked.error || library.error)
    throw new Error("Could not load the itinerary.");
  const tour = {
    id,
    title: record.title,
    description: record.description ?? "",
    duration: record.duration_label ?? "",
    stopIds: linked.data.map((item) => item.stop_id),
  };
  const itinerary = linked.data.map((item) => {
    const stop = item.stops;
    if (!stop) throw new Error("Could not load an itinerary stop.");
    return {
      stop: {
        id: stop.id,
        title: stop.title,
        description: stop.description ?? "",
      },
      count: stop.notes[0]?.count ?? 0,
    };
  });
  const pairs = linked.data;
  function swap(first: number) {
    const left = pairs[first];
    const right = pairs[first + 1];
    if (!left || !right) return undefined;
    return moveStop.bind(null, {
      tour: id,
      left: left.stop_id,
      right: right.stop_id,
      leftPosition: left.sort_order,
      rightPosition: right.sort_order,
    });
  }
  const available = library.data.filter(
    (stop) => !tour.stopIds.includes(stop.id),
  );
  return (
    <PageContainer width="detail" className="pt-5 sm:pt-8">
      <Breadcrumb href="/" label="Explore" />
      <PageHeader
        title={tour.title}
        description={tour.description}
        actions={
          <RouteLink
            href={`/tours/${id}/edit`}
            className={buttonClass("outline")}
          >
            Edit tour
          </RouteLink>
        }
      >
        <TourMetadata
          tour={tour}
          noteCount={itinerary.reduce((total, item) => total + item.count, 0)}
        />
      </PageHeader>
      {notice === "saved" ||
      notice === "created" ||
      notice === "stop-added" ||
      notice === "cover-cleanup" ? (
        <p role="status" className="mt-4 text-sm text-accent-foreground">
          {notice === "saved"
            ? "Tour saved."
            : notice === "created"
              ? "Tour created."
              : notice === "stop-added"
                ? "Stop created and added to the itinerary."
                : "Tour saved. Previous cover cleanup couldn’t be confirmed."}
        </p>
      ) : null}
      {record.cover_path && (
        <div className="mt-6">
          <Cover cover={src ? { src, alt: "" } : undefined} panoramic eager />
        </div>
      )}
      <section aria-labelledby="itinerary" className="mt-9">
        <h2 id="itinerary" className="text-2xl font-semibold tracking-tight">
          Itinerary
        </h2>
        {itinerary.length ? (
          <ItineraryTimeline
            itinerary={itinerary}
            tour={tour}
            controls={(stop, index) => (
              <div className="flex flex-wrap items-start gap-2 px-2 pb-3 sm:px-3">
                <MoveActions
                  title={stop.title}
                  up={swap(index - 1)}
                  down={swap(index)}
                />
                <ConfirmAction
                  label="Remove stop"
                  action={detachStop.bind(
                    null,
                    id,
                    stop.id,
                    pairs[index].created_at,
                  )}
                >
                  Remove {stop.title} from this itinerary? The stop and its
                  notes will stay in your library.
                </ConfirmAction>
              </div>
            )}
          />
        ) : (
          <div className="mt-4">
            <EmptyState title="No stops yet">
              Add a stop from your library or create one for this tour.
            </EmptyState>
          </div>
        )}
      </section>
      <section
        aria-labelledby="add-stop"
        className="mt-8 space-y-4 border-t border-border pt-5"
      >
        <h2 id="add-stop" className="text-xl font-semibold tracking-tight">
          Add a stop
        </h2>
        <AddExistingStop tour={id} stops={available} />
        <RouteLink
          href={`/stops/new?tourId=${id}`}
          className={buttonClass("outline")}
        >
          Create a new stop
        </RouteLink>
      </section>
      <section
        aria-label="Tour management"
        className="mt-10 border-t border-border pt-5"
      >
        <ConfirmAction
          label="Delete tour"
          action={deleteTour.bind(null, id, record.updated_at)}
        >
          This deletes the tour and its itinerary. Reusable stops and their
          notes will stay in your library.
        </ConfirmAction>
      </section>
    </PageContainer>
  );
}
