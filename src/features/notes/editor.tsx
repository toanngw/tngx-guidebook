"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  EditorContent,
  useEditor,
  useEditorState,
  type Editor,
} from "@tiptap/react";
import {
  Bold,
  Italic,
  Underline,
  Heading2,
  Heading3,
  Heading4,
  List,
  ListOrdered,
  ListChecks,
  Quote,
  Minus,
  Link2,
  Table2,
  ImagePlus,
  Undo2,
  Redo2,
  Pilcrow,
  type LucideIcon,
} from "lucide-react";
import { Breadcrumb, PageHeader } from "@/components/handbook/page";
import { Button, fieldClass } from "@/components/ui/button";
import { coverLimit, coverTypes } from "@/features/management/schema";
import {
  isNoteType,
  noteTypes,
  type NoteType,
} from "@/features/preview/note-types";
import { discardNoteUploads, saveGuideNote, uploadNoteImage } from "./actions";
import {
  documentLimit,
  mapNoteImages,
  maxImages,
  noteImagePaths,
  safeLink,
  type NoteDocument,
} from "./content";
import { noteExtensions } from "./extensions";
import { useDraftNavigation } from "./navigation";

class DraftSaveError extends Error {}

type Tool = "link" | "image";
type Initial = { title: string; type: NoteType; content: NoteDocument };
type EditorProps = {
  initial: Initial;
  images: Record<string, string>;
  stop: string;
  tour?: string;
  existing?: { id: string; revision: string };
  back: string;
  stopTitle: string;
};
const dialogStyle =
  "fixed inset-0 m-auto max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-md overflow-auto rounded-2xl border border-border bg-card p-6 text-foreground backdrop:bg-foreground/40";

type Format = {
  label: string;
  icon: LucideIcon;
  run: (editor: Editor) => boolean;
  pressed?: (editor: Editor) => boolean;
  disabled?: (editor: Editor) => boolean;
};
const formats: Format[] = [
  {
    label: "Paragraph",
    icon: Pilcrow,
    run: (e) => e.chain().focus().setParagraph().run(),
    pressed: (e) => e.isActive("paragraph"),
  },
  {
    label: "Heading 2",
    icon: Heading2,
    run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
    pressed: (e) => e.isActive("heading", { level: 2 }),
  },
  {
    label: "Heading 3",
    icon: Heading3,
    run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run(),
    pressed: (e) => e.isActive("heading", { level: 3 }),
  },
  {
    label: "Heading 4",
    icon: Heading4,
    run: (e) => e.chain().focus().toggleHeading({ level: 4 }).run(),
    pressed: (e) => e.isActive("heading", { level: 4 }),
  },
  {
    label: "Bold",
    icon: Bold,
    run: (e) => e.chain().focus().toggleBold().run(),
    pressed: (e) => e.isActive("bold"),
  },
  {
    label: "Italic",
    icon: Italic,
    run: (e) => e.chain().focus().toggleItalic().run(),
    pressed: (e) => e.isActive("italic"),
  },
  {
    label: "Underline",
    icon: Underline,
    run: (e) => e.chain().focus().toggleUnderline().run(),
    pressed: (e) => e.isActive("underline"),
  },
  {
    label: "Bullet list",
    icon: List,
    run: (e) => e.chain().focus().toggleBulletList().run(),
    pressed: (e) => e.isActive("bulletList"),
  },
  {
    label: "Numbered list",
    icon: ListOrdered,
    run: (e) => e.chain().focus().toggleOrderedList().run(),
    pressed: (e) => e.isActive("orderedList"),
  },
  {
    label: "Checklist",
    icon: ListChecks,
    run: (e) => e.chain().focus().toggleTaskList().run(),
    pressed: (e) => e.isActive("taskList"),
  },
  {
    label: "Blockquote",
    icon: Quote,
    run: (e) => e.chain().focus().toggleBlockquote().run(),
    pressed: (e) => e.isActive("blockquote"),
  },
  {
    label: "Horizontal rule",
    icon: Minus,
    run: (e) => e.chain().focus().setHorizontalRule().run(),
  },
  {
    label: "Insert table",
    icon: Table2,
    run: (e) =>
      e
        .chain()
        .focus()
        .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
        .run(),
    disabled: (e) => e.isActive("table"),
  },
  {
    label: "Undo",
    icon: Undo2,
    run: (e) => e.chain().focus().undo().run(),
    disabled: (e) => !e.can().undo(),
  },
  {
    label: "Redo",
    icon: Redo2,
    run: (e) => e.chain().focus().redo().run(),
    disabled: (e) => !e.can().redo(),
  },
];

function EditorToolbar({
  editor,
  disabled,
  open,
}: {
  editor: Editor;
  disabled: boolean;
  open: (tool: Tool) => void;
}) {
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      pressed: formats.map((format) => format.pressed?.(editor)),
      disabled: formats.map((format) => format.disabled?.(editor)),
      link: editor.isActive("link"),
      table: editor.isActive("table"),
      image: editor.isActive("image"),
    }),
  });
  return (
    <>
      <div role="group" aria-label="Text formatting" className="note-toolbar">
        {formats.map(({ label, icon: Icon, run }, index) => (
          <Button
            key={label}
            intent="quiet"
            className="note-tool"
            title={label}
            aria-label={label}
            aria-pressed={state.pressed[index]}
            disabled={disabled || state.disabled[index]}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => run(editor)}
          >
            <Icon aria-hidden="true" className="size-[18px]" />
          </Button>
        ))}
        <Button
          intent="quiet"
          className="note-tool"
          title="Insert or edit link"
          aria-label="Insert or edit link"
          aria-pressed={state.link}
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => open("link")}
        >
          <Link2 aria-hidden="true" className="size-[18px]" />
        </Button>
        <Button
          intent="quiet"
          className="note-tool"
          title="Insert image"
          aria-label="Insert image"
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => open("image")}
        >
          <ImagePlus aria-hidden="true" className="size-[18px]" />
        </Button>
      </div>
      {state.table && (
        <div
          role="group"
          aria-label="Table editing"
          className="flex flex-wrap gap-1 border-b border-border p-1"
        >
          <Button
            intent="quiet"
            disabled={disabled}
            onClick={() => editor.chain().focus().addRowAfter().run()}
          >
            Add row
          </Button>
          <Button
            intent="quiet"
            disabled={disabled}
            onClick={() => editor.chain().focus().addColumnAfter().run()}
          >
            Add column
          </Button>
          <Button
            intent="quiet"
            disabled={disabled}
            onClick={() => editor.chain().focus().deleteRow().run()}
          >
            Remove row
          </Button>
          <Button
            intent="quiet"
            disabled={disabled}
            onClick={() => editor.chain().focus().deleteColumn().run()}
          >
            Remove column
          </Button>
          <Button
            intent="quiet"
            disabled={disabled}
            onClick={() => editor.chain().focus().deleteTable().run()}
          >
            Remove table
          </Button>
        </div>
      )}
      {state.image && (
        <div className="border-b border-border px-2">
          <Button
            intent="quiet"
            disabled={disabled}
            onClick={() => editor.chain().focus().deleteSelection().run()}
          >
            Remove image
          </Button>
        </div>
      )}
    </>
  );
}

function imagePreviews(initial: Record<string, string>) {
  const urls = new Map(Object.entries(initial));
  return {
    get: (path: string) => urls.get(path),
    add: (path: string, file: File) =>
      urls.set(path, URL.createObjectURL(file)),
    dispose: () => {
      for (const [path, url] of urls) {
        if (url.startsWith("blob:")) {
          URL.revokeObjectURL(url);
          urls.delete(path);
        }
      }
    },
  };
}

export function GuideNoteEditor({
  initial,
  images,
  stop,
  tour,
  existing,
  back,
  stopTitle,
}: EditorProps) {
  const [title, setTitle] = useState(initial.title);
  const [type, setType] = useState(initial.type);
  const [changed, setChanged] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [tool, setTool] = useState<Tool | null>(null);
  const [fieldError, setFieldError] = useState("");
  const [linkValue, setLinkValue] = useState("");
  const initialEditorState = useRef("");
  const imageFiles = useRef(new Map<string, File>());
  const [previews] = useState(() => imagePreviews(images));
  const toolDialog = useRef<HTMLDialogElement>(null);
  const discardDialog = useRef<HTMLDialogElement>(null);
  const dirty = changed || title !== initial.title || type !== initial.type;
  const navigation = useDraftNavigation(dirty, saving);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: noteExtensions(previews.get),
    content: initial.content,
    editorProps: {
      attributes: {
        class: "reading-copy note-content note-writing",
        role: "textbox",
        "aria-label": "Note body",
        "aria-multiline": "true",
        spellcheck: "true",
      },
    },
    onCreate: ({ editor }) => {
      initialEditorState.current = JSON.stringify(editor.getJSON());
    },
    onUpdate: ({ editor }) =>
      setChanged(
        JSON.stringify(editor.getJSON()) !== initialEditorState.current,
      ),
  });

  useEffect(() => previews.dispose, [previews]);

  useEffect(() => {
    const dialog = toolDialog.current;
    if (tool && dialog && !dialog.open) dialog.showModal();
    if (!tool && dialog?.open) dialog.close();
  }, [tool]);

  useEffect(() => {
    const dialog = discardDialog.current;
    if (navigation.destination && dialog && !dialog.open) dialog.showModal();
    if (!navigation.destination && dialog?.open) dialog.close();
  }, [navigation.destination]);

  function openTool(next: Tool) {
    setFieldError("");
    setLinkValue(editor?.getAttributes("link").href ?? "");
    setTool(next);
  }

  function applyTool(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor) return;
    const form = new FormData(event.currentTarget);
    if (tool === "link") {
      const href = linkValue.trim();
      if (!safeLink(href) || href.length > 2048) {
        setFieldError(
          "Enter a link starting with https://, http:// or mailto:.",
        );
        return;
      }
      if (editor.state.selection.empty && !editor.isActive("link")) {
        editor
          .chain()
          .focus()
          .insertContent({
            type: "text",
            text: href,
            marks: [{ type: "link", attrs: { href } }],
          })
          .run();
      } else {
        editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
      }
    } else {
      const file = form.get("image");
      if (!(file instanceof File) || file.size < 1 || file.size > coverLimit) {
        setFieldError("Choose a non-empty image up to 3 MiB.");
        return;
      }
      if (
        !coverTypes.some((type) => type === file.type) &&
        file.type !== "" &&
        file.type !== "application/octet-stream"
      ) {
        setFieldError("Choose a JPEG, PNG or WebP image.");
        return;
      }
      if (noteImagePaths(editor.getJSON()).length >= maxImages) {
        setFieldError(`A note can contain up to ${maxImages} images.`);
        return;
      }
      const path = `local/${crypto.randomUUID()}`;
      imageFiles.current.set(path, file);
      previews.add(path, file);
      editor
        .chain()
        .focus()
        .insertContent({
          type: "image",
          attrs: {
            path,
            alt: String(form.get("alt") ?? "")
              .trim()
              .slice(0, 250),
          },
        })
        .run();
    }
    setTool(null);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || saving) return;
    const doc = editor.getJSON();
    if (!title.trim()) {
      setError("Enter a title for your note.");
      return;
    }
    if (JSON.stringify(doc).length > documentLimit) {
      setError("This note is too long to save. Shorten it and try again.");
      return;
    }
    const paths = noteImagePaths(doc);
    if (paths.length > maxImages) {
      setError(`A note can contain up to ${maxImages} images.`);
      return;
    }
    setSaving(true);
    editor.setEditable(false);
    setStatus("Saving note…");
    setError("");
    const staged = new Map<string, string>();
    let saved = false;
    let errorText = "";
    try {
      const local = paths.filter((path) => path.startsWith("local/"));
      for (const [index, path] of local.entries()) {
        const file = imageFiles.current.get(path);
        if (!file)
          throw new DraftSaveError("An image in this draft is unavailable.");
        setStatus(`Uploading image ${index + 1} of ${local.length}…`);
        const form = new FormData();
        form.set("image", file);
        const uploaded = await uploadNoteImage(stop, form);
        if (!uploaded.path) throw new DraftSaveError(uploaded.error);
        staged.set(path, uploaded.path);
      }
      setStatus("Saving note…");
      const result = await saveGuideNote({
        title,
        type,
        stop,
        tour,
        existing,
        document: JSON.stringify(mapNoteImages(doc, staged)),
      });
      if (!result.href) throw new DraftSaveError(result.error);
      saved = true;
      navigation.proceed(result.href);
    } catch (failure) {
      errorText =
        failure instanceof DraftSaveError && failure.message
          ? failure.message
          : "The save couldn’t be confirmed. Your draft is still here.";
    } finally {
      if (!saved) {
        if (staged.size) {
          const cleanup = await discardNoteUploads([...staged.values()]).catch(
            () => ({ ok: false }),
          );
          if (!cleanup.ok)
            errorText += " Temporary image cleanup couldn’t be confirmed.";
        }
        editor.setEditable(true);
        setSaving(false);
        setStatus("");
        setError(errorText);
      }
    }
  }

  return (
    <>
      <Breadcrumb
        href={back}
        label={existing ? "Back to note" : "Back to stop"}
      />
      <PageHeader
        title={existing ? "Edit note" : "New note"}
        eyebrow={stopTitle}
      />
      <form onSubmit={save} className="mt-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <label className="block text-sm font-semibold">
            Title
            <input
              className={fieldClass + " mt-2 font-normal"}
              required
              maxLength={200}
              value={title}
              disabled={saving}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label className="block text-sm font-semibold">
            Note type
            <select
              className={fieldClass + " mt-2 font-normal"}
              value={type}
              disabled={saving}
              onChange={(event) => {
                if (isNoteType(event.target.value)) setType(event.target.value);
              }}
            >
              {Object.entries(noteTypes).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold">Note body</p>
          <div className="note-editor rounded-xl border border-border bg-card">
            {editor ? (
              <>
                <EditorToolbar
                  editor={editor}
                  disabled={saving}
                  open={openTool}
                />
                <EditorContent editor={editor} />
              </>
            ) : (
              <p
                role="status"
                className="min-h-60 p-5 text-sm text-muted-foreground"
              >
                Loading editor…
              </p>
            )}
          </div>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="sticky bottom-0 z-10 flex flex-wrap items-center gap-3 border-t border-border bg-background py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
          <Button type="submit" disabled={!editor || saving}>
            {saving ? "Saving…" : "Save note"}
          </Button>
          <Button
            intent="outline"
            disabled={saving}
            onClick={() => navigation.request(back)}
          >
            Cancel
          </Button>
          {(status || dirty) && (
            <p
              role="status"
              aria-live="polite"
              className="text-sm text-muted-foreground"
            >
              {status || "Unsaved changes"}
            </p>
          )}
        </div>
      </form>
      <dialog
        ref={toolDialog}
        className={dialogStyle}
        aria-labelledby="note-tool-title"
        onCancel={(event) => {
          event.preventDefault();
          setTool(null);
        }}
      >
        <h2 id="note-tool-title" className="text-xl font-semibold">
          {tool === "link" ? "Insert or edit link" : "Insert image"}
        </h2>
        {tool && (
          <form onSubmit={applyTool} className="mt-4 space-y-4">
            {tool === "link" ? (
              <label className="block text-sm font-semibold">
                Link address
                <input
                  autoFocus
                  type="text"
                  value={linkValue}
                  onChange={(event) => setLinkValue(event.target.value)}
                  className={fieldClass + " mt-2 font-normal"}
                  placeholder="https://"
                />
              </label>
            ) : (
              <>
                <label className="block text-sm font-semibold">
                  Choose an image
                  <input
                    autoFocus
                    type="file"
                    name="image"
                    required
                    accept={coverTypes.join(",")}
                    aria-describedby="note-image-help"
                    className={fieldClass + " mt-2 min-w-0 font-normal"}
                  />
                </label>
                <p
                  id="note-image-help"
                  className="text-sm text-muted-foreground"
                >
                  JPEG, PNG or WebP, up to 3 MiB. Images upload when you save
                  the note.
                </p>
                <label className="block text-sm font-semibold">
                  Image description{" "}
                  <span className="font-normal text-muted-foreground">
                    (optional)
                  </span>
                  <input
                    name="alt"
                    maxLength={250}
                    className={fieldClass + " mt-2 font-normal"}
                  />
                </label>
              </>
            )}
            {fieldError && (
              <p role="alert" className="text-sm text-destructive">
                {fieldError}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              {tool === "link" && editor?.isActive("link") && (
                <Button
                  intent="quiet"
                  onClick={() => {
                    editor
                      .chain()
                      .focus()
                      .extendMarkRange("link")
                      .unsetLink()
                      .run();
                    setTool(null);
                  }}
                >
                  Remove link
                </Button>
              )}
              <Button intent="outline" onClick={() => setTool(null)}>
                Cancel
              </Button>
              <Button type="submit">
                {tool === "link" ? "Apply link" : "Insert image"}
              </Button>
            </div>
          </form>
        )}
      </dialog>
      <dialog
        ref={discardDialog}
        className={dialogStyle}
        aria-labelledby="discard-note-title"
        aria-describedby="discard-note-body"
        onCancel={(event) => {
          event.preventDefault();
          navigation.cancel();
        }}
      >
        <h2 id="discard-note-title" className="text-xl font-semibold">
          Discard unsaved changes?
        </h2>
        <p
          id="discard-note-body"
          className="mt-2 text-sm text-muted-foreground"
        >
          Changes since your last save will be lost.
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button autoFocus intent="outline" onClick={navigation.cancel}>
            Keep editing
          </Button>
          <Button
            onClick={() =>
              navigation.destination &&
              navigation.proceed(navigation.destination)
            }
          >
            Discard changes
          </Button>
        </div>
      </dialog>
    </>
  );
}
