"use client";

import { ImageIcon } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import type { PreviewTour } from "@/features/preview/fixtures";
import { cn } from "@/lib/utils";

export function Cover({
  cover,
  panoramic = false,
  eager = false,
}: {
  cover?: PreviewTour["cover"];
  panoramic?: boolean;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl bg-muted",
        panoramic ? "aspect-[2/1] sm:h-64 sm:aspect-auto" : "aspect-[4/3]",
      )}
    >
      {cover && !failed ? (
        <Image
          src={`/preview-images/${cover.file}`}
          alt={cover.alt}
          fill
          onError={() => setFailed(true)}
          unoptimized
          loading={eager ? "eager" : "lazy"}
          style={{ objectPosition: cover.position }}
          className="object-cover motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-[1.025]"
        />
      ) : (
        <div className="grid h-full place-items-center text-muted-foreground">
          <ImageIcon aria-hidden="true" className="size-6" />
        </div>
      )}
    </div>
  );
}
