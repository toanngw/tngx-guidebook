import { registerHooks } from "node:module";
import assert from "node:assert/strict";
import { test } from "node:test";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      context.parentURL?.includes("/src/features/notes/") &&
      ["./content", "./extensions"].includes(specifier)
    ) {
      return nextResolve(specifier + ".ts", context);
    }
    if (
      context.parentURL?.endsWith("/management/upload.ts") &&
      specifier === "./schema"
    ) {
      return nextResolve("./schema.ts", context);
    }
    return nextResolve(specifier, context);
  },
});

const { getSchema } = await import("@tiptap/core");
const { noteExtensions } = await import("../src/features/notes/extensions.ts");
const { parseNote } = await import("../src/features/notes/validation.ts");
const { mapNoteImages, noteImagePaths, safeLink } =
  await import("../src/features/notes/content.ts");

const schema = getSchema(noteExtensions());
const paragraph = (text, marks) => ({
  type: "paragraph",
  content: [{ type: "text", text, ...(marks && { marks }) }],
});
const doc = (...content) => ({ type: "doc", content });
const stage =
  "10000000-0000-4000-8000-000000000001/note-staging/10000000-0000-4000-8000-000000000002.webp";
const saved = stage.replace("note-staging", "note-images");

test("Tiptap JSON preserves marks, Unicode, lists, checklists, tables and image descriptions", () => {
  const p = paragraph("Bến Tre — English and tiếng Việt", [
    { type: "bold" },
    { type: "italic" },
    { type: "underline" },
    { type: "link", attrs: { href: "https://example.com/vi" } },
  ]);
  const ordered = {
    type: "orderedList",
    attrs: { start: 3 },
    content: [{ type: "listItem", content: [paragraph("Bữa trưa")] }],
  };
  const list = {
    type: "taskList",
    content: [
      {
        type: "taskItem",
        attrs: { checked: true },
        content: [paragraph("Đã chuẩn bị")],
      },
    ],
  };
  const table = {
    type: "table",
    content: [
      {
        type: "tableRow",
        content: [
          { type: "tableHeader", content: [paragraph("Thời gian")] },
          { type: "tableCell", content: [paragraph("Buổi sáng")] },
        ],
      },
    ],
  };
  const image = { type: "image", attrs: { path: stage, alt: "Vườn dừa" } };
  const raw = schema.nodeFromJSON(doc(p, ordered, list, table, image)).toJSON();
  const result = parseNote(raw);
  assert.ok(result);
  assert.match(result.text, /Bến Tre.*tiếng Việt/u);
  assert.match(result.text, /Đã chuẩn bị/u);
  assert.match(result.text, /Buổi sáng/u);
  assert.match(result.text, /Vườn dừa/u);
  assert.deepEqual(result.doc, JSON.parse(JSON.stringify(raw)));
  const mapped = mapNoteImages(result.doc, new Map([[stage, saved]]));
  assert.deepEqual(noteImagePaths(mapped), [saved]);
  assert.deepEqual(noteImagePaths(result.doc), [stage]);
});

test("unsafe URLs, arbitrary attributes, external image sources and invalid nesting fail closed", () => {
  for (const href of [
    "javascript:alert(1)",
    "data:text/html,test",
    "//example.com",
    "https://user@example.com",
    "https:\\example.com",
    "https://example.com/\n",
  ]) {
    assert.equal(safeLink(href), false);
    assert.equal(
      parseNote(doc(paragraph("Unsafe", [{ type: "link", attrs: { href } }]))),
      null,
    );
  }
  assert.equal(safeLink("mailto:guide@example.com"), true);
  assert.equal(
    parseNote(doc({ type: "paragraph", attrs: { onclick: "alert(1)" } })),
    null,
  );
  assert.equal(
    parseNote(
      doc({
        type: "image",
        attrs: { src: "https://example.com/test.png", alt: "" },
      }),
    ),
    null,
  );
  assert.equal(
    parseNote(doc({ type: "listItem", content: [paragraph("Invalid child")] })),
    null,
  );
  assert.equal(parseNote(doc({ type: "script", content: [] })), null);
});

test("bounds node depth, document text and image count and accepts legacy empty documents", () => {
  let node = paragraph("Nested");
  for (let depth = 0; depth < 21; depth++)
    node = { type: "blockquote", content: [node] };
  assert.equal(parseNote(doc(node)), null);
  assert.equal(parseNote(doc(paragraph("a".repeat(120001)))), null);
  assert.equal(
    parseNote(
      doc(
        ...Array.from({ length: 13 }, () => ({
          type: "image",
          attrs: { path: stage, alt: "" },
        })),
      ),
    ),
    null,
  );
  assert.deepEqual(parseNote(doc())?.doc, doc({ type: "paragraph" }));
});

test("shared server upload validator enforces size and checks the actual signatures", async () => {
  const { inspectCover } = await import("../src/features/management/upload.ts");
  const jpeg = Buffer.from([255, 216, 255, 224]);
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const webp = Buffer.from("RIFF....WEBPVP8 ");
  for (const [bytes, mime, extension] of [
    [jpeg, "image/jpeg", "jpg"],
    [png, "image/png", "png"],
    [webp, "image/webp", "webp"],
  ]) {
    assert.equal(
      (await inspectCover(new File([bytes], "test", { type: mime })))
        ?.extension,
      extension,
    );
  }
  const max = 3 * 1024 * 1024;
  const limit = Buffer.alloc(max);
  webp.copy(limit);
  assert.ok(
    await inspectCover(new File([limit], "limit.webp", { type: "image/webp" })),
  );
  assert.equal(
    await inspectCover(
      new File([limit, "x"], "oversize.webp", { type: "image/webp" }),
    ),
    null,
  );
  assert.equal(
    await inspectCover(
      new File(["<svg/>"], "spoof.png", { type: "image/png" }),
    ),
    null,
  );
});
