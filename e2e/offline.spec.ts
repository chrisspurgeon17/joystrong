import { expect, test } from "@playwright/test";

test("logs offline, recovers after closing, and restores a backup in empty storage", async ({
  page,
  context,
  browser,
}) => {
  const url = "http://127.0.0.1:4173/";
  await page.goto(url);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const manifestPath = await page
    .locator('link[rel="manifest"]')
    .getAttribute("href");
  expect(manifestPath).toBeTruthy();
  const manifestUrl = new URL(manifestPath!, url);
  const manifest = await (await page.request.get(manifestUrl.href)).json();
  expect(manifest).toMatchObject({
    name: "JoyStrong",
    display: "standalone",
    start_url: "./",
  });
  for (const icon of manifest.icons) {
    const response = await page.request.get(
      new URL(icon.src, manifestUrl).href,
    );
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toContain("image/png");
  }
  await page.getByRole("button", { name: "Manage profiles" }).click();
  await page.getByRole("button", { name: "Add profile" }).click();
  await page.getByLabel("Display name").fill("Casey");
  await page.getByLabel("Preferred warm-up").selectOption("extended");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(
    page.getByText("Saved on this device", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Back to profiles" }).click();
  await page.getByRole("button", { name: /Casey/ }).click();
  await expect(
    page.getByText("Saved on device", { exact: true }),
  ).toBeVisible();

  await context.setOffline(true);
  await page.getByRole("button", { name: "Start workout" }).click();
  await page.getByRole("button", { name: "Continue to warm-up" }).click();
  await expect(page.getByLabel("Warm-up length")).toHaveValue("extended");
  await page.getByRole("button", { name: "Swap" }).first().click();
  await page.getByRole("button", { name: "Mark complete" }).first().click();
  await page.getByRole("button", { name: "Begin strength training" }).click();
  await page
    .getByRole("spinbutton", { name: "Goblet Squat set 1 weight" })
    .fill("25");
  await page
    .getByRole("button", { name: "Goblet Squat set 1 complete" })
    .click();
  await expect(
    page.getByText("Saved on device", { exact: true }),
  ).toBeVisible();
  const resumeUrl = page.url();
  await page.close();

  const resumed = await context.newPage();
  await resumed.goto(resumeUrl);
  await expect(
    resumed.getByRole("spinbutton", { name: "Goblet Squat set 1 weight" }),
  ).toHaveValue("25");
  await expect(resumed.getByText("1 of 9 sets completed")).toBeVisible();
  await resumed.getByRole("button", { name: "Continue to cool-down" }).click();
  await resumed.getByRole("button", { name: "Save workout" }).click();
  await expect(
    resumed.getByRole("heading", { name: "Workout complete!" }),
  ).toBeVisible();
  await expect(
    resumed.getByText("Saved on device", { exact: true }),
  ).toBeVisible();
  await resumed
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByRole("link", { name: "Settings" })
    .click();
  const download = resumed.waitForEvent("download");
  await resumed.getByRole("button", { name: "Download backup" }).click();
  const file = await (await download).path();
  expect(file).toBeTruthy();

  const clean = await browser.newContext();
  try {
    const fresh = await clean.newPage();
    await fresh.goto(url);
    await fresh.getByRole("heading", { name: "Who’s training?" }).waitFor();
    fresh.once("dialog", (dialog) => dialog.accept());
    await fresh.getByLabel("Restore backup").setInputFiles(file!);
    await expect(fresh.getByRole("heading", { name: /Casey/ })).toBeVisible();
    await expect(
      fresh.getByText("Saved on device", { exact: true }),
    ).toBeVisible();
    await expect(
      fresh.getByRole("link", { name: /Full Body Strength/ }),
    ).toBeVisible();
    await fresh.reload();
    await expect(fresh.getByRole("heading", { name: /Casey/ })).toBeVisible();
  } finally {
    await clean.close();
  }
});
