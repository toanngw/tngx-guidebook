import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { origin, backend, startHarness, signIn } from "./harness.mjs";
import { nearLimitPng } from "./near-limit-png.mjs";
const sample = async (name) => ({
  name,
  mimeType: "image/webp",
  buffer: await readFile("src/features/preview/covers/" + name),
});

let harness,
  p,
  stage = "startup";
(async () => {
  harness = await startHarness();
  const { browser } = harness;
  const fixture = await (await fetch(backend + "/seed-shared")).json();
  const foreign = await (await fetch(backend + "/seed-foreign")).json();
  const first = fixture.tours[0].id,
    second = fixture.tours[1].id;
  const stopUrl = (tour) =>
    origin + "/stops/" + fixture.stop + "?tourId=" + tour;
  const newUrl = (tour) =>
    origin + "/stops/" + fixture.stop + "/notes/new?tourId=" + tour;
  const state = async () => await (await fetch(backend + "/state")).json();
  const replace = await sample("half-day.webp");
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  p = await ctx.newPage();
  p.setDefaultTimeout(11000);
  p.on("pageerror", (e) =>
    console.error("PAGE ERROR", e.message.slice(0, 250)),
  );
  const button = (name) => p.getByRole("button", { name, exact: true });
  const link = (name) => p.getByRole("link", { name, exact: true });
  const heading = (name) => p.getByRole("heading", { name, exact: true });
  const body = () => p.getByRole("textbox", { name: "Note body" });
  const click = (name) => button(name).click();
  const title = (value) =>
    p.getByRole("textbox", { name: "Title", exact: true }).fill(value);
  const editorReady = async () => {
    await body().waitFor();
    await body().focus();
  };
  const editorJSON = () => body().evaluate((el) => el.editor.getJSON());
  const addText = async (value) => p.keyboard.insertText(value);
  const at = async (where = "end") =>
    body().evaluate((el, side) => el.editor.commands.focus(side), where);
  const enter = async () => p.keyboard.press("Enter");
  async function openImage() {
    await click("Insert image");
    await p.getByRole("dialog", { name: "Insert image" }).waitFor();
  }
  async function chooseImage(file, alt) {
    await p.getByLabel("Choose an image").setInputFiles(file);
    await p.getByLabel("Image description").fill(alt);
  }
  async function insertImage(file, alt) {
    await openImage();
    await chooseImage(file, alt);
    await p
      .getByRole("dialog", { name: "Insert image" })
      .getByRole("button", { name: "Insert image", exact: true })
      .click();
    await p
      .getByRole("dialog", { name: "Insert image" })
      .waitFor({ state: "hidden" });
  }
  async function removeImage(alt) {
    await body().evaluate((el, altText) => {
      const e = el.editor;
      let selected;
      e.state.doc.descendants((n, pos) => {
        if (n.type.name === "image" && n.attrs.alt === altText) selected = pos;
      });
      if (selected === undefined) throw Error("Image not present");
      e.commands.setNodeSelection(selected);
    }, alt);
    await click("Remove image");
  }
  const form = () => p.locator("main [role=alert]");
  const assertLayout = () =>
    p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  const name = "Bến Tre field notes";
  stage = "anonymous redirect and owner sign-in";
  await p.goto(origin + "/notes/" + foreign.note);
  await p.waitForURL(origin + "/login");
  await signIn(p);
  await heading("Your tours").waitFor();
  assert.equal((await p.goto(origin + "/notes/" + foreign.note)).status(), 404);
  assert.equal(
    (await p.goto(origin + "/notes/" + foreign.note + "/edit")).status(),
    404,
  );
  assert.equal(
    (await p.goto(origin + "/stops/" + foreign.stop + "/notes/new")).status(),
    404,
  );
  stage = "new note and formatting controls";
  await p.goto(stopUrl(first));
  await heading("No notes for this stop").waitFor();
  await link("New note").click();
  await title(name);
  await p.getByLabel("Note type").selectOption("guide_script");
  await editorReady();
  const h2 = button("Heading 2");
  await h2.focus();
  await p.keyboard.press("Enter");
  await addText("Welcome to Bến Tre");
  await enter();
  await click("Bold");
  await click("Italic");
  await click("Underline");
  await addText("Chào mừng quý khách");
  await click("Underline");
  await click("Italic");
  await click("Bold");
  await addText(" — Welcome, everyone.");
  await enter();
  await click("Bullet list");
  await addText("Coconut gardens");
  await enter();
  await enter();
  await click("Numbered list");
  await addText("First stop");
  await enter();
  await enter();
  await click("Blockquote");
  await addText("Đất lành chim đậu.");
  await enter();
  await enter();
  await click("Horizontal rule");
  await click("Checklist");
  await addText("Prepare the boat");
  await body().locator("input[type=checkbox]").check();
  await at();
  await enter();
  await enter();
  const raw = await editorJSON();
  assert.equal(raw.content[0].type, "heading");
  stage = "link safety and undo/redo";
  await click("Insert or edit link");
  await p.getByLabel("Link address").fill("javascript:alert(1)");
  await click("Apply link");
  await p
    .getByText("Enter a link starting with https://, http:// or mailto:.")
    .waitFor();
  await p.getByLabel("Link address").fill("https://example.com/guide");
  await click("Apply link");
  await body().locator("a").waitFor();
  await click("Undo");
  await body().locator("a").waitFor({ state: "detached" });
  await click("Redo");
  await body().locator("a").waitFor();
  await at();
  await enter();
  stage = "image validation and private staged preview";
  await openImage();
  await chooseImage(
    {
      name: "large.webp",
      mimeType: "image/webp",
      buffer: Buffer.alloc(3 * 1024 * 1024 + 1),
    },
    "Too large",
  );
  await p
    .getByRole("dialog", { name: "Insert image" })
    .getByRole("button", { name: "Insert image", exact: true })
    .click();
  await p.getByText("Choose a non-empty image up to 3 MiB.").waitFor();
  await p
    .getByRole("dialog", { name: "Insert image" })
    .getByRole("button", { name: "Cancel", exact: true })
    .click();
  const png = nearLimitPng();
  assert.ok(
    png.length <= 3 * 1024 * 1024 && png.length > 3 * 1024 * 1024 - 16 * 1024,
  );
  await insertImage(
    { name: "near-limit.png", mimeType: "image/png", buffer: png },
    "Coconut palms along the canal",
  );
  await body()
    .locator("img")
    .evaluate((el) => el.decode());
  assert.equal(
    (await state()).files.length,
    0,
    "draft previews should be local",
  );
  stage = "editable table and manual save";
  await at();
  await click("Insert table");
  await body().locator("th").first().click();
  await addText("Giờ");
  await body().locator("td").first().click();
  await addText("08:00");
  await click("Add column");
  await click("Save note");
  await p.getByText("Note saved.", { exact: true }).waitFor();
  const readURL = p.url().split("&notice=")[0].split("?notice=")[0];
  const noteID = new URL(readURL).pathname.split("/").at(-1);
  const withTour = (path, tour) => origin + path + "?tourId=" + tour;
  const editURL = withTour("/notes/" + noteID + "/edit", first);
  await heading("Welcome to Bến Tre").waitFor();
  for (const tag of ["strong", "em", "u"])
    await p
      .locator("article " + tag)
      .filter({ hasText: "Chào mừng" })
      .first()
      .waitFor();
  await p.locator("article th").filter({ hasText: "Giờ" }).waitFor();
  await p.locator("article td").filter({ hasText: "08:00" }).waitFor();
  assert.equal(
    await p.locator("article input[type=checkbox]").isChecked(),
    true,
  );
  await p.locator("article img").evaluate((el) => el.decode());
  const imageSrc = await p.locator("article img").getAttribute("src");
  assert.match(imageSrc, /^\/media\//);
  assert.ok(!imageSrc.includes("?"));
  const ownerDownload = await p.context().request.get(origin + imageSrc);
  assert.equal(ownerDownload.status(), 200);
  assert.equal(ownerDownload.headers()["cache-control"], "private, no-store");
  assert.equal(ownerDownload.headers()["cdn-cache-control"], "no-store");
  assert.match(ownerDownload.headers()["vary"], /(?:^|,\s*)Cookie(?:,|$)/i);
  const anonymousDownload = await fetch(origin + imageSrc);
  assert.equal(anonymousDownload.status, 404);
  assert.equal(
    anonymousDownload.headers.get("cache-control"),
    "private, no-store",
  );
  const foreignDownload = await p
    .context()
    .request.get(
      origin +
        imageSrc.replace(
          /(?<=\/media\/)[^/]+/,
          "88000000-0000-4000-8000-000000000001",
        ),
    );
  assert.equal(foreignDownload.status(), 404);
  const persisted = (await state()).tables.notes.find((n) => n.id === noteID);
  assert.match(persisted.content_text, /Chào mừng quý khách/u);
  assert.match(persisted.content_text, /Giờ/u);
  assert.ok(!JSON.stringify(persisted.content).includes("token="));
  assert.equal((await state()).files.length, 1);
  const firstPath = (await state()).files[0];
  assert.ok(
    (await state()).media.some(
      (file) => file.type === "image/png" && file.size === png.length,
    ),
  );
  console.log("Inline PNG accepted and decoded at " + png.length + " bytes");
  assert.ok(firstPath.includes("/note-images/"));
  await p.reload();
  await heading(name).waitFor();
  for (const tour of [first, second]) {
    await p.goto(origin + "/tours/" + tour);
    await p
      .getByRole("list", { name: "Tour information" })
      .getByText("1 note", { exact: true })
      .waitFor();
    await p.goto(stopUrl(tour));
    await link(name).click();
    await p.getByRole("heading", { name, exact: true, level: 1 }).waitFor();
    assert.equal(new URL(p.url()).searchParams.get("tourId"), tour);
    assert.equal(new URL(p.url()).pathname, "/notes/" + noteID);
  }
  stage = "responsive note screens and screenshots";
  const capture = async (label, w) => {
    assert.equal(
      await assertLayout(),
      true,
      label + " horizontal page overflow at " + w,
    );
  };
  for (const [w, h] of [
    [360, 800],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1440, 900],
  ]) {
    await p.setViewportSize({ width: w, height: h });
    await p.goto(stopUrl(first));
    await link(name).waitFor();
    await capture("note-list", w);
    await p.goto(withTour("/notes/" + noteID, first));
    await heading(name).waitFor();
    await capture("note-reading", w);
    await p.goto(editURL);
    await editorReady();
    assert.ok(
      await button("Bold").evaluate((el) => {
        const r = el.getBoundingClientRect();
        return r.width >= 44 && r.height >= 44;
      }),
    );
    await capture("note-editor", w);
    if (w === 390 || w === 1440) {
      await openImage();
      await chooseImage(replace, "Shaded coconut grove");
      await capture("image-insertion", w);
      await p
        .getByRole("dialog")
        .getByRole("button", { name: "Cancel", exact: true })
        .click();
      await title("Unsaved example");
      await click("Cancel");
      await p
        .getByRole("dialog", { name: "Discard unsaved changes?" })
        .waitFor();
      assert.equal(
        await p.evaluate(() => document.activeElement.textContent.trim()),
        "Keep editing",
      );
      await capture("unsaved-confirmation", w);
      await click("Keep editing");
      assert.equal(
        await p
          .getByRole("textbox", { name: "Title", exact: true })
          .inputValue(),
        "Unsaved example",
      );
      await click("Cancel");
      await click("Discard changes");
      await heading(name).waitFor();
    }
    console.log(
      w +
        " × " +
        h +
        ": note list, reader, editor and formatting targets passed",
    );
  }
  stage = "canceled draft with an image";
  await p.goto(newUrl(first));
  await editorReady();
  await title("Canceled synthetic note");
  await insertImage(replace, "Canceled local image");
  assert.deepEqual((await state()).files, [firstPath]);
  await click("Cancel");
  await click("Discard changes");
  await heading("Guide notes").waitFor();
  assert.deepEqual((await state()).files, [firstPath]);
  stage = "browser back guard and forward navigation";
  await p.goto(stopUrl(first));
  await link(name).click();
  await link("Edit note").click();
  await editorReady();
  await title("Back navigation draft");
  await p.evaluate(() => history.back());
  await p.getByRole("dialog", { name: "Discard unsaved changes?" }).waitFor();
  await click("Keep editing");
  assert.equal(
    await p.getByLabel("Title", { exact: true }).inputValue(),
    "Back navigation draft",
  );
  await p.evaluate(() => history.back());
  await p.getByRole("dialog", { name: "Discard unsaved changes?" }).waitFor();
  await click("Discard changes");
  await heading(name).waitFor();
  stage = "invalid signature, failed database save and image lifecycle";
  await p.goto(editURL);
  await editorReady();
  await at();
  await insertImage(
    { name: "spoof.png", mimeType: "image/png", buffer: Buffer.from("<svg/>") },
    "Invalid file",
  );
  await click("Save note");
  await form().filter({ hasText: "valid JPEG" }).waitFor();
  assert.deepEqual((await state()).files, [firstPath]);
  await removeImage("Invalid file");
  await at();
  await insertImage(replace, "Shaded coconut grove");
  await removeImage("Coconut palms along the canal");
  await title("Updated notes from Bến Tre");
  await fetch(backend + "/fail-cover-upload");
  await click("Save note");
  await form()
    .filter({ hasText: "image upload couldn’t be confirmed" })
    .waitFor();
  assert.deepEqual((await state()).files, [firstPath]);
  await fetch(backend + "/delay-next-upload");
  const begun = performance.now();
  await click("Save note");
  await form()
    .filter({ hasText: "image upload couldn’t be confirmed" })
    .waitFor({ timeout: 38_000 });
  assert.ok(
    performance.now() - begun >= 29_000 && performance.now() - begun < 38_000,
  );
  assert.ok((await state()).files.includes(firstPath));
  await p.waitForTimeout(1500);
  const late = (await state()).files.filter((path) =>
    path.includes("/note-staging/"),
  );
  assert.equal(late.length, 1);
  await fetch(backend + "/remove-test-staging", {
    method: "POST",
    body: JSON.stringify(late),
  });
  assert.deepEqual((await state()).files, [firstPath]);
  console.log(
    "Storage timeout preserved the saved image, and a late staging object was tracked",
  );
  await fetch(backend + "/fail-note-write");
  await click("Save note");
  await form().filter({ hasText: "couldn’t be saved" }).waitFor();
  assert.equal(
    await p.getByLabel("Title", { exact: true }).inputValue(),
    "Updated notes from Bến Tre",
  );
  assert.deepEqual((await state()).files, [firstPath]);
  await click("Save note");
  await p.getByText("Note saved.", { exact: true }).waitFor();
  await p.locator("article img").evaluate((el) => el.decode());
  assert.equal((await state()).files.length, 1);
  assert.notEqual((await state()).files[0], firstPath);
  stage = "stale edits preserve the losing draft";
  const other = await ctx.newPage();
  await other.goto(editURL);
  await other.getByRole("textbox", { name: "Note body" }).waitFor();
  await p.goto(editURL);
  await editorReady();
  await title("Current note");
  await click("Save note");
  await heading("Current note").waitFor();
  await other
    .getByLabel("Title", { exact: true })
    .fill("Unsaved title from older tab");
  await other.getByRole("button", { name: "Save note", exact: true }).click();
  await other
    .locator("main [role=alert]")
    .filter({ hasText: "changed in another session" })
    .waitFor();
  assert.equal(
    await other.getByLabel("Title", { exact: true }).inputValue(),
    "Unsaved title from older tab",
  );
  await other.close({ runBeforeUnload: false });
  stage = "forged cross-owner Server Action";
  await p.goto(editURL);
  await editorReady();
  const foreignRow = (await state()).tables.notes.find(
    (n) => n.id === foreign.note,
  );
  let forged = false;
  await p.route("**/notes/" + noteID + "/edit**", async (route) => {
    const data = route.request().postData();
    if (
      route.request().method() === "POST" &&
      data?.startsWith("[") &&
      !forged
    ) {
      const payload = JSON.parse(data);
      if (payload[0]?.existing) {
        payload[0].existing = {
          id: foreign.note,
          revision: foreignRow.updated_at,
        };
        forged = true;
        return route.continue({ postData: JSON.stringify(payload) });
      }
    }
    return route.continue();
  });
  await title("Unauthorized mutation probe");
  await click("Save note");
  await form().filter({ hasText: "changed in another session" }).waitFor();
  assert.equal(forged, true);
  assert.deepEqual(
    (await state()).tables.notes.find((n) => n.id === foreign.note),
    foreignRow,
  );
  await p.unrouteAll();
  stage = "confirmed deletion and shared-image retention";
  const legacy = await (
    await fetch(
      backend +
        "/seed-legacy-reference?source=" +
        noteID +
        "&stop=" +
        fixture.orphan,
    )
  ).json();
  await p.goto(withTour("/notes/" + noteID, second));
  await heading("Current note").waitFor();
  await click("Delete note");
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "Delete note", exact: true })
    .click();
  await p.getByText("Note deleted.", { exact: true }).waitFor();
  assert.equal(new URL(p.url()).searchParams.get("tourId"), second);
  assert.equal((await state()).files.length, 1);
  await p.goto(origin + "/notes/" + legacy.id);
  await heading("Legacy shared image").waitFor();
  await p.locator("article img").evaluate((el) => el.decode());
  stage = "stop cascade removes remaining unreferenced media";
  await p.goto(origin + "/stops/" + fixture.orphan);
  await heading("Unassigned stop").waitFor();
  await click("Delete stop");
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "Delete stop", exact: true })
    .click();
  await p.getByText("Stop deleted.", { exact: true }).waitFor();
  assert.equal((await state()).files.length, 0);
  for (const tour of [first, second]) {
    await p.goto(origin + "/tours/" + tour);
    await p
      .getByRole("list", { name: "Tour information" })
      .getByText("0 notes", { exact: true })
      .waitFor();
  }
  assert.equal(
    (await p.goto(withTour("/notes/" + noteID, first))).status(),
    404,
  );
  console.log(
    "PASS: browser CRUD, rich text, shared counts, private uncached images, size/signature rejection, failed saves, stale drafts, navigation guards, cross-owner rejection and cleanup",
  );
})()
  .catch(async (e) => {
    console.error("FAILED", stage, e.message.slice(0, 700));
    if (p)
      console.error(
        (
          await p
            .locator("main")
            .innerText()
            .catch(() => "")
        ).slice(0, 1400),
      );
    process.exitCode = 1;
  })
  .finally(() => harness?.close());
