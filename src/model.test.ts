import { expect, test } from "vitest";
import { routines, startSession } from "./demo";
import { toDisplay, toPounds, volume } from "./model";

test("warm-up and unfinished sets do not contribute to recorded lifting volume", () => {
  const session = startSession(routines[0], "chris");
  session.warmup.forEach((step) => {
    step.status = "done";
  });
  expect(volume(session)).toBe(0);
  session.exercises[0].sets[0].done = true;
  expect(volume(session)).toBe(350);
});

test("converts metric entry without compounding rounding", () => {
  expect(toDisplay(toPounds(42.5, "kg"), "kg")).toBe(42.5);
  expect(toDisplay(100, "kg")).toBe(45.4);
});
