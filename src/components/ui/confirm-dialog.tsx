"use client";

import { useId, useRef, type ReactNode } from "react";
import { Button } from "./button";

export function ConfirmDialog({
  triggerLabel,
  title,
  children,
  confirmLabel,
  onConfirm,
  cancelLabel = "Keep editing",
  disabled = false,
}: {
  triggerLabel: string;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  cancelLabel?: string;
  disabled?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const description = useId();

  return (
    <>
      <Button
        intent="outline"
        disabled={disabled}
        onClick={() => dialog.current?.showModal()}
      >
        {triggerLabel}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={heading}
        aria-describedby={description}
        className="fixed inset-0 m-auto max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-md overflow-auto rounded-2xl border border-border bg-card p-6 text-foreground backdrop:bg-foreground/40"
      >
        <h2 id={heading} className="text-xl font-semibold tracking-tight">
          {title}
        </h2>
        <p
          id={description}
          className="mt-2 text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]"
        >
          {children}
        </p>
        <form method="dialog" className="mt-6 flex flex-wrap justify-end gap-3">
          <Button type="submit" intent="outline" autoFocus>
            {cancelLabel}
          </Button>
          <Button
            onClick={() => {
              dialog.current?.close();
              onConfirm();
            }}
          >
            {confirmLabel}
          </Button>
        </form>
      </dialog>
    </>
  );
}
