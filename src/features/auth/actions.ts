"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import { isPreviewEnabled } from "@/features/preview/mode";

const credentials = z.object({
  email: z.string().trim().max(254).pipe(z.email()),
  password: z.string().min(1).max(1024),
});

export type AuthFeedback = { error?: string };

export async function signIn(
  _state: AuthFeedback,
  formData: FormData,
): Promise<AuthFeedback> {
  if (isPreviewEnabled()) {
    return { error: "Sign-in is unavailable in this UI preview." };
  }
  const input = credentials.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!input.success)
    return { error: "Enter a valid email address and your password." };

  const supabase = await createServerSupabase(true);
  if (!supabase)
    return { error: "Sign-in is unavailable until Supabase is configured." };

  const { error, data } = await supabase.auth.signInWithPassword(input.data);
  if (error?.status === 429)
    return { error: "Too many attempts. Wait a moment and try again." };
  if (
    error?.name === "AuthRetryableFetchError" ||
    (error?.status ?? 0) >= 500
  ) {
    return { error: "The sign-in service is unavailable. Try again shortly." };
  }
  if (error || !data.session)
    return { error: "Check your email and password and try again." };
  redirect("/");
}

export async function signOut(): Promise<AuthFeedback> {
  const supabase = await createServerSupabase(true);
  if (!supabase) redirect("/login");
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims.sub) redirect("/login");

  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) return { error: "Couldn’t sign out. Please try again." };
  redirect("/login");
}
