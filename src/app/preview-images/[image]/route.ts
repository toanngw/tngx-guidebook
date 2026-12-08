import { isPreviewEnabled } from "@/features/preview/mode";

const files = new Set(["full-day.webp", "half-day.webp", "cycling.webp"]);

export async function GET(
  _request: Request,
  { params }: RouteContext<"/preview-images/[image]">,
) {
  if (!isPreviewEnabled()) {
    return new Response(null, { status: 404 });
  }

  const { image } = await params;
  if (!files.has(image)) return new Response(null, { status: 404 });

  const { readFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const path = join(process.cwd(), "src/features/preview/covers", image);
  const bytes = await readFile(path).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return undefined;
    throw error;
  });

  return bytes
    ? new Response(new Uint8Array(bytes), {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "private, no-store",
        },
      })
    : new Response(null, { status: 404 });
}
