import { RouteLink } from "@/components/handbook/route-link";
import { ArrowLeft } from "lucide-react";
import { redirect } from "next/navigation";
import { PageContainer } from "@/components/handbook/layout";
import { PageHeader } from "@/components/handbook/page";
import { buttonClass } from "@/components/ui/button";
import { SignInForm } from "@/features/auth/forms";
import { getVerifiedUser } from "@/features/auth/session";
import { isPreviewEnabled } from "@/features/preview/mode";
import { getSupabaseConfig } from "@/lib/supabase/env";

export default async function Login() {
  const preview = isPreviewEnabled();
  if (!preview && (await getVerifiedUser())) redirect("/");

  return (
    <PageContainer className="max-w-[472px] pt-10 sm:pt-20">
      <section className="rounded-xl border border-border bg-card p-6 sm:p-8">
        <PageHeader
          title="Sign in"
          description="Your personal field handbook."
        />
        <SignInForm
          preview={preview}
          configured={Boolean(getSupabaseConfig())}
        />
      </section>
      {preview && (
        <RouteLink href="/" className={buttonClass("quiet", "mt-4")}>
          <ArrowLeft aria-hidden="true" className="size-4" /> Back to Explore
        </RouteLink>
      )}
    </PageContainer>
  );
}
