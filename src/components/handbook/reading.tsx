import type { ReactNode } from "react";
import type { PreviewNote } from "@/features/preview/fixtures";
import { PageContainer } from "./layout";

export function ReadingLayout({
  header,
  note,
}: {
  header: ReactNode;
  note: PreviewNote;
}) {
  return (
    <PageContainer width="reading" className="pt-5 sm:pt-8">
      <article>
        {header}
        <div className="reading-copy mt-6 max-w-[68ch] border-t border-border pt-6 sm:mt-8 sm:pt-8">
          {note.body.map((block, index) => {
            switch (block.kind) {
              case "heading":
                return (
                  <h2 key={index} lang={block.lang}>
                    {block.text}
                  </h2>
                );
              case "list":
                return (
                  <ul key={index}>
                    {block.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                );
              case "quote":
                return (
                  <blockquote key={index} lang={block.lang}>
                    {block.text}
                  </blockquote>
                );
              case "paragraph":
                return (
                  <p key={index} lang={block.lang}>
                    {block.text}
                  </p>
                );
            }
          })}
        </div>
      </article>
    </PageContainer>
  );
}
