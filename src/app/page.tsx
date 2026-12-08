import { HandbookNavigation } from "@/components/handbook/navigation";
import { TourCard } from "@/components/handbook/collection";
import { PageContainer } from "@/components/handbook/layout";
import { EmptyState, PageHeader } from "@/components/handbook/page";
import {
  coverUrl,
  handbookSession,
  type HandbookSession,
} from "@/features/management/data";
import { RouteLink } from "@/components/handbook/route-link";
import { buttonClass } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { Suspense } from "react";
import { isPreviewEnabled } from "@/features/preview/mode";
import { getPreviewData } from "@/features/preview/data";

export default async function Home({ searchParams }: PageProps<"/">) {
  if (!isPreviewEnabled()) {
    const session = await handbookSession();
    const { notice } = await searchParams;
    return (
      <HandbookNavigation>
        <PageContainer className="pt-8 sm:pt-12 lg:pt-16">
          <PageHeader
            title="Your tours"
            description="Your personal field handbook."
            actions={
              <RouteLink href="/tours/new" className={buttonClass()}>
                <Plus aria-hidden="true" className="size-4" />
                New tour
              </RouteLink>
            }
          />
          <RouteLink
            href="/stops"
            className={buttonClass("quiet", "mt-3 -ml-4")}
          >
            Stop library
          </RouteLink>
          {notice === "deleted" && (
            <p role="status" className="mt-3 text-sm text-accent-foreground">
              Tour deleted.
            </p>
          )}
          {notice === "delete-cleanup" && (
            <p role="status" className="mt-3 text-sm text-accent-foreground">
              Tour deleted. Cover cleanup couldn’t be confirmed.
            </p>
          )}
          <Suspense
            fallback={
              <div className="mt-5 border-t border-border pt-6" role="status">
                <p className="text-sm text-muted-foreground">
                  Loading your tours…
                </p>
                <div
                  aria-hidden="true"
                  className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
                >
                  {[0, 1, 2].map((card) => (
                    <div
                      key={card}
                      className="aspect-[4/3] rounded-xl bg-muted motion-safe:animate-pulse"
                    />
                  ))}
                </div>
              </div>
            }
          >
            <LiveTourCards session={session} />
          </Suspense>
        </PageContainer>
      </HandbookNavigation>
    );
  }

  const data = await getPreviewData();

  return (
    <HandbookNavigation preview>
      <PageContainer className="pt-8 sm:pt-12 lg:pt-16">
        <PageHeader
          eyebrow="Mekong Delta"
          title="Your tours"
          description="Your personal field handbook for the waterways, villages, and orchards of the Delta."
        />
        <div className="mt-8 border-t border-border pt-6 sm:mt-10 sm:pt-8">
          {data.tours.length ? (
            <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {data.tours.map((tour) => (
                <TourCard
                  key={tour.id}
                  tour={tour}
                  noteCount={data
                    .itinerary(tour)
                    .reduce((sum, item) => sum + item.count, 0)}
                />
              ))}
            </div>
          ) : (
            <EmptyState title="No tours yet">
              New tours will appear here when they’re added to your handbook.
            </EmptyState>
          )}
        </div>
      </PageContainer>
    </HandbookNavigation>
  );
}

async function LiveTourCards({ session }: { session: HandbookSession }) {
  const { data, error } = await session.db
    .from("tours")
    .select(
      "id,title,description,duration_label,cover_path,tour_stops(stop_id,stops!tour_stops_stop_id_owner_id_fkey(notes(count)))",
    )
    .eq("owner_id", session.owner)
    .order("updated_at", { ascending: false })
    .order("id");
  if (error) throw new Error("Could not load your tours.");
  const tours = await Promise.all(
    data.map(async (tour) => {
      const url = await coverUrl(session, tour.cover_path);
      return {
        id: tour.id,
        title: tour.title,
        description: tour.description ?? "",
        duration: tour.duration_label ?? "",
        stopIds: tour.tour_stops.map((link) => link.stop_id),
        cover: url ? { src: url, alt: "" } : undefined,
        noteCount: tour.tour_stops.reduce(
          (count, link) => count + (link.stops?.notes[0]?.count ?? 0),
          0,
        ),
      };
    }),
  );
  return (
    <div className="mt-5 border-t border-border pt-6">
      {tours.length ? (
        <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {tours.map((tour) => (
            <TourCard key={tour.id} tour={tour} noteCount={tour.noteCount} />
          ))}
        </div>
      ) : (
        <EmptyState title="No tours yet">
          Create your first tour to start building an itinerary.
        </EmptyState>
      )}
    </div>
  );
}
