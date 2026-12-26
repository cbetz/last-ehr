import { expect, test } from "@playwright/test";
import recording from "../public/demo/approve-and-decline.proof.json";

test("the homepage replays the recorded approval and cancellation without writing", async ({ page }) => {
  const writes: string[] = [];
  page.on("request", (request) => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url());
  });
  await page.goto("/");
  const status = page.locator("#safety").getByRole("status");
  const { pending, approved, canceled } = recording.snapshots;
  expect(approved.observationCount).toBe(pending.observationCount + 1);
  expect(canceled.observationIds).toEqual(approved.observationIds);
  await expect(status).toContainText(String(pending.observationCount));
  await page.getByRole("button", { name: "Replay approval" }).click();
  await expect(status).toContainText(String(approved.observationCount));
  await page.getByRole("button", { name: "Replay cancellation" }).click();
  await expect(status).toContainText("declined the duplicate");
  await page.getByRole("button", { name: "Start over" }).click();
  await expect(status).toContainText("Nothing has been added");
  expect(writes).toEqual([]);
});

test("a phone visitor can find the Grok guide from the menu", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Docs" }).click();
  await page.getByRole("searchbox").fill("Grok Bot");
  await page.getByRole("list", { name: "Documentation search results" }).getByRole("link", { name: /Grok Bot with Last EHR/ }).click();
  await expect(page).toHaveURL(/\/docs\/grok-bot$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Grok Bot");
});
