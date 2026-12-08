import { Compass } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Brand() {
  return (
    <Link
      href="/"
      className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg text-[23px] font-semibold tracking-[-0.065em]"
    >
      <Compass
        aria-hidden="true"
        className="size-[23px] text-accent-foreground"
      />
      guide.
    </Link>
  );
}

export function PageContainer({
  children,
  width = "collection",
  className,
}: {
  children: ReactNode;
  width?: "collection" | "detail" | "reading";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "page-gutters mx-auto w-full",
        {
          collection: "max-w-[1264px]",
          detail: "max-w-[960px]",
          reading: "max-w-[816px]",
        }[width],
        className,
      )}
    >
      {children}
    </div>
  );
}
