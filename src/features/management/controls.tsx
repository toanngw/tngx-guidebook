"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useActionState, useTransition, useState, type ReactNode } from "react";
import { Button, buttonClass, fieldClass } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { RouteLink } from "@/components/handbook/route-link";
import { Cover } from "@/components/handbook/cover";
import { attachStop, saveStop, saveTour, type Feedback } from "./actions";
import { coverLimit, coverTypes } from "./schema";

function FeedbackMessage({ feedback }: { feedback: Feedback }) {
  return (
    <>
      {feedback.error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {feedback.error}
        </p>
      )}
      {feedback.success && (
        <p role="status" className="mt-3 text-sm text-accent-foreground">
          {feedback.success}
        </p>
      )}
    </>
  );
}

type FormRecord = {
  id: string;
  title: string;
  description: string | null;
  updated_at: string;
  duration_label?: string | null;
  cover_path?: string | null;
};

export function EditForm({
  kind,
  record,
  cancel,
  tourId,
  coverSrc,
}: {
  kind: "tour" | "stop";
  record?: FormRecord;
  cancel: string;
  tourId?: string;
  coverSrc?: string;
}) {
  const [feedback, action, pending] = useActionState(
    kind === "tour" ? saveTour : saveStop,
    {},
  );
  // React resets uncontrolled fields when an action resolves, including validation errors.
  const [title, setTitle] = useState(record?.title ?? "");
  const [description, setDescription] = useState(record?.description ?? "");
  const [duration, setDuration] = useState(record?.duration_label ?? "");
  const [remove, setRemove] = useState(false);
  return (
    <form action={action} className="mt-7 space-y-5">
      <input type="hidden" name="id" value={record?.id ?? ""} />
      <input type="hidden" name="revision" value={record?.updated_at ?? ""} />
      <input type="hidden" name="tourId" value={tourId ?? ""} />
      <label className="block text-sm font-semibold">
        Title
        <input
          className={fieldClass + " mt-2 font-normal"}
          name="title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
          maxLength={200}
        />
      </label>
      <label className="block text-sm font-semibold">
        Description{" "}
        <span className="font-normal text-muted-foreground">(optional)</span>
        <textarea
          className={fieldClass + " mt-2 font-normal"}
          name="description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={5}
          maxLength={4000}
        />
      </label>
      {kind === "tour" && (
        <>
          <label className="block text-sm font-semibold">
            Duration{" "}
            <span className="font-normal text-muted-foreground">
              (optional)
            </span>
            <input
              className={fieldClass + " mt-2 font-normal"}
              name="duration_label"
              value={duration}
              onChange={(event) => setDuration(event.target.value)}
              maxLength={80}
              placeholder="Half day"
            />
          </label>
          <fieldset className="border-t border-border pt-4">
            <legend className="pr-2 text-sm font-semibold">Cover image</legend>
            {coverSrc && (
              <div className="mb-3 max-w-52">
                <Cover cover={{ src: coverSrc, alt: "" }} />
              </div>
            )}
            <label className="block text-sm font-semibold">
              {record ? "Choose a new cover" : "Choose a cover"}
              <input
                className={fieldClass + " mt-2 font-normal"}
                type="file"
                name="cover"
                accept={coverTypes.join(",")}
                aria-describedby="cover-help"
                disabled={remove}
                onChange={({ currentTarget }) => {
                  const file = currentTarget.files?.[0];
                  currentTarget.setCustomValidity(
                    file && (file.size === 0 || file.size > coverLimit)
                      ? "Choose a non-empty image up to 3 MiB."
                      : "",
                  );
                  if (!currentTarget.validity.valid)
                    currentTarget.reportValidity();
                }}
              />
            </label>
            <p id="cover-help" className="mt-2 text-sm text-muted-foreground">
              JPEG, PNG or WebP, up to 3 MiB.
            </p>
            {record?.cover_path && (
              <label className="mt-2 flex min-h-11 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-accent-foreground"
                  name="removeCover"
                  value="yes"
                  checked={remove}
                  onChange={({ currentTarget }) => {
                    const cover =
                      currentTarget.form?.querySelector<HTMLInputElement>(
                        'input[name="cover"]',
                      );
                    cover?.setCustomValidity("");
                    if (cover && currentTarget.checked) cover.value = "";
                    setRemove(currentTarget.checked);
                  }}
                />
                Remove current cover
              </label>
            )}
          </fieldset>
        </>
      )}
      <FeedbackMessage feedback={feedback} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : record ? "Save changes" : `Create ${kind}`}
        </Button>
        <RouteLink href={cancel} className={buttonClass("outline")}>
          Cancel
        </RouteLink>
      </div>
    </form>
  );
}

export function AddExistingStop({
  tour,
  stops,
}: {
  tour: string;
  stops: { id: string; title: string }[];
}) {
  const [feedback, action, pending] = useActionState(attachStop, {});
  return (
    <form action={action}>
      <input type="hidden" name="tour" value={tour} />
      {stops.length ? (
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-0 flex-1 basis-44 text-sm font-semibold">
            Existing stop
            <select
              name="stop"
              required
              defaultValue=""
              className={fieldClass + " mt-2 font-normal"}
            >
              <option value="" disabled>
                Choose a stop
              </option>
              {stops.map((stop) => (
                <option key={stop.id} value={stop.id}>
                  {stop.title}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" disabled={pending}>
            {pending ? "Adding…" : "Add stop"}
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          There are no other stops in your library to add.
        </p>
      )}
      <FeedbackMessage feedback={feedback} />
    </form>
  );
}

export function ConfirmAction({
  action,
  label,
  children,
}: {
  action: () => Promise<Feedback>;
  label: string;
  children: ReactNode;
}) {
  const [pending, start] = useTransition();
  const [feedback, setFeedback] = useState<Feedback>({});
  return (
    <div>
      <ConfirmDialog
        triggerLabel={pending ? "Working…" : label}
        title={label}
        confirmLabel={label}
        cancelLabel="Cancel"
        disabled={pending}
        onConfirm={() => start(async () => setFeedback(await action()))}
      >
        {children}
      </ConfirmDialog>
      <FeedbackMessage feedback={feedback} />
    </div>
  );
}

export function MoveActions({
  title,
  up,
  down,
}: {
  title: string;
  up?: () => Promise<Feedback>;
  down?: () => Promise<Feedback>;
}) {
  const [pending, start] = useTransition();
  const [feedback, setFeedback] = useState<Feedback>({});
  const move = (action?: () => Promise<Feedback>) => {
    if (!action) return;
    setFeedback({});
    start(async () => setFeedback(await action()));
  };
  return (
    <div>
      <div className="flex gap-2">
        <Button
          intent="outline"
          aria-label={`Move ${title} up`}
          className="min-w-11 px-0"
          disabled={pending || !up}
          onClick={() => move(up)}
        >
          <ArrowUp aria-hidden="true" className="size-4" />
        </Button>
        <Button
          intent="outline"
          aria-label={`Move ${title} down`}
          className="min-w-11 px-0"
          disabled={pending || !down}
          onClick={() => move(down)}
        >
          <ArrowDown aria-hidden="true" className="size-4" />
        </Button>
      </div>
      <FeedbackMessage feedback={feedback} />
    </div>
  );
}
