import { createServer } from "node:http";
import {
  createSign,
  createVerify,
  generateKeyPairSync,
  randomUUID,
} from "node:crypto";
const { publicKey, privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
});
const kid = "local-auth-test";
const jwk = {
  ...publicKey.export({ format: "jwk" }),
  kid,
  alg: "RS256",
  use: "sig",
};
const issuer = "http://127.0.0.1:54380/auth/v1";
const user = {
  id: "c0000000-0000-4000-8000-000000000001",
  aud: "authenticated",
  role: "authenticated",
  email: "guide-test@example.test",
  app_metadata: {},
  user_metadata: {},
  created_at: new Date().toISOString(),
};
const refreshTokens = new Map();
const stats = { passwordAttempts: 0, refreshes: 0, logouts: 0 };
const encode = (value) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");
const now = () => Math.floor(Date.now() / 1000);
let expireNextSession = false;
function session() {
  const expiration = now() + (expireNextSession ? -5 : 3600);
  expireNextSession = false;
  const data = [
    encode({ typ: "JWT", alg: "RS256", kid }),
    encode({
      iss: issuer,
      sub: user.id,
      aud: user.aud,
      role: user.role,
      iat: now(),
      exp: expiration,
    }),
  ].join(".");
  const signature = createSign("RSA-SHA256")
    .update(data)
    .sign(privateKey, "base64url");
  const refresh_token = randomUUID();
  refreshTokens.set(refresh_token, { replacement: null, reusableUntil: 0 });
  return {
    access_token: data + "." + signature,
    refresh_token,
    expires_at: expiration,
    expires_in: 3600,
    token_type: "bearer",
    user,
  };
}
function valid(req) {
  const token = req.headers.authorization?.replace(/^Bearer /, "") ?? "";
  const [header, body, signature] = token.split(".");
  return Boolean(
    signature &&
    createVerify("RSA-SHA256")
      .update(header + "." + body)
      .verify(publicKey, signature, "base64url"),
  );
}
const tables = Object.fromEntries(
  ["tours", "stops", "tour_stops", "notes"].map((t) => [t, []]),
);
const files = new Map();
let rejectNoteWrite = false;
let rejectCoverUpdate = false;
let rejectCoverUpload = false;
let delayNextUpload = false;
async function bodyOf(req) {
  const parts = [];
  for await (const part of req) parts.push(part);
  return Buffer.concat(parts);
}
function noteCount(id) {
  return [{ count: tables.notes.filter((n) => n.stop_id === id).length }];
}
function find(table, id) {
  return tables[table].find((row) => row.id === id);
}
function project(table, row, select) {
  if (table === "tours" && select.includes("tour_stops("))
    return {
      ...row,
      tour_stops: tables.tour_stops
        .filter((l) => l.tour_id === row.id)
        .map((l) => ({ ...l, stops: { notes: noteCount(l.stop_id) } })),
    };
  if (table === "stops" && select.includes("tour_stops(count)"))
    return {
      ...row,
      tour_stops: [
        { count: tables.tour_stops.filter((l) => l.stop_id === row.id).length },
      ],
      notes: noteCount(row.id),
    };
  if (
    table === "tour_stops" &&
    select.includes("stops!tour_stops_stop_id_owner_id_fkey")
  )
    return {
      ...row,
      stops: { ...find("stops", row.stop_id), notes: noteCount(row.stop_id) },
    };
  if (
    table === "tour_stops" &&
    select.includes("tours!tour_stops_tour_id_owner_id_fkey")
  )
    return { ...row, tours: find("tours", row.tour_id) };
  return row;
}
const server = createServer(async (req, res) => {
  const url = new URL(req.url, issuer);
  const send = (status, payload) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(payload));
  };
  if (url.pathname === "/expire-next-session") {
    expireNextSession = true;
    return send(200, {});
  }
  if (url.pathname === "/delay-next-upload") {
    delayNextUpload = true;
    return send(200, {});
  }
  if (url.pathname === "/remove-test-staging" && req.method === "POST") {
    for (const path of JSON.parse(await bodyOf(req)))
      if (path.startsWith(user.id + "/note-staging/")) files.delete(path);
    return send(200, {});
  }
  if (url.pathname === "/stats") return send(200, stats);
  if (url.pathname === "/auth/v1/.well-known/jwks.json")
    return send(200, { keys: [jwk] });
  if (url.pathname === "/auth/v1/user")
    return valid(req)
      ? send(200, user)
      : send(401, { code: "bad_jwt", message: "Invalid JWT" });
  if (req.method === "POST" && url.pathname === "/auth/v1/token") {
    let body = "";
    for await (const chunk of req) body += chunk;
    const input = JSON.parse(body);
    if (url.searchParams.get("grant_type") === "password") {
      stats.passwordAttempts++;
      return input.email === user.email &&
        input.password === "local-test-passphrase"
        ? send(200, session())
        : send(400, {
            code: "invalid_credentials",
            msg: "Invalid login credentials",
          });
    }
    if (url.searchParams.get("grant_type") === "refresh_token") {
      const token = refreshTokens.get(input.refresh_token);
      if (token && !token.replacement) {
        stats.refreshes++;
        token.replacement = session();
        token.reusableUntil = now() + 10;
        return send(200, token.replacement);
      }
      if (token?.replacement && now() <= token.reusableUntil) {
        return send(200, token.replacement);
      }
    }
    return send(400, {
      code: "refresh_token_not_found",
      msg: "Refresh token missing",
    });
  }
  if (
    req.method === "POST" &&
    url.pathname === "/auth/v1/logout" &&
    valid(req)
  ) {
    stats.logouts++;
    res.writeHead(204);
    return res.end();
  }
  if (url.pathname === "/fail-note-write") {
    rejectNoteWrite = true;
    return send(200, {});
  }
  if (url.pathname === "/seed-shared") {
    const owner_id = user.id,
      stop = randomUUID(),
      orphan = randomUUID(),
      stamp = new Date().toISOString();
    tables.stops.push({
      id: stop,
      owner_id,
      title: "Vườn dừa Bến Tre",
      description: "A shared stop on two itineraries.",
      created_at: stamp,
      updated_at: stamp,
    });
    tables.stops.push({
      id: orphan,
      owner_id,
      title: "Unassigned stop",
      created_at: stamp,
      updated_at: stamp,
    });
    const tours = ["River morning", "Village half day"].map((title) => ({
      id: randomUUID(),
      owner_id,
      title,
      duration_label: "Half day",
      cover_path: null,
      created_at: stamp,
      updated_at: stamp,
    }));
    tables.tours.push(...tours);
    for (const { id } of tours)
      tables.tour_stops.push({
        owner_id,
        tour_id: id,
        stop_id: stop,
        sort_order: 0,
        created_at: stamp,
        updated_at: stamp,
      });
    return send(200, { stop, orphan, tours });
  }
  if (url.pathname === "/seed-foreign") {
    const owner_id = "88000000-0000-4000-8000-000000000001";
    const stop = randomUUID(),
      note = randomUUID(),
      stamp = new Date().toISOString();
    tables.stops.push({
      id: stop,
      owner_id,
      title: "Other account stop",
      created_at: stamp,
      updated_at: stamp,
    });
    tables.notes.push({
      id: note,
      stop_id: stop,
      owner_id,
      title: "Other account note",
      type: "general",
      content: { type: "doc", content: [] },
      content_text: "",
      created_at: stamp,
      updated_at: stamp,
    });
    return send(200, { stop, note });
  }
  if (url.pathname === "/seed-legacy-reference") {
    const source = tables.notes.find(
      (n) => n.id === url.searchParams.get("source"),
    );
    if (!source) return send(404, { message: "Missing source" });
    const id = randomUUID();
    tables.notes.push({
      ...source,
      id,
      stop_id: url.searchParams.get("stop"),
      title: "Legacy shared image",
    });
    return send(200, { id });
  }
  if (url.pathname === "/state")
    return send(200, {
      tables,
      files: [...files.keys()],
      media: [...files.entries()].map(([path, file]) => ({
        path,
        size: file.body.length,
        type: file.type,
      })),
    });
  if (url.pathname === "/fail-cover-upload") {
    rejectCoverUpload = true;
    return send(200, {});
  }
  if (url.pathname === "/fail-cover-update") {
    rejectCoverUpdate = true;
    return send(200, {});
  }
  if (url.pathname.startsWith("/rest/v1/")) {
    if (!valid(req))
      return send(401, { code: "42501", message: "Unauthorized" });
    const name = url.pathname.split("/")[3];
    if (name === "rpc") {
      const x = JSON.parse(await bodyOf(req));
      const peers = tables.tour_stops
        .filter((l) => l.tour_id === x.p_tour_id)
        .sort((a, b) => a.sort_order - b.sort_order);
      const i = peers.findIndex(
        (l) =>
          l.stop_id === x.p_left_stop_id && l.sort_order === x.p_left_position,
      );
      if (
        i < 0 ||
        peers[i + 1]?.stop_id !== x.p_right_stop_id ||
        peers[i + 1].sort_order !== x.p_right_position
      )
        return send(200, false);
      [peers[i].sort_order, peers[i + 1].sort_order] = [
        peers[i + 1].sort_order,
        peers[i].sort_order,
      ];
      return send(200, true);
    }
    const source = tables[name];
    if (!source) return send(404, { message: "Unsupported table" });
    if (
      name === "notes" &&
      rejectNoteWrite &&
      ["POST", "PATCH"].includes(req.method)
    ) {
      rejectNoteWrite = false;
      await bodyOf(req);
      return send(409, {
        code: "23514",
        message: "Synthetic failed note save",
      });
    }
    let matches = source.filter(
      (row) =>
        row.owner_id === user.id &&
        [...url.searchParams].every(
          ([k, v]) => !v.startsWith("eq.") || String(row[k]) === v.slice(3),
        ),
    );
    const order = url.searchParams.get("order")?.split(",") ?? [];
    if (order.length)
      matches.sort((a, b) => {
        for (const item of order) {
          const [key, dir] = item.split(".");
          const sign = dir === "desc" ? -1 : 1;
          if (a[key] < b[key]) return -sign;
          if (a[key] > b[key]) return sign;
        }
        return 0;
      });
    const limit = url.searchParams.get("limit");
    if (limit) matches = matches.slice(0, +limit);
    const select = url.searchParams.get("select") ?? "";
    const representation = req.headers.prefer?.includes(
      "return=representation",
    );
    const one = req.headers.accept?.includes("vnd.pgrst.object");
    const output = (rows) => send(200, one ? (rows[0] ?? null) : rows);
    const stamp = () => new Date().toISOString();
    if (req.method === "HEAD") {
      res.writeHead(200, { "content-range": "*/" + matches.length });
      return res.end();
    }
    if (req.method === "GET")
      return output(matches.map((row) => project(name, row, select)));
    if (req.method === "POST") {
      const data = JSON.parse(await bodyOf(req));
      if (name === "tour_stops") {
        if (!find("stops", data.stop_id) || !find("tours", data.tour_id))
          return send(409, { code: "23503", message: "Foreign key" });
        if (
          source.some(
            (l) =>
              l.tour_id === data.tour_id &&
              (l.stop_id === data.stop_id || l.sort_order === data.sort_order),
          )
        )
          return send(409, { code: "23505", message: "Duplicate" });
      }
      const row = {
        id: randomUUID(),
        owner_id: user.id,
        created_at: stamp(),
        updated_at: stamp(),
        ...data,
      };
      source.push(row);
      if (representation) return output([row]);
    }
    if (req.method === "PATCH") {
      const data = JSON.parse(await bodyOf(req));
      if (name === "tours" && rejectCoverUpdate) {
        rejectCoverUpdate = false;
        return send(409, { code: "23514", message: "Synthetic write failure" });
      }
      for (const row of matches)
        Object.assign(row, data, { updated_at: stamp() });
      if (representation) return output(matches);
    }
    if (req.method === "DELETE") {
      if (
        name === "stops" &&
        matches.some((row) =>
          tables.tour_stops.some((l) => l.stop_id === row.id),
        )
      )
        return send(409, { code: "23503", message: "Attached stop" });
      tables[name] = source.filter((row) => !matches.includes(row));
      if (name === "stops")
        tables.notes = tables.notes.filter(
          (n) => !matches.some((row) => row.id === n.stop_id),
        );
      if (name === "tours")
        tables.tour_stops = tables.tour_stops.filter(
          (l) => !matches.some((row) => row.id === l.tour_id),
        );
      if (representation) return output(matches);
    }
    res.writeHead(204);
    return res.end();
  }
  if (url.pathname.startsWith("/storage/v1/object/")) {
    const rest = url.pathname.slice("/storage/v1/object/".length);
    if (!valid(req)) return send(403, { message: "Unauthorized" });
    if (req.method === "GET" && rest.startsWith("handbook-images/")) {
      const path = rest.slice("handbook-images/".length);
      const image = path.startsWith(user.id + "/") && files.get(path);
      if (!image) return send(404, { message: "Missing" });
      res.writeHead(200, {
        "content-type": image.type,
        "cache-control": "public, max-age=3600",
      });
      return res.end(image.body);
    }
    if (req.method === "POST" && rest === "copy") {
      const { sourceKey, destinationKey } = JSON.parse(await bodyOf(req));
      if (!files.has(sourceKey) || !destinationKey.startsWith(user.id + "/"))
        return send(404, { message: "Unavailable" });
      files.set(destinationKey, files.get(sourceKey));
      return send(200, { Key: "handbook-images/" + destinationKey });
    }
    if (req.method === "POST" && rest.startsWith("handbook-images/")) {
      const key = rest.slice("handbook-images/".length),
        raw = await bodyOf(req);
      if (!key.startsWith(user.id + "/"))
        return send(403, { message: "Owner required" });
      if (rejectCoverUpload) {
        rejectCoverUpload = false;
        return send(503, { message: "Synthetic failed upload" });
      }
      const request = new Request("http://127.0.0.1", {
        method: "POST",
        headers: { "content-type": req.headers["content-type"] },
        body: raw,
      });
      const form = await request.formData();
      const file = [...form.values()].find((value) => value instanceof File);
      if (!file) return send(400, { message: "Missing file" });
      if (delayNextUpload) {
        delayNextUpload = false;
        await new Promise((resolve) => setTimeout(resolve, 31_000));
      }
      files.set(key, {
        body: Buffer.from(await file.arrayBuffer()),
        type: file.type,
      });
      if (!res.destroyed) return send(200, { Key: "handbook-images/" + key });
      return;
    }
    if (req.method === "DELETE" && rest === "handbook-images") {
      const { prefixes } = JSON.parse(await bodyOf(req));
      for (const key of prefixes)
        if (key.startsWith(user.id + "/")) files.delete(key);
      return send(200, []);
    }
  }
  return send(404, { message: "Unknown test route" });
});
server.listen(54380, "127.0.0.1", () =>
  console.log("Loopback Auth test endpoint ready"),
);
