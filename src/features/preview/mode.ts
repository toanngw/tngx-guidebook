export function isPreviewEnabled() {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.GUIDEBOOK_PREVIEW === "1"
  );
}
