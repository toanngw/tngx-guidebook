import { RouteLink } from "@/components/handbook/route-link";
import { ArrowLeft } from "lucide-react";
import { PageContainer } from "@/components/handbook/layout";
import { PageHeader } from "@/components/handbook/page";
import { Button, buttonClass, fieldClass } from "@/components/ui/button";
import { requirePreview } from "@/features/preview/data";
import { cn } from "@/lib/utils";

export default function Login() {
  requirePreview();

  return (
    <PageContainer className="max-w-[472px] pt-10 sm:pt-20">
      <section className="rounded-xl border border-border bg-card p-6 sm:p-8">
        <PageHeader
          title="Sign in"
          description="Your personal field handbook."
        />
        <div className="mt-6 space-y-4">
          <label className="block">
            <span className="mb-2 block text-sm font-semibold">Email</span>
            <input
              type="email"
              placeholder="you@example.com"
              readOnly
              aria-describedby="login-capabilities"
              className={cn(
                fieldClass,
                "bg-muted placeholder:text-foreground/70",
              )}
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold">Password</span>
            <input
              type="password"
              placeholder="Password"
              readOnly
              aria-describedby="login-capabilities"
              className={cn(
                fieldClass,
                "bg-muted placeholder:text-foreground/70",
              )}
            />
          </label>
          <Button
            disabled
            aria-describedby="login-capabilities"
            className="mt-1 w-full"
          >
            Sign in
          </Button>
          <p
            id="login-capabilities"
            className="text-sm leading-relaxed text-muted-foreground"
          >
            Sign-in is unavailable in this UI preview.
          </p>
        </div>
      </section>
      <RouteLink href="/" className={buttonClass("quiet", "mt-4")}>
        <ArrowLeft aria-hidden="true" className="size-4" /> Back to Explore
      </RouteLink>
    </PageContainer>
  );
}
