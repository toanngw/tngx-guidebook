import type { ReactNode } from "react";
import { HandbookNavigation } from "@/components/handbook/navigation";

export default function HandbookLayout({ children }: { children: ReactNode }) {
  return process.env.NODE_ENV === "development" ? (
    <HandbookNavigation>{children}</HandbookNavigation>
  ) : (
    children
  );
}
