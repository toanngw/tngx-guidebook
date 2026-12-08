import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { origin, backend, startHarness, signIn } from "./harness.mjs";

const viewports = [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

async function audit(page, label) {
  await page.addScriptTag({
    path: fileURLToPath(import.meta.resolve("axe-core")),
  });
  const results = await page.evaluate(async () => {
    const { violations } = await window.axe.run({
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      },
    });
    return violations.map(({ id, nodes }) => [
      id,
      nodes.map((node) => node.target),
    ]);
  });
  assert.deepEqual(results, [], label + " accessibility violations");
}

async function test() {
  const harness = await startHarness();
  try {
    const { stop, tours } = await (
      await fetch(backend + "/seed-shared")
    ).json();
    const context = await harness.browser.newContext();
    const page = await context.newPage();
    await page.goto(origin + "/login");
    await audit(page, "Login");
    await signIn(page);
    await page.waitForURL(origin + "/");
    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      await page.goto(origin + "/tours/" + tours[0].id);
      await page
        .getByRole("heading", { name: "Itinerary", exact: true })
        .waitFor();
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      );
      const nav = page.getByRole("navigation", {
        name: viewport.width < 768 ? "Mobile primary" : "Primary",
        exact: true,
      });
      await nav.waitFor();
      if (viewport.width < 768) {
        assert.ok(
          await nav
            .getByRole("link", { name: "Explore" })
            .evaluate((el) => el.getBoundingClientRect().height >= 44),
        );
      }
      await audit(page, "Itinerary " + viewport.width);

      await page.goto(origin + "/stops/" + stop + "/notes/new");
      await page.getByRole("textbox", { name: "Note body" }).waitFor();
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      );
      await audit(page, "Editor " + viewport.width);

      const insertImage = page.getByRole("button", {
        name: "Insert image",
        exact: true,
      });
      await insertImage.focus();
      await page.keyboard.press("Enter");
      const dialog = page.getByRole("dialog", { name: "Insert image" });
      await dialog.waitFor();
      assert.equal(
        await page.evaluate(() => document.activeElement?.getAttribute("name")),
        "image",
      );
      await audit(page, "Image dialog " + viewport.width);
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      assert.equal(
        await insertImage.evaluate((el) => el === document.activeElement),
        true,
      );

      await page
        .getByRole("textbox", { name: "Title", exact: true })
        .fill("Unsaved synthetic draft");
      await page.getByRole("button", { name: "Cancel", exact: true }).click();
      const discard = page.getByRole("dialog", {
        name: "Discard unsaved changes?",
      });
      await discard.waitFor();
      assert.equal(
        await page.evaluate(() => document.activeElement?.textContent),
        "Keep editing",
      );
      await audit(page, "Discard dialog " + viewport.width);
      await discard
        .getByRole("button", { name: "Discard changes", exact: true })
        .click();
      await page.waitForURL((url) => url.pathname === "/stops/" + stop);
      console.log(
        viewport.width +
          " × " +
          viewport.height +
          ": axe WCAG A/AA, keyboard focus, navigation and overflow passed",
      );
    }

    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    for (const [label, path] of [
      ["Explore", "/"],
      ["Note editor", "/stops/" + stop + "/notes/new"],
    ]) {
      await page.goto(origin + path, { waitUntil: "networkidle" });
      const bytes = await page.evaluate(() =>
        performance
          .getEntriesByType("resource")
          .filter(
            (resource) =>
              resource.name.includes("/_next/static/") &&
              new URL(resource.name).pathname.endsWith(".js"),
          )
          .reduce((total, resource) => total + resource.encodedBodySize, 0),
      );
      assert.ok(bytes > 0);
      console.log(
        label +
          ": " +
          bytes +
          " encoded JavaScript bytes in the loopback production build",
      );
    }
    await context.close();
  } finally {
    await harness.close();
  }
}

test().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
