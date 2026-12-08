import { type Extensions } from "@tiptap/core";
import Image from "@tiptap/extension-image";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { TableKit } from "@tiptap/extension-table";
import StarterKit from "@tiptap/starter-kit";
import { safeLink } from "./content";

export function noteExtensions(
  resolveImage?: (path: string) => string | undefined,
): Extensions {
  return [
    StarterKit.configure({
      heading: { levels: [2, 3, 4] },
      code: false,
      codeBlock: false,
      strike: false,
      link: {
        openOnClick: false,
        autolink: false,
        linkOnPaste: false,
        isAllowedUri: safeLink,
        HTMLAttributes: { target: null, rel: null, class: null },
      },
    }),
    TaskList,
    TaskItem.configure({ nested: true }),
    TableKit.configure({ table: { resizable: false, renderWrapper: true } }),
    Image.extend({
      addAttributes() {
        return {
          path: { default: null, rendered: false },
          alt: { default: "", rendered: false },
        };
      },
      // Only the upload control can introduce an image into the document.
      parseHTML: () => [],
      renderHTML({ node }) {
        const path = typeof node.attrs.path === "string" ? node.attrs.path : "";
        const src = resolveImage?.(path);
        return src
          ? [
              "img",
              {
                src,
                alt: node.attrs.alt ?? "",
                draggable: "false",
                referrerpolicy: "no-referrer",
              },
            ]
          : [
              "div",
              {
                role: "img",
                "aria-label": node.attrs.alt || "Image unavailable",
                class: "note-missing-image",
              },
              "Image unavailable",
            ];
      },
    }),
  ];
}
