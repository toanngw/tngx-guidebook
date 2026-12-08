import { PageContainer } from "@/components/handbook/layout";
import { Breadcrumb, PageHeader } from "@/components/handbook/page";
import { EditForm } from "@/features/management/controls";
import { handbookSession } from "@/features/management/data";

export default async function NewTour() {
  await handbookSession();
  return (
    <PageContainer width="reading" className="pt-5 sm:pt-8">
      <Breadcrumb href="/" label="Explore" />
      <PageHeader title="New tour" />
      <EditForm kind="tour" cancel="/" />
    </PageContainer>
  );
}
