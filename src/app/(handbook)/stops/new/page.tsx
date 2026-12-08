import { notFound } from "next/navigation";
import { PageContainer } from "@/components/handbook/layout";
import { Breadcrumb, PageHeader } from "@/components/handbook/page";
import { EditForm } from "@/features/management/controls";
import { handbookSession, tourRecord } from "@/features/management/data";

export default async function NewStop({
  searchParams,
}: PageProps<"/stops/new">) {
  const session = await handbookSession();
  const { tourId } = await searchParams;
  if (Array.isArray(tourId)) notFound();
  const tour = tourId ? await tourRecord(session, tourId) : undefined;
  const href = tour ? `/tours/${tour.id}` : "/stops";
  return (
    <PageContainer width="reading" className="pt-5 sm:pt-8">
      <Breadcrumb href={href} label={tour?.title ?? "Stop library"} />
      <PageHeader
        title="New stop"
        description={
          tour
            ? "Add this stop to your library and this tour’s itinerary."
            : undefined
        }
      />
      <EditForm kind="stop" cancel={href} tourId={tour?.id} />
    </PageContainer>
  );
}
