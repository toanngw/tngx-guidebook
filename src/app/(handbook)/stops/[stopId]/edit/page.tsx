import { PageContainer } from "@/components/handbook/layout";
import { Breadcrumb, PageHeader } from "@/components/handbook/page";
import { EditForm } from "@/features/management/controls";
import { handbookSession, stopRecord } from "@/features/management/data";

export default async function EditStop({
  params,
}: PageProps<"/stops/[stopId]/edit">) {
  const session = await handbookSession();
  const stop = await stopRecord(session, (await params).stopId);
  const href = `/stops/${stop.id}`;
  return (
    <PageContainer width="reading" className="pt-5 sm:pt-8">
      <Breadcrumb href={href} label="Stop" />
      <PageHeader
        title="Edit stop"
        description="Changes appear on every tour that uses this stop."
      />
      <EditForm kind="stop" record={stop} cancel={href} />
    </PageContainer>
  );
}
