import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import path from "node:path";

test("all ten learning cards support anchor navigation, reversible steps and small screens", async ({
  page,
}) => {
  await page.goto("/lab");
  const contents = page.getByRole("navigation", { name: "Table of contents" });
  const links = contents.getByRole("link");
  await expect(links).toHaveCount(10);
  for (const link of await links.all()) {
    const target = await link.getAttribute("href");
    const hash = target!.slice(target!.indexOf("#"));
    await link.click();
    await expect(page).toHaveURL(new RegExp(hash + "$"));
    const card = page.locator("article" + hash);
    await expect(card).toBeFocused();
    await expect(
      card.getByText("What does it do?", { exact: true }),
    ).toBeVisible();
    await expect(
      card.getByText("How does it work?", { exact: true }),
    ).toBeVisible();
    const caption = card.locator(".step-caption");
    const initial = await caption.innerText();
    await card.getByRole("button", { name: /Next/ }).click();
    await expect(caption).not.toHaveText(initial);
    await card.getByRole("button", { name: /Previous/ }).click();
    await expect(caption).toHaveText(initial);
    await card.getByRole("button", { name: "Play", exact: true }).click();
    await expect(card.locator(".stage-heading span")).not.toHaveText(
      /^Step 1 \//,
    );
    await card.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(caption).toHaveText(initial);
    await card.locator("summary").click();
    await expect(
      card.getByRole("rowheader", { name: "Worst-case time" }),
    ).toBeVisible();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/lab#shuffle");
  await expect(page.locator("#shuffle")).toBeFocused();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  const shuffle = page.locator("#shuffle");
  for (let i = 0; i < 8; i++)
    await shuffle.getByRole("button", { name: /Next/ }).click();
  await expect(shuffle.locator(".diagram-node.done")).toHaveCount(5);
  await shuffle.getByRole("button", { name: "New shuffle" }).click();
  await expect(shuffle.locator(".stage-heading span")).toHaveText("Step 1 / 9");
  const collision = page.locator("#collision");
  await collision.getByRole("button", { name: "Move right" }).click();
  await expect(collision.locator(".card-readout")).toContainText("10");
  const hash = page.locator("#hash");
  await hash.getByLabel("Score").fill("57");
  await expect(hash.locator("pre")).toContainText('"score":57');
  const random = page.locator("#random");
  await random.getByRole("button", { name: "Random move" }).click();
  await expect(random.locator(".stage-heading span")).toContainText("Step 3");
});

test("the eight originals can be read and downloaded byte-for-byte", async ({
  page,
}) => {
  await page.goto("/docs");
  const select = page.getByRole("combobox", { name: "Project file" });
  const ids = await select
    .locator("option")
    .evaluateAll((options) =>
      options.map((o) => (o as HTMLOptionElement).value),
    );
  expect(ids).toHaveLength(8);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const id of ids) {
    await select.selectOption(id);
    if (id === "presentation") {
      const slides = page.locator(".document-reader img");
      await expect(slides).toHaveCount(7);
      for (const slide of await slides.all())
        await expect
          .poll(() =>
            slide.evaluate((e) => (e as HTMLImageElement).naturalWidth),
          )
          .toBe(1280);
    } else {
      const pages = page.locator("section.word-page");
      await expect(pages.first()).toBeVisible();
      expect(
        (await pages.allTextContents()).join(" ").trim().length,
      ).toBeGreaterThan(1000);
    }
    const downloading = page.waitForEvent("download");
    await page.getByRole("link", { name: /Download original/ }).click();
    const file = await downloading;
    expect(
      (await readFile((await file.path())!)).equals(
        await readFile(
          path.resolve("../Documentations", file.suggestedFilename()),
        ),
      ),
    ).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await select.selectOption("architecture");
  await expect(page.locator("section.word-page").first()).toBeVisible();
  const firstPage = page.locator("section.word-page").first();
  const fittedWidth = (await firstPage.boundingBox())!.width;
  await page.getByLabel("Actual size").check();
  await expect
    .poll(async () => (await firstPage.boundingBox())!.width)
    .toBeGreaterThan(fittedWidth * 1.5);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});
