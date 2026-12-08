import Link from "next/link";
import { PageContainer } from "@/components/handbook/layout";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <PageContainer width="reading" className="py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-3 text-muted-foreground">
        This address doesn’t match a handbook page.
      </p>
      <Link href="/" className={buttonClass("outline", "mt-6")}>
        Back to home
      </Link>
    </PageContainer>
  );
}
