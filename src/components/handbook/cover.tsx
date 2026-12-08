"use client";

import { ImageIcon } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import type { PreviewTour } from "@/features/preview/fixtures";
import { cn } from "@/lib/utils";

export type CoverSource =
  NonNullable<PreviewTour["cover"]> | { src: string; alt: string };

export function Cover({
  cover,
  panoramic = false,
  eager = false,
}: {
  cover?: CoverSource;
  panoramic?: boolean;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState<string>();
  const src =
    cover && ("src" in cover ? cover.src : `/preview-images/${cover.file}`);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl bg-muted",
        panoramic ? "aspect-[2/1] sm:h-64 sm:aspect-auto" : "aspect-[4/3]",
      )}
    >
      {cover && src && failed !== src ? (
        <Image
          src={src}
          alt={cover.alt}
          fill
          onError={() => setFailed(src)}
          unoptimized
          referrerPolicy="no-referrer"
          loading={eager ? "eager" : "lazy"}
          style={{
            objectPosition: "position" in cover ? cover.position : undefined,
          }}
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
