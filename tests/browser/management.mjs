import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { origin, backend, startHarness, signIn } from "./harness.mjs";
import { nearLimitPng } from "./near-limit-png.mjs";
const image = "src/features/preview/covers/full-day.webp",
  replacement = {
    name: "replacement.webp",
    mimeType: "image/webp",
    buffer: readFileSync("src/features/preview/covers/half-day.webp"),
  };
let harness,
  debugPage,
  step = "setup";
(async () => {
  harness = await startHarness();
  const { browser } = harness;
  const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    }),
    page = await ctx.newPage();
  debugPage = page;
  page.setDefaultTimeout(10000);
  page.on("pageerror", (e) => console.error("Browser error", e.message));
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const link = (name) => page.getByRole("link", { name, exact: true }).click();
  const heading = (name) =>
    page.getByRole("heading", { name, exact: true }).waitFor();
  const state = async () => await (await fetch(backend + "/state")).json();
  const dialog = async (name, approve) => {
    await click(name);
    const active = page.getByRole("dialog");
    await active.waitFor();
    assert.equal(
      await page.evaluate(() => document.activeElement.textContent.trim()),
      "Cancel",
    );
    await active
      .getByRole("button", { name: approve ? name : "Cancel", exact: true })
      .click();
  };
  async function newTour(title, withCover) {
    await page.goto(origin + "/tours/new");
    await page.getByLabel("Title").fill(title);
    await page.getByLabel("Duration").fill("Half day");
    await page
      .getByLabel("Description")
      .fill("A quiet morning on the water with time to explore the village.");
    if (withCover)
      await page
        .getByLabel("Choose a cover")
        .setInputFiles(typeof withCover === "object" ? withCover : image);
    const actionResponse = page.waitForResponse(
      (response) =>
        response.request().method() === "POST" &&
        new URL(response.url()).pathname === "/tours/new",
    );
    await click("Create tour");
    assert.match((await actionResponse).headers()["cache-control"], /no-store/);
    await heading(title);
    return page.url().split("?")[0];
  }
  async function addNew(title) {
    await link("Create a new stop");
    await page.getByLabel("Title").fill(title);
    await page
      .getByLabel("Description")
      .fill("A shaded place to pause and talk with local hosts.");
    await click("Create stop");
    await page.getByText("Stop created and added to the itinerary.").waitFor();
  }
  const capture = async (name, width) => {
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
      name + " overflow " + width,
    );
    assert.equal(await page.getByRole("main").count(), 1);
  };
  step = "anonymous routes";
  for (const path of ["/", "/stops", "/tours/new", "/stops/new"]) {
    await page.goto(origin + path);
    await page.waitForURL(origin + "/login");
  }
  step = "sign-in";
  await signIn(page);
  await heading("Your tours");
  await heading("No tours yet");
  step = "bad input";
  await link("New tour");
  await page.getByLabel("Title").fill("   ");
  await click("Create tour");
  await page.getByRole("alert").waitFor();
  await page.goto(origin + "/tours/new");
  await page.getByLabel("Title").fill("Bad cover");
  await page.getByLabel("Choose a cover").setInputFiles({
    name: "spoof.png",
    mimeType: "image/png",
    buffer: Buffer.from("<svg/>"),
  });
  await click("Create tour");
  await page
    .getByText("Choose a valid JPEG, PNG or WebP image up to 3 MiB.")
    .waitFor();
  assert.equal((await state()).tables.tours.length, 0);
  await page.goto(origin + "/tours/new");
  await page.getByLabel("Title").fill("Oversized cover");
  await page.getByLabel("Choose a cover").setInputFiles({
    name: "too-big.png",
    mimeType: "image/png",
    buffer: Buffer.alloc(3 * 1024 * 1024 + 1),
  });
  assert.equal(
    await page
      .locator("input[name=cover]")
      .evaluate((e) => e.validity.customError),
    true,
  );
  await page
    .locator("input[name=cover]")
    .evaluate((e) => e.setCustomValidity(""));
  await click("Create tour");
  await page
    .getByText("Choose a valid JPEG, PNG or WebP image up to 3 MiB.")
    .waitFor();
  assert.equal((await state()).tables.tours.length, 0);
  step = "create tours and cover";
  const first = await newTour("Bến Tre by the water", true);
  assert.equal((await state()).files.length, 1);
  await page.locator("main img").waitFor();
  await page.waitForFunction(
    () => document.querySelector("main img")?.naturalWidth > 0,
  );
  const png = nearLimitPng();
  assert.ok(
    png.length <= 3 * 1024 * 1024 && png.length > 3 * 1024 * 1024 - 16 * 1024,
  );
  const second = await newTour("Village half day", {
    name: "near-limit.png",
    mimeType: "image/png",
    buffer: png,
  });
  await page.locator("main img").evaluate((img) => img.decode());
  assert.ok(
    (await state()).media.some(
      (file) => file.type === "image/png" && file.size === png.length,
    ),
  );
  console.log("Cover PNG accepted and decoded at " + png.length + " bytes");
  step = "create and reuse stops";
  await page.goto(first);
  await addNew("Coconut grove");
  await addNew("Canal landing");
  await page.goto(second);
  await page
    .getByLabel("Existing stop")
    .selectOption({ label: "Coconut grove" });
  await click("Add stop");
  await page.getByText("Stop added to itinerary.").waitFor();
  assert.equal(
    await page
      .locator("select[name=stop] option")
      .getByText("Coconut grove")
      .count(),
    0,
  );
  await page.getByRole("link").filter({ hasText: "Coconut grove" }).click();
  await heading("Coconut grove");
  await page.getByText("Used on 2 tours").waitFor();
  await page
    .getByText("Remove this stop from every itinerary before deleting it.")
    .waitFor();
  step = "edit stop";
  const stopUrl = page.url().split("?")[0];
  await link("Edit stop");
  await page.getByLabel("Title").fill("Coconut grove walk");
  await click("Save changes");
  await heading("Coconut grove walk");
  step = "reorder and reload";
  await page.goto(first);
  const stale = await ctx.newPage();
  await stale.goto(first);
  await click("Move Canal landing up");
  await page.getByText("Itinerary order saved.").waitFor();
  const rows = () =>
    page
      .getByRole("list", { name: "Stops in itinerary order" })
      .getByRole("heading")
      .allTextContents();
  assert.deepEqual(await rows(), ["Canal landing", "Coconut grove walk"]);
  await page.reload();
  assert.deepEqual(await rows(), ["Canal landing", "Coconut grove walk"]);
  await stale
    .getByRole("button", { name: "Move Canal landing up", exact: true })
    .click();
  await stale
    .getByRole("alert")
    .filter({ hasText: "This item changed" })
    .waitFor();
  await stale.close();
  step = "cover upload failure";
  await link("Edit tour");
  const oldPaths = (await state()).files.sort();
  await page.getByLabel("Choose a new cover").setInputFiles(replacement);
  await fetch(backend + "/fail-cover-upload");
  await click("Save changes");
  await page.getByText("The cover upload couldn’t be confirmed.").waitFor();
  assert.deepEqual((await state()).files.sort(), oldPaths);
  step = "cover replacement write failure";
  await page.getByLabel("Choose a new cover").setInputFiles(replacement);
  await fetch(backend + "/fail-cover-update");
  await click("Save changes");
  await page
    .getByRole("alert")
    .filter({ hasText: "The tour couldn’t be saved" })
    .waitFor();
  assert.deepEqual((await state()).files.sort(), oldPaths);
  step = "replace cover and edit";
  await page.getByLabel("Choose a new cover").setInputFiles(replacement);
  await page
    .getByLabel("Description")
    .fill(
      "An easy loop through canals, gardens, and village lanes in Bến Tre.",
    );

  await click("Save changes");
  await page.getByText("Tour saved.").waitFor();
  assert.equal((await state()).files.length, 2);
  step = "capture viewports";
  for (const [w, h] of [
    [360, 800],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(origin);
    await heading("Your tours");
    await capture("explore", w, h);
    await page.goto(first);
    await heading("Bến Tre by the water");
    await capture("itinerary", w, h);
    await page.goto(origin + "/stops");
    await heading("Stop library");
    await capture("stop-library", w, h);
    await page.goto(first + "/edit");
    await heading("Edit tour");
    await capture("edit-tour", w, h);
    console.log(
      w +
        " × " +
        h +
        ": Explore, itinerary, stop library and edit tour rendered without overflow",
    );
  }
  step = "remove cover";
  await page.getByLabel("Remove current cover").check();
  await click("Save changes");
  await page.getByText("Tour saved.").waitFor();
  assert.equal((await state()).files.length, 1);
  step = "detach stop and preserve library entry";
  await page.goto(first);
  const row = page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: "Canal landing" }) });
  await row.getByRole("button", { name: "Remove stop", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Remove stop", exact: true })
    .click();
  await page
    .getByRole("heading", { name: "Canal landing", exact: true })
    .waitFor({ state: "detached" });
  await page.goto(origin + "/stops");
  await page.getByRole("link").filter({ hasText: "Canal landing" }).click();
  await heading("Canal landing");
  step = "delete tours and preserve shared stops";
  await page.goto(first);
  await dialog("Delete tour", false);
  await heading("Bến Tre by the water");
  await dialog("Delete tour", true);
  await page.getByText("Tour deleted.", { exact: true }).waitFor();
  await page.goto(second);
  await page
    .getByRole("heading", { name: "Coconut grove walk", exact: true })
    .waitFor();
  await dialog("Delete tour", true);
  await page.getByText("Tour deleted.", { exact: true }).waitFor();
  assert.equal((await state()).files.length, 0);
  step = "delete stop and unavailable ID";
  await page.goto(stopUrl);
  await heading("Coconut grove walk");
  await dialog("Delete stop", true);
  await page.getByText("Stop deleted.", { exact: true }).waitFor();
  assert.equal((await page.goto(stopUrl)).status(), 404);
  step = "verify signed out";
  await page.goto(origin + "/account");
  await click("Sign out");
  await page.waitForURL(origin + "/login");
  await page.goto(second);
  await page.waitForURL(origin + "/login");
  console.log(
    "Management browser flow passed: Tour/Stop CRUD, shared reuse, reorder and stale rejection, cover failure/replacement/removal, detach, confirmation, and protected routes",
  );
})()
  .catch(async (e) => {
    console.error("FAILED", step, e.message);
    if (debugPage)
      console.error(
        (await debugPage.locator("main").innerText()).slice(0, 1600),
      );
    process.exitCode = 1;
  })
  .finally(() => harness?.close());
