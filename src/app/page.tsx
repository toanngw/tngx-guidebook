import { HandbookNavigation } from "@/components/handbook/navigation";
import { TourCard } from "@/components/handbook/collection";
import { Brand, PageContainer } from "@/components/handbook/layout";
import { EmptyState, PageHeader } from "@/components/handbook/page";
import { getPreviewData } from "@/features/preview/data";

export default async function Home() {
  if (process.env.NODE_ENV !== "development") {
    return (
      <main>
        <PageContainer width="reading" className="py-16">
          <Brand />
          <p className="mt-3 text-muted-foreground">
            Your personal field handbook.
          </p>
        </PageContainer>
      </main>
    );
  }

  const data = await getPreviewData();

  return (
    <HandbookNavigation>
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
