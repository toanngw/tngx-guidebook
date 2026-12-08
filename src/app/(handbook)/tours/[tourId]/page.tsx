import { Cover } from "@/components/handbook/cover";
import {
  ItineraryTimeline,
  TourMetadata,
} from "@/components/handbook/collection";
import { PageContainer } from "@/components/handbook/layout";
import { Breadcrumb, EmptyState, PageHeader } from "@/components/handbook/page";
import { getPreviewData } from "@/features/preview/data";

export default async function TourDetail({
  params,
}: PageProps<"/tours/[tourId]">) {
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
