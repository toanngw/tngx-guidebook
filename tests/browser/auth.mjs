import assert from "node:assert/strict";
import { origin, backend, startHarness, signIn } from "./harness.mjs";

async function test() {
  const harness = await startHarness();
  try {
    const context = await harness.browser.newContext();
    const page = await context.newPage();
    for (const path of ["/account", "/tours/new", "/stops", "/notes/foreign"]) {
      await page.goto(origin + path);
      await page.waitForURL(origin + "/login");
    }
    const login = await page.goto(origin + "/login");
    const headers = login.headers();
    assert.match(headers["cache-control"], /no-store/);
    assert.match(headers["content-security-policy"], /frame-ancestors 'none'/);
    assert.match(headers["content-security-policy"], /object-src 'none'/);
    assert.match(
      headers["content-security-policy"],
      /img-src 'self' blob: data:/,
    );
    assert.equal(headers["x-content-type-options"], "nosniff");
    assert.equal(headers["x-frame-options"], "DENY");
    assert.equal(headers["referrer-policy"], "no-referrer");
    assert.equal(headers["x-powered-by"], undefined);

    const actionResponse = page.waitForResponse(
      (response) =>
        response.request().method() === "POST" &&
        new URL(response.url()).pathname === "/login",
    );
    await signIn(page, "invalid-synthetic-password");
    assert.match((await actionResponse).headers()["cache-control"], /no-store/);
    await page
      .getByText("Check your email and password and try again.")
      .waitFor();
    await fetch(backend + "/expire-next-session");
    await signIn(page);
    await page.waitForURL(origin + "/");
    await page.getByRole("heading", { name: "Your tours" }).waitFor();
    await page.goto(origin + "/account");
    await page.reload();
    await page.getByRole("heading", { name: "Account", exact: true }).waitFor();

    const account = await context.request.get(origin + "/account");
    assert.match(account.headers()["cache-control"], /no-store/);
    assert.equal(account.headers()["cdn-cache-control"], "no-store");
    const rsc = await context.request.get(origin + "/account", {
      headers: { RSC: "1" },
    });
    assert.match(rsc.headers()["content-type"], /text\/x-component/);
    assert.match(rsc.headers()["cache-control"], /no-store/);
    const cookies = (await context.cookies()).filter((cookie) =>
      cookie.name.includes("auth-token"),
    );
    assert.ok(cookies.length);
    for (const cookie of cookies) {
      assert.equal(cookie.path, "/");
      assert.equal(cookie.httpOnly, true);
      assert.equal(cookie.secure, true);
      assert.equal(cookie.sameSite, "Lax");
    }
    assert.equal(
      await page.evaluate(() => document.cookie.includes("auth-token")),
      false,
    );
    const stats = await (await fetch(backend + "/stats")).json();
    assert.ok(stats.refreshes > 0);
    assert.equal(
      (
        await context.request.get(origin + "/preview-images/full-day.webp")
      ).status(),
      404,
    );
    for (const path of [
      "/tours/mekong-full-day",
      "/stops/local-village",
      "/notes/local-gardens-and-coconut-farming",
    ]) {
      assert.equal((await context.request.get(origin + path)).status(), 404);
    }

    const forged = await harness.browser.newContext();
    await forged.addCookies(
      cookies.map((cookie) => ({ ...cookie, value: "invalid-local-cookie" })),
    );
    const other = await forged.newPage();
    await other.goto(origin + "/account");
    await other.waitForURL(origin + "/login");
    await forged.close();

    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await page.waitForURL(origin + "/login");
    assert.equal(
      (await context.cookies()).some((cookie) =>
        cookie.name.includes("auth-token"),
      ),
      false,
    );
    await page.goto(origin + "/account");
    await page.waitForURL(origin + "/login");
    await context.close();
    console.log(
      "PASS Auth redirect, invalid/valid login, refresh, reload, HttpOnly cookies, forged cookie, sign-out, response headers and production preview isolation",
    );
  } finally {
    await harness.close();
  }
}

test().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
