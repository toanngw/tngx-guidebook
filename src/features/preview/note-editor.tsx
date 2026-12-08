"use client";

import {
  Bold,
  Heading2,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Table2,
} from "lucide-react";
import { RouteLink } from "@/components/handbook/route-link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/handbook/page";
import { Button, buttonClass, fieldClass } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { noteTypes } from "./note-types";

const tools = [
  { label: "Heading", icon: Heading2 },
  { label: "Bold", icon: Bold },
  { label: "Italic", icon: Italic },
  { label: "Bulleted list", icon: List },
  { label: "Numbered list", icon: ListOrdered },
  { label: "Link", icon: Link2 },
  { label: "Table", icon: Table2 },
  { label: "Checklist", icon: ListChecks },
  { label: "Image", icon: ImagePlus },
];

export function NoteEditor({
  title,
  eyebrow,
  description,
  initial,
  back,
}: {
  title: string;
  eyebrow?: string;
  description: string;
  initial: { title: string; type: string; body: string };
  back: string;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState(initial);
  const dirty =
    draft.title !== initial.title ||
    draft.type !== initial.type ||
    draft.body !== initial.body;

  return (
    <>
      <PageHeader
        title={title}
        eyebrow={eyebrow}
        description={description}
        actions={
          dirty ? (
            <ConfirmDialog
              triggerLabel="Cancel"
              title="Discard preview changes?"
              confirmLabel="Discard changes"
              onConfirm={() => router.push(back)}
            >
              Your draft edits will be lost when you leave this editor.
            </ConfirmDialog>
          ) : (
            <RouteLink href={back} className={buttonClass("outline")}>
              Cancel
            </RouteLink>
          )
        }
      />
      <div className="mt-6 space-y-5 rounded-xl border border-border bg-card p-4 sm:p-6">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold">Title</span>
          <input
            value={draft.title}
            onChange={(event) =>
              setDraft({ ...draft, title: event.target.value })
            }
            placeholder="Give this note a title"
            className={fieldClass}
          />
        </label>
        <label className="block sm:max-w-xs">
          <span className="mb-2 block text-sm font-semibold">Note type</span>
          <select
            value={draft.type}
            onChange={(event) =>
              setDraft({ ...draft, type: event.target.value })
            }
            className={fieldClass}
          >
            {Object.entries(noteTypes).map(([id, label]) => (
              <option value={id} key={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div>
          <label
            htmlFor="note-body"
            className="mb-2 block text-sm font-semibold"
          >
            Note
          </label>
          <div className="rounded-lg border border-border">
            <div
              role="group"
              aria-label="Formatting preview"
              className="flex flex-wrap gap-0.5 rounded-t-lg border-b border-border bg-muted p-1"
            >
              {tools.map(({ label, icon: Icon }) => (
                <Button
                  key={label}
                  disabled
                  intent="quiet"
                  aria-label={label}
                  title={label}
                  className="min-h-9 w-9 px-0 text-muted-foreground"
                >
                  <Icon aria-hidden="true" className="size-4" />
                </Button>
              ))}
            </div>
            <textarea
              id="note-body"
              rows={10}
              className="block min-h-40 w-full resize-y rounded-b-lg p-3 text-base leading-relaxed placeholder:text-muted-foreground"
              value={draft.body}
              onChange={(event) =>
                setDraft({ ...draft, body: event.target.value })
              }
              placeholder="Start with something you want to remember…"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p
            id="editor-capabilities"
            className="max-w-prose text-sm text-muted-foreground"
          >
            Formatting and saving are unavailable in this preview.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button disabled aria-describedby="editor-capabilities">
              Save note
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
