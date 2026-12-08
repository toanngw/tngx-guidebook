import "server-only";
import { coverLimit } from "./schema";

export async function inspectCover(file: File) {
  if (file.size > coverLimit || !file.size) return null;
  const header = Buffer.from(await file.slice(0, 16).arrayBuffer());
  const matches = (type: string) =>
    !file.type ||
    file.type === "application/octet-stream" ||
    file.type === type;

  if (
    matches("image/jpeg") &&
    header.subarray(0, 3).equals(Buffer.from([255, 216, 255]))
  ) {
    return { extension: "jpg", contentType: "image/jpeg" };
  }
  if (
    matches("image/png") &&
    header.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) {
    return { extension: "png", contentType: "image/png" };
  }
  if (
    matches("image/webp") &&
    header.toString("ascii", 0, 4) === "RIFF" &&
    header.toString("ascii", 8, 12) === "WEBP" &&
    ["VP8 ", "VP8L", "VP8X"].includes(header.toString("ascii", 12, 16))
  ) {
    return { extension: "webp", contentType: "image/webp" };
  }
  return null;
}
