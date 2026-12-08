const privateImagePath =
  /^[0-9a-f-]{36}\/(tour-covers|note-images)\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

export function privateImageUrl(owner: string, path: string | null) {
  if (path?.startsWith(owner + "/") && privateImagePath.test(path)) {
    return "/media/" + path;
  }
}
