import { PageContainer } from "@/components/handbook/layout";
import { Breadcrumb, PageHeader } from "@/components/handbook/page";
import { EditForm } from "@/features/management/controls";
import {
  coverUrl,
  handbookSession,
  tourRecord,
} from "@/features/management/data";

export default async function EditTour({
  params,
}: PageProps<"/tours/[tourId]/edit">) {
  const session = await handbookSession();
  const tour = await tourRecord(session, (await params).tourId);
  const src = await coverUrl(session, tour.cover_path);
  const href = `/tours/${tour.id}`;
  return (
    <PageContainer width="reading" className="pt-5 sm:pt-8">
      <Breadcrumb href={href} label="Tour" />
      <PageHeader title="Edit tour" />
      <EditForm kind="tour" record={tour} coverSrc={src} cancel={href} />
    </PageContainer>
  );
}
