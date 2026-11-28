import "fake-indexeddb/auto";
import { expect, test } from "vitest";
import { catalog } from "./catalog";
import { routines, startSession } from "./demo";
import { defaults, parseBackup, WorkspaceStorage } from "./storage";

test("migrates the previous workspace once and rejects stale tab writes", async () => {
  const db = new WorkspaceStorage("joystrong-migration-test");
  try {
    const legacy = {
      ...defaults,
      schemaVersion: 1,
      profileId: "chris",
      active: { chris: startSession(routines[0], "chris") },
    };
    const migrated = await db.load(() => legacy);
    expect(migrated.data.schemaVersion).toBe(2);
    expect(migrated.data.active.chris.id).toBe(legacy.active.chris.id);
    expect(
      await db.save({ ...migrated.data, profileId: "joy" }, migrated.revision),
    ).toBe(1);
    await expect(db.save(migrated.data, migrated.revision)).rejects.toThrow(
      "Another JoyStrong tab",
    );
    const reopened = await db.load(() => {
      throw new Error("Must not remigrate");
    });
    expect(reopened.data.profileId).toBe("joy");
    expect(reopened.data.active.chris.id).toBe(legacy.active.chris.id);
  } finally {
    await db.delete();
  }
});

test("backup round trips a custom profile and rejects inconsistent sessions", () => {
  const person = {
    id: "casey",
    name: "Casey",
    initials: "C",
    color: "#d8ebe5",
  };
  const draft = startSession(routines[0], person.id);
  const data = {
    ...defaults,
    profileId: person.id,
    profiles: [person],
    active: { [person.id]: draft },
  };
  expect(parseBackup(JSON.parse(JSON.stringify(data)))).toEqual(data);
  expect(() =>
    parseBackup({ ...data, active: { someoneElse: draft } }),
  ).toThrow();
});

test("catalog has at least 100 uniquely identified exercises across tracking modes", () => {
  expect(catalog.length).toBeGreaterThanOrEqual(100);
  expect(new Set(catalog.map((exercise) => exercise.id)).size).toBe(
    catalog.length,
  );
  expect(new Set(catalog.map((exercise) => exercise.mode)).size).toBe(5);
  expect(
    catalog.every(
      (exercise) => exercise.cue && exercise.secondaryMuscles?.length,
    ),
  ).toBe(true);
});
