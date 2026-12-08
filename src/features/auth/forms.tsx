"use client";

import { useActionState } from "react";
import { Button, fieldClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { signIn, signOut } from "./actions";

export function SignInForm({
  preview,
  configured,
}: {
  preview: boolean;
  configured: boolean;
}) {
  const [state, action, pending] = useActionState(signIn, {});
  const unavailable = preview || !configured;
  const fieldStyle = cn(
    fieldClass,
    unavailable && "bg-muted placeholder:text-foreground/70",
  );
  return (
    <form action={action} className="mt-6 space-y-4">
      <label className="block">
        <span className="mb-2 block text-sm font-semibold">Email</span>
        <input
          type="email"
          name="email"
          autoComplete="username"
          placeholder="you@example.com"
          required
          maxLength={254}
          readOnly={unavailable}
          className={fieldStyle}
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-semibold">Password</span>
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="Password"
          required
          maxLength={1024}
          readOnly={unavailable}
          className={fieldStyle}
        />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button
        type={unavailable ? "button" : "submit"}
        disabled={unavailable || pending}
        className="mt-1 w-full"
      >
        {pending ? "Signing in…" : "Sign in"}
      </Button>
      {unavailable && (
        <p className="text-sm leading-relaxed text-muted-foreground">
          {preview
            ? "Sign-in is unavailable in this UI preview."
            : "Sign-in is unavailable until Supabase is configured."}
        </p>
      )}
    </form>
  );
}

export function SignOutForm() {
  const [state, action, pending] = useActionState(signOut, {});
  return (
    <form action={action} className="mt-6">
      {state.error && (
        <p role="alert" className="mb-3 text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Signing out…" : "Sign out"}
      </Button>
    </form>
  );
}
