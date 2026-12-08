const imageWriteDeadlineMs = 30_000;
const otherStorageDeadlineMs = 10_000;

export function storageFetch(projectUrl: string): typeof fetch {
  const origin = new URL(projectUrl).origin;
  return (input, init) => {
    const request = input instanceof Request ? input : undefined;
    const url = new URL(request?.url ?? String(input));
    if (url.origin !== origin || !url.pathname.startsWith("/storage/v1/")) {
      return fetch(input, { ...init, cache: "no-store" });
    }

    const method = (init?.method ?? request?.method ?? "GET").toUpperCase();
    const imageWrite =
      (method === "POST" || method === "PUT") &&
      (url.pathname.startsWith("/storage/v1/object/handbook-images/") ||
        url.pathname === "/storage/v1/object/copy");
    const deadline = AbortSignal.timeout(
      imageWrite ? imageWriteDeadlineMs : otherStorageDeadlineMs,
    );
    const upstream = init?.signal ?? request?.signal;
    return fetch(input, {
      ...init,
      cache: "no-store",
      signal: upstream ? AbortSignal.any([upstream, deadline]) : deadline,
    });
  };
}

export function storageWriteUncertain(error: unknown) {
  if (!error || typeof error !== "object") return false;
  if ("originalError" in error) return true;
  const code = "statusCode" in error ? Number(error.statusCode) : 0;
  const status = "status" in error ? Number(error.status) : 0;
  return code === 408 || code >= 500 || status === 408 || status >= 500;
}
