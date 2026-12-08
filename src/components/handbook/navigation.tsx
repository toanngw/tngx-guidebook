"use client";

import { Compass, UserRound } from "lucide-react";
import { RouteLink } from "@/components/handbook/route-link";
import { usePathname } from "next/navigation";
import { Brand, PageContainer } from "./layout";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function HandbookNavigation({
  children,
  preview = false,
}: {
  children: ReactNode;
  preview?: boolean;
}) {
  const path = usePathname();
  const login = path === "/login";
  const focused =
    login || path.endsWith("/edit") || path.endsWith("/notes/new");
  const reading = path.startsWith("/notes/") && !focused;
  const links = [
    {
      href: "/",
      label: "Explore",
      icon: Compass,
      current:
        path === "/"
          ? ("page" as const)
          : !login && path !== "/account"
            ? ("location" as const)
            : undefined,
    },
    {
      href: preview ? "/login" : "/account",
      label: preview ? "Sign in" : "Account",
      icon: UserRound,
      current: (preview ? login : path === "/account")
        ? ("page" as const)
        : undefined,
    },
  ];

  return (
    <>
      <a
        href="#main-content"
        className="sr-only z-50 rounded-lg bg-card p-3 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <header className="border-b border-border bg-card pt-[env(safe-area-inset-top,0px)]">
        <PageContainer className="relative flex min-h-15 items-center justify-between gap-4 md:min-h-17">
          <Brand />
          {!focused && (
            <nav
              aria-label="Primary"
              className="hidden flex-1 items-center justify-between gap-2 pl-6 md:flex"
            >
              {links.map(({ href, label, icon: Icon, current }) => (
                <RouteLink
                  key={href}
                  href={href}
                  aria-current={current}
                  className={cn(
                    "inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium hover:bg-muted",
                    current && "bg-accent text-accent-foreground",
                  )}
                >
                  <Icon aria-hidden="true" className="size-4" />
                  {label}
                </RouteLink>
              ))}
            </nav>
          )}
        </PageContainer>
      </header>
      {preview && (
        <div className="border-b border-border bg-card">
          <PageContainer className="py-2 text-[13px] leading-snug font-medium text-muted-foreground">
            UI preview <span aria-hidden="true">·</span> Illustrative content
          </PageContainer>
        </div>
      )}
      <main
        id="main-content"
        tabIndex={-1}
        className={cn(
          "min-h-[65svh] pb-[calc(3rem+env(safe-area-inset-bottom,0px))] focus:outline-none",
          !focused && !reading && "max-md:pb-[calc(3rem+var(--bottom-nav))]",
        )}
      >
        {children}
      </main>
      {!focused && !reading && (
        <nav
          aria-label="Mobile primary"
          className="page-gutters fixed inset-x-0 bottom-0 z-20 h-[var(--bottom-nav)] border-t border-border bg-card pb-[env(safe-area-inset-bottom,0px)] md:hidden"
        >
          <div className="mx-auto grid h-full max-w-sm grid-cols-2 gap-3 py-1">
            {links.map(({ href, label, icon: Icon, current }) => (
              <RouteLink
                key={href}
                href={href}
                aria-current={current}
                className={cn(
                  "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-medium",
                  current
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-accent-foreground",
                )}
              >
                <Icon aria-hidden="true" className="size-5" />
                {label}
              </RouteLink>
            ))}
          </div>
        </nav>
      )}
    </>
  );
}
