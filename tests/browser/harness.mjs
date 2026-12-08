import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { chromium } from "playwright";

const origin = "http://127.0.0.1:33276";
const backend = "http://127.0.0.1:54380";
const publishableKey = "sb_publishable_local_regression";
const credentials = {
  email: "guide-test@example.test",
  password: "local-test-passphrase",
};

function testEnvironment() {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) =>
        !/^(?:TEST_USER_|SUPABASE_|NEXT_PUBLIC_SUPABASE_|GUIDEBOOK_PREVIEW$)/.test(
          key,
        ),
    ),
  );
  return {
    ...env,
    GUIDEBOOK_PREVIEW: "1",
    NEXT_PUBLIC_SUPABASE_URL: backend,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey,
  };
}

async function ready(address) {
  for (let index = 0; index < 100; index++) {
    try {
      if ((await fetch(address)).ok) return;
    } catch {
      // The loopback process may still be binding.
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw Error("Loopback test server did not start");
}

async function startHarness() {
  const app = process.env.GUIDEBOOK_TEST_BUILD_ROOT;
  if (!app)
    throw Error("Run npm run test:browser to create the isolated build");
  const children = [];
  const launch = (args, cwd) => {
    const child = spawn(process.execPath, args, {
      cwd,
      env: testEnvironment(),
      stdio: "inherit",
    });
    children.push(child);
  };

  let browser;
  const close = async () => {
    try {
      await browser?.close();
    } finally {
      await Promise.all(
        children.map((child) => {
          if (child.exitCode !== null || child.signalCode !== null) return;
          const exited = new Promise((resolve) => child.once("exit", resolve));
          child.kill();
          return exited;
        }),
      );
    }
  };
  try {
    launch([resolve(import.meta.dirname, "mock-supabase.mjs")], process.cwd());
    launch(
      [
        resolve(app, "node_modules/next/dist/bin/next"),
        "start",
        "--hostname",
        "127.0.0.1",
        "--port",
        "33276",
      ],
      app,
    );
    await Promise.all([ready(backend + "/state"), ready(origin + "/login")]);
    const channel = process.env.GUIDEBOOK_TEST_BROWSER_CHANNEL;
    browser = await chromium.launch(channel ? { channel } : {});
    return { browser, close };
  } catch (error) {
    await close();
    throw error;
  }
}

async function signIn(page, password = credentials.password) {
  await page.getByLabel("Email").fill(credentials.email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

export { origin, backend, startHarness, testEnvironment, signIn };
