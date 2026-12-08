import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function buttonClass(
  intent: "primary" | "outline" | "quiet" = "primary",
  className?: string,
) {
  return cn(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-50",
    intent === "primary" &&
      "bg-primary text-primary-foreground enabled:hover:bg-primary/85",
    intent === "outline" && "border border-border bg-card hover:bg-muted",
    intent === "quiet" && "text-accent-foreground hover:bg-accent",
    className,
  );
}

export function Button({
  intent,
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & {
  intent?: Parameters<typeof buttonClass>[0];
}) {
  return (
    <button type={type} className={buttonClass(intent, className)} {...props} />
  );
}

export const fieldClass =
  "w-full rounded-lg border border-border bg-card px-3 py-2.5 text-base placeholder:text-muted-foreground disabled:bg-muted disabled:text-muted-foreground";
