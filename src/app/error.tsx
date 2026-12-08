"use client";

import { HandbookNavigation } from "@/components/handbook/navigation";
import HandbookError from "./(handbook)/error";

export default function ExploreError({ reset }: { reset: () => void }) {
  return (
    <HandbookNavigation>
      <HandbookError reset={reset} />
    </HandbookNavigation>
  );
}
