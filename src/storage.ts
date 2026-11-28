import Dexie, { type Table } from "dexie";
import { z } from "zod";
import { profiles } from "./demo";
import type { WorkspaceData } from "./model";

const id = z
  .string()
  .regex(/^[a-z0-9][a-z0-9-]{0,119}$/i)
  .refine(
    (value) =>
      ![
        "constructor",
        "prototype",
        "toString",
        "valueOf",
        "hasOwnProperty",
      ].includes(value),
  );
const number = z.number().finite().nonnegative();
const text = z.string().max(2000);
const units = z.enum(["lb", "kg"]);
const length = z.enum(["quick", "standard", "extended"]);
const exercise = z.object({
  id,
  name: text,
  muscle: text,
  equipment: text,
  cue: text,
  mode: z
    .enum(["weighted", "bodyweight", "assisted", "timed", "distance"])
    .optional(),
  previous: z.tuple([number, number]).optional(),
  archivedAt: number.optional(),
  secondaryMuscles: z.array(text).optional(),
});
const profile = z.object({
  id,
  name: text,
  initials: text,
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  photo: z
    .string()
    .max(650000)
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/)
    .optional(),
  age: number.optional(),
  heightCm: number.optional(),
  weightKg: number.optional(),
  units: units.optional(),
  goals: text.optional(),
  equipment: text.optional(),
  restrictions: text.optional(),
  experience: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  archivedAt: number.optional(),
  warmupLength: length.optional(),
});
const routine = z.object({
  id,
  name: text,
  description: text,
  minutes: number,
  exercises: z.array(
    z.object({
      exerciseId: id,
      sets: z.number().int().min(1).max(20),
      reps: number,
      weightLb: number,
      seconds: number.optional(),
      meters: number.optional(),
    }),
  ),
  days: z.array(z.number().int().min(0).max(6)).optional(),
});
const warmup = z.object({ name: text, dose: text, cue: text });
const session = z.object({
  id,
  profileId: id,
  name: text,
  startedAt: number,
  completedAt: number.optional(),
  stage: z.enum(["readiness", "warmup", "strength", "cooldown"]),
  readiness: text.optional(),
  warmup: z.array(
    warmup.extend({
      id,
      alternate: warmup,
      swapped: z.boolean(),
      status: z.enum(["pending", "done", "skipped"]),
    }),
  ),
  exercises: z.array(
    z.object({
      id,
      exercise,
      planned: z
        .object({ sets: number, reps: number, weightLb: number })
        .optional(),
      notes: text.optional(),
      sets: z.array(
        z.object({
          id,
          weightLb: number,
          reps: number,
          done: z.boolean(),
          type: z.enum(["working", "warmup", "drop", "failure"]).optional(),
          effort: number.max(10).optional(),
          seconds: number.optional(),
          meters: number.optional(),
        }),
      ),
    }),
  ),
  restUntil: number.optional(),
  cooldownDone: z.boolean(),
  warmupLength: length.optional(),
});
const shared = {
  profileId: id.nullable(),
  active: z.record(id, session),
  history: z.array(session),
  custom: z.record(id, z.array(routine)),
  settings: z.object({
    theme: z.enum(["light", "dark", "system"]),
    units,
    faith: z.boolean(),
    ducks: z.boolean(),
    reducedMotion: z.boolean(),
  }),
};
const legacy = z.object({ ...shared, schemaVersion: z.literal(1) });
const workspace = z.object({
  ...shared,
  schemaVersion: z.literal(2),
  profiles: z.array(profile),
  customExercises: z.record(id, z.array(exercise)),
  favorites: z.record(id, z.array(id)),
  archivedExercises: z.record(id, z.array(id)),
});

export const defaults: WorkspaceData = {
  schemaVersion: 2,
  profileId: null,
  profiles,
  active: {},
  history: [],
  custom: {},
  customExercises: {},
  favorites: {},
  archivedExercises: {},
  settings: {
    theme: "system",
    units: "lb",
    faith: true,
    ducks: true,
    reducedMotion: false,
  },
};
export function parseBackup(raw: unknown): WorkspaceData {
  const old = legacy.safeParse(raw);
  const data = workspace.parse(
    old.success ? { ...defaults, ...old.data, schemaVersion: 2 } : raw,
  );
  const profileIds = new Set(data.profiles.map((person) => person.id));
  const allSessions = [...data.history, ...Object.values(data.active)];
  if (
    profileIds.size !== data.profiles.length ||
    (data.profileId !== null && !profileIds.has(data.profileId)) ||
    allSessions.some((workout) => !profileIds.has(workout.profileId)) ||
    new Set(allSessions.map((workout) => workout.id)).size !==
      allSessions.length ||
    data.history.some((workout) => workout.completedAt === undefined) ||
    Object.entries(data.active).some(
      ([key, workout]) =>
        key !== workout.profileId || workout.completedAt !== undefined,
    )
  ) {
    throw new Error("Backup contains inconsistent profile or workout records.");
  }
  return data;
}

type StoredWorkspace = {
  key: "workspace";
  revision: number;
  data: WorkspaceData;
};

export class WorkspaceStorage {
  private readonly db: Dexie;
  private readonly records: Table<StoredWorkspace, "workspace">;

  constructor(name = "joystrong") {
    this.db = new Dexie(name);
    this.db.version(1).stores({ records: "&key" });
    this.records = this.db.table("records");
  }

  async load(readLegacy: () => unknown = () => null): Promise<StoredWorkspace> {
    return this.db.transaction("rw", this.records, async () => {
      const existing = await this.records.get("workspace");
      if (existing) return existing;
      const old = readLegacy();
      const stored: StoredWorkspace = {
        key: "workspace",
        revision: 0,
        data: old === null ? defaults : parseBackup(old),
      };
      await this.records.add(stored);
      return stored;
    });
  }

  async save(data: WorkspaceData, revision: number): Promise<number> {
    return this.db.transaction("rw", this.records, async () => {
      const existing = await this.records.get("workspace");
      if (existing?.revision !== revision) {
        throw new Error(
          "Another JoyStrong tab changed the saved data. Export your unsaved changes before reloading.",
        );
      }
      const next = revision + 1;
      await this.records.put({ key: "workspace", revision: next, data });
      return next;
    });
  }

  delete() {
    return this.db.delete();
  }
}
export const workspaceStorage = new WorkspaceStorage();
