"use client";

import Link from "next/link";
import { PageContainer } from "@/components/handbook/layout";
import { Button, buttonClass } from "@/components/ui/button";

export default function HandbookError({ reset }: { reset: () => void }) {
  return (
    <PageContainer width="reading" className="py-12">
      <h1 className="text-3xl font-semibold tracking-tight">
        This page couldn’t load
      </h1>
      <p className="mt-3 text-muted-foreground">
        Try again or return to Explore.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={reset}>Try again</Button>
        <Link href="/" className={buttonClass("outline")}>
          Explore
        </Link>
      </div>
    </PageContainer>
  );
}
