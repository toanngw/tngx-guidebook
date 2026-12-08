import { z } from "zod";
import type { Json } from "@/types/database";

export const maxImages = 12;
export const documentLimit = 450_000;
export const imagePath = z
  .string()
  .regex(
    /^[0-9a-f-]{36}\/(note-staging|note-images)\/[0-9a-f-]{36}\.(jpg|png|webp)$/,
  );
export const blankDocument: NoteDocument = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export type NoteMark = { type: string; attrs?: Record<string, Json> };
export type NoteNode = {
  type: string;
  attrs?: Record<string, Json>;
  marks?: NoteMark[];
  text?: string;
  content?: NoteNode[];
};
export type NoteDocument = NoteNode & { type: "doc"; content: NoteNode[] };

export function safeLink(value: string) {
  if (
    !/^(https?:\/\/|mailto:)/i.test(value) ||
    /[\s\\\u0000-\u001f\u007f]/u.test(value)
  )
    return false;
  try {
    const url = new URL(value);
    return (
      !url.username &&
      !url.password &&
      (url.protocol !== "mailto:" || !!url.pathname)
    );
  } catch {
    return false;
  }
}

type ImageNode = {
  type?: string;
  attrs?: Record<string, unknown>;
  content?: ImageNode[];
};

export function noteImagePaths(doc: ImageNode): string[] {
  const paths = new Set<string>();
  function visit(node: ImageNode) {
    if (node.type === "image" && typeof node.attrs?.path === "string")
      paths.add(node.attrs.path);
    node.content?.forEach(visit);
  }
  visit(doc);
  return [...paths];
}

export function mapNoteImages<T extends ImageNode>(
  doc: T,
  paths: ReadonlyMap<string, string>,
): T {
  function visit<N extends ImageNode>(node: N): N {
    if (node.type === "image" && typeof node.attrs?.path === "string") {
      const path = paths.get(node.attrs.path);
      if (path) return { ...node, attrs: { ...node.attrs, path } };
    }
    return node.content ? { ...node, content: node.content.map(visit) } : node;
  }
  return visit(doc);
}
