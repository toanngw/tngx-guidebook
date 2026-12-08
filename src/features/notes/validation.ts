import { getSchema } from "@tiptap/core";
import { TableMap } from "@tiptap/pm/tables";
import { z } from "zod";
import type { Json } from "@/types/database";
import {
  blankDocument,
  imagePath,
  maxImages,
  safeLink,
  type NoteDocument,
  type NoteNode,
} from "./content";
import { noteExtensions } from "./extensions";

const empty = z.strictObject({});
const attributes: Record<string, z.ZodType<Record<string, Json>>> = {
  heading: z.strictObject({
    level: z.union([z.literal(2), z.literal(3), z.literal(4)]),
  }),
  orderedList: z.strictObject({
    start: z.int().min(1).max(1_000_000).optional(),
    type: z.enum(["1", "a", "A", "i", "I"]).nullable().optional(),
  }),
  taskItem: z.strictObject({ checked: z.boolean() }),
  image: z.strictObject({ path: imagePath, alt: z.string().max(250) }),
};
const cell = z.strictObject({
  colspan: z.int().min(1).max(12),
  rowspan: z.int().min(1).max(100),
  colwidth: z.array(z.int().min(1).max(3000)).max(12).nullable(),
  align: z.enum(["left", "center", "right"]).nullable().optional(),
});
attributes.tableCell = cell;
attributes.tableHeader = cell;

const marks = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.enum(["bold", "italic", "underline"]),
    attrs: empty.optional(),
  }),
  z.strictObject({
    type: z.literal("link"),
    attrs: z.strictObject({
      href: z.string().max(2048).refine(safeLink),
      target: z.union([z.null(), z.literal("_blank")]).optional(),
      rel: z
        .union([z.null(), z.literal("noopener noreferrer nofollow")])
        .optional(),
      class: z.null().optional(),
      title: z.string().max(250).nullable().optional(),
    }),
  }),
]);
const nodeSchema = z.strictObject({
  type: z.enum([
    "doc",
    "text",
    "paragraph",
    "heading",
    "blockquote",
    "bulletList",
    "orderedList",
    "listItem",
    "taskList",
    "taskItem",
    "hardBreak",
    "horizontalRule",
    "table",
    "tableRow",
    "tableCell",
    "tableHeader",
    "image",
  ]),
  attrs: z.record(z.string(), z.unknown()).optional(),
  content: z.array(z.unknown()).max(5000).optional(),
  text: z.string().min(1).optional(),
  marks: z.array(marks).max(4).optional(),
});
const schema = getSchema(noteExtensions());

export function parseNote(value: unknown) {
  let budget = 5000;
  let images = 0;
  let textRemaining = 120_000;
  function parseNode(input: unknown, depth: number): NoteNode {
    if (--budget < 0 || depth > 20) throw Error("Note is too complex");
    const { type, attrs, content, text, marks } = nodeSchema.parse(input);
    if (type === "text" && content) throw Error("Invalid text children");
    if ((type === "text") !== (text !== undefined)) throw Error("Invalid text");
    if (type === "image" && ++images > maxImages)
      throw Error("Too many images");
    textRemaining -= text?.length ?? 0;
    if (textRemaining < 0) throw Error("Too much text");
    const cleanAttrs = (attributes[type] ?? empty).parse(attrs ?? {});
    return {
      type,
      ...(Object.keys(cleanAttrs).length ? { attrs: cleanAttrs } : {}),
      ...(text !== undefined ? { text } : {}),
      ...(marks?.length ? { marks } : {}),
      ...(content
        ? { content: content.map((item) => parseNode(item, depth + 1)) }
        : {}),
    };
  }
  try {
    const parsed = parseNode(value, 0);
    if (parsed.type !== "doc" || !parsed.content) return null;
    // The foundation schema's default note has no blocks.
    const doc: NoteDocument = parsed.content.length
      ? { ...parsed, type: "doc", content: parsed.content }
      : blankDocument;
    const model = schema.nodeFromJSON(doc);
    model.check();
    model.descendants((node) => {
      if (node.type.name !== "table") return;
      const shape = TableMap.get(node);
      if (shape.problems?.length || shape.width > 12 || shape.height > 100) {
        throw Error("Unsupported table layout");
      }
    });
    const text = model
      .textBetween(0, model.content.size, "\n", (node) =>
        node.type.name === "hardBreak"
          ? "\n"
          : node.type.name === "image"
            ? (node.attrs.alt ?? "")
            : "",
      )
      .trim();
    return { doc, text };
  } catch {
    return null;
  }
}
