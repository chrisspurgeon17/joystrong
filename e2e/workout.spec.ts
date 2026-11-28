import { expect, test } from "@playwright/test";

test("celebrates the completed exercise in place and respects motion and duck preferences", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Alex/ }).click();
  const nav = page.getByRole("navigation", { name: "Mobile navigation" });
  await nav.getByRole("link", { name: "Settings" }).click();
  await page.getByLabel("Duck easter eggs").uncheck();
  await page.getByLabel("Reduce motion").check();
  await nav.getByRole("link", { name: "Home" }).click();
  await page.getByRole("button", { name: "Start workout" }).click();
  await page.getByRole("button", { name: "Continue to warm-up" }).click();
  await page.getByRole("button", { name: "Begin strength training" }).click();
  const exercise = page
    .getByRole("article")
    .filter({ hasText: "Goblet Squat" });
  const feedback = exercise.getByRole("status");
  const set = (number: number) =>
    exercise.getByRole("button", {
      name: `Goblet Squat set ${number} complete`,
    });

  await set(1).click();
  await set(2).click();
  await expect(feedback).toBeEmpty();
  await set(3).click();
  await expect(feedback).toContainText("Goblet Squat complete!");
  await expect(feedback).not.toContainText("🦆");
  await expect(feedback.locator(".celebration-icon")).toHaveCSS(
    "animation-duration",
    "1e-05s",
  );
  await set(3).click();
  await expect(feedback).toBeEmpty();
});

test("recovers a mobile session and keeps it with the selected profile", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Alex/ }).click();
  await page.getByRole("button", { name: "Start workout" }).click();
  await page.getByRole("button", { name: "Ready to go" }).click();
  await page.getByRole("button", { name: "Continue to warm-up" }).click();
  await page.getByRole("button", { name: "Swap" }).first().click();
  await page.getByRole("button", { name: "Mark complete" }).first().click();
  await page.reload();
  await expect(page.getByText("March in place")).toBeVisible();
  await expect(page.getByText("1 of 4 reviewed")).toBeVisible();
  await page.getByRole("button", { name: "Begin strength training" }).click();
  const weight = page.getByRole("spinbutton", {
    name: "Goblet Squat set 1 weight",
  });
  await weight.fill("40");
  await page
    .getByRole("button", { name: "Goblet Squat set 1 complete" })
    .click();
  await page.reload();
  await expect(weight).toHaveValue("40");
  await expect(page.getByText("1 of 9 sets completed")).toBeVisible();
  await page.getByRole("button", { name: "Switch profile" }).click();
  await page.getByRole("button", { name: /Jordan/ }).click();
  await expect(
    page.getByRole("button", { name: "Start workout" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Switch profile" }).click();
  await page.getByRole("button", { name: /Alex/ }).click();
  await page.getByRole("button", { name: "Resume workout" }).click();
  await page.getByRole("button", { name: "Continue to cool-down" }).click();
  await page.getByRole("button", { name: "Save workout" }).click();
  await expect(
    page.getByRole("heading", { name: "Workout complete!" }),
  ).toBeVisible();
  await expect(page.getByText(/400 lb volume/)).toBeVisible();
  await page.getByRole("link", { name: "Review progress" }).click();
  await expect(
    page.getByRole("heading", { name: "Workout history" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Full Body Strength/ }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test("builds and edits a routine and remembers appearance preferences", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Riley/ }).click();
  const nav = page.getByRole("navigation", { name: "Mobile navigation" });
  await nav.getByRole("link", { name: "Workouts" }).click();
  await page.getByRole("link", { name: "Create routine" }).click();
  await page.getByLabel("Routine name").fill("Friday strength");
  await page.getByRole("button", { name: "Add exercise" }).click();
  await page.getByRole("spinbutton", { name: "Weight (lb)" }).fill("15");
  await page.getByRole("button", { name: "Save routine" }).click();
  const routine = page
    .getByRole("article")
    .filter({ hasText: "Friday strength" });
  await routine.getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Routine name").fill("Friday full body");
  await page.getByRole("button", { name: "Save routine" }).click();
  await page
    .getByRole("article")
    .filter({ hasText: "Friday full body" })
    .getByRole("button", { name: "Start routine" })
    .click();
  await page.getByRole("button", { name: "Continue to warm-up" }).click();
  await page.getByRole("button", { name: "Begin strength training" }).click();
  await expect(
    page.getByRole("spinbutton", { name: "Goblet Squat set 1 weight" }),
  ).toHaveValue("15");
  await nav.getByRole("link", { name: "Settings" }).click();
  await page.getByLabel("Appearance").selectOption("dark");
  await page.getByLabel("Faith encouragement").uncheck();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByLabel("Faith encouragement")).not.toBeChecked();
});
