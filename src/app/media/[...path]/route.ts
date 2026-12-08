import { images } from "@/features/management/data";
import { privateImageUrl } from "@/lib/supabase/image-path";
import { createServerSupabase } from "@/lib/supabase/server";

const headers = {
  "Cache-Control": "private, no-store",
  "CDN-Cache-Control": "no-store",
  "Vercel-CDN-Cache-Control": "no-store",
  "Cross-Origin-Resource-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
  Vary: "Cookie",
};

export async function GET(
  request: Request,
  { params }: RouteContext<"/media/[...path]">,
) {
  const missing = () => new Response(null, { status: 404, headers });
  const db = await createServerSupabase();
  const claims = await db?.auth.getClaims();
  const owner = claims?.data?.claims.sub;
  const path = (await params).path.join("/");
  if (!db || claims?.error || !owner || !privateImageUrl(owner, path)) {
    return missing();
  }

  const result = await db.storage
    .from(images)
    .download(path, {}, { cache: "no-store", signal: request.signal })
    .catch(() => null);
  if (!result?.data) return missing();
  const { data } = result;

  const type = path.endsWith(".png")
    ? "image/png"
    : path.endsWith(".webp")
      ? "image/webp"
      : "image/jpeg";
  if (data.type !== type) return missing();
  return new Response(data, {
    headers: { ...headers, "Content-Type": type },
  });
}
