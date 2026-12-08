import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { testEnvironment } from "./harness.mjs";

const root = process.cwd();
const app = mkdtempSync(join(tmpdir(), "guidebook-browser-"));
const env = { ...testEnvironment(), GUIDEBOOK_TEST_BUILD_ROOT: app };
try {
  for (const file of [
    "src",
    "public",
    "package.json",
    "package-lock.json",
    "next.config.ts",
    "postcss.config.mjs",
    "tsconfig.json",
  ]) {
    cpSync(join(root, file), join(app, file), { recursive: true });
  }
  symlinkSync(join(root, "node_modules"), join(app, "node_modules"), "dir");
  const build = spawnSync(
    process.execPath,
    [join(app, "node_modules/next/dist/bin/next"), "build", "--webpack"],
    { cwd: app, env, stdio: "inherit" },
  );
  if (build.status !== 0) throw Error("Isolated production build failed");
  const buildOutput = join(app, ".next");
  const routes = readFileSync(
    join(buildOutput, "server", "app-paths-manifest.json"),
    "utf8",
  );
  if (routes.includes("/preview-images/"))
    throw Error("Preview route is in the production manifest");
  const forbidden = [
    [
      "preview records",
      /mekong-full-day|A narrow Mekong Delta canal framed by nipa palms/,
    ],
    ["mock credentials", /guide-test@example\.test|local-test-passphrase/],
    [
      "privileged or test environment variable",
      /SUPABASE_SERVICE_ROLE_KEY|TEST_USER_A_PASSWORD/,
    ],
    ["local environment file reference", /\.env\.test\.local/],
  ];
  for (const directory of ["server", "static"]) {
    const root = join(buildOutput, directory);
    for (const file of readdirSync(root, { recursive: true })) {
      if (!/\.(?:js|json|html|rsc)$/.test(file)) continue;
      const body = readFileSync(join(root, file), "utf8");
      for (const [label, pattern] of forbidden)
        if (pattern.test(body))
          throw Error(label + " was found in production output");
      if (/cover[s]?[\\/](?:full-day|half-day|cycling)\.webp/.test(body))
        throw Error("Preview image is traced in production output");
    }
  }
  console.log(
    "PASS production artifacts exclude preview routes, fixture records and test credentials",
  );

  const suites = process.argv.slice(2);
  for (const name of suites.length
    ? suites
    : ["auth", "management", "notes", "accessibility"]) {
    if (!["auth", "management", "notes", "accessibility"].includes(name))
      throw Error("Unknown browser suite: " + name);
    const test = spawnSync(
      process.execPath,
      [resolve(import.meta.dirname, name + ".mjs")],
      { cwd: root, env, stdio: "inherit" },
    );
    if (test.status !== 0) throw Error("Browser suite failed: " + name);
  }
} finally {
  rmSync(app, { recursive: true, force: true });
}
