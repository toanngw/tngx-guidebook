import { PageContainer } from "@/components/handbook/layout";
import { PageHeader } from "@/components/handbook/page";
import { SignOutForm } from "@/features/auth/forms";
import { requireUser } from "@/features/auth/session";

export default async function Account() {
  await requireUser();
  return (
    <PageContainer width="reading" className="pt-8 sm:pt-12">
      <PageHeader title="Account" />
      <SignOutForm />
    </PageContainer>
  );
}
