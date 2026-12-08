"use client";

import Link, { useLinkStatus } from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

function PendingIndicator() {
  const { pending } = useLinkStatus();

  if (!pending) return null;

  return (
    <span
      role="status"
      className="pointer-events-none absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-ring motion-safe:animate-pulse"
    >
      <span className="sr-only">Loading handbook page</span>
    </span>
  );
}

export function RouteLink({
  children,
  className,
  ...props
}: ComponentProps<typeof Link>) {
  return (
    <Link {...props} className={cn("relative", className)}>
      {children}
      <PendingIndicator />
    </Link>
  );
}
