import type { ReactNode } from "react";
import { HandbookNavigation } from "@/components/handbook/navigation";
import { isPreviewEnabled } from "@/features/preview/mode";

export default function HandbookLayout({ children }: { children: ReactNode }) {
  return (
    <HandbookNavigation preview={isPreviewEnabled()}>
      {children}
    </HandbookNavigation>
  );
}
