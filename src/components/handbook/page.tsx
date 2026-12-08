import { ArrowLeft } from "lucide-react";
import { RouteLink } from "@/components/handbook/route-link";
import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  children,
}: {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header>
      {eyebrow && (
        <p className="mb-2 text-sm font-semibold text-accent-foreground">
          {eyebrow}
        </p>
      )}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <h1 className="min-w-0 max-w-full text-[30px] leading-[1.12] font-semibold tracking-[-0.045em] [overflow-wrap:anywhere] sm:text-[40px]">
          {title}
        </h1>
        {actions}
      </div>
      {description && (
        <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
          {description}
        </p>
      )}
      {children}
    </header>
  );
}

export function Breadcrumb({ href, label }: { href: string; label: string }) {
  return (
    <nav aria-label="Back to parent" className="mb-5">
      <RouteLink
        href={href}
        className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-md text-sm font-medium text-muted-foreground hover:text-accent-foreground"
      >
        <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
        <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
      </RouteLink>
    </nav>
  );
}

export function EmptyState({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl bg-muted px-6 py-8">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-2 max-w-prose text-sm leading-relaxed text-foreground">
        {children}
      </p>
    </div>
  );
}
