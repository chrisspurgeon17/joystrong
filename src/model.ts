export type Units = "lb" | "kg";
export type Profile = {
  id: string;
  name: string;
  initials: string;
  color: string;
  photo?: string;
  age?: number;
  heightCm?: number;
  weightKg?: number;
  units?: Units;
  goals?: string;
  experience?: "beginner" | "intermediate" | "advanced";
  equipment?: string;
  restrictions?: string;
  archivedAt?: number;
  warmupLength?: WarmupLength;
};
export type TrackingMode =
  "weighted" | "bodyweight" | "assisted" | "timed" | "distance";
export type WarmupLength = "quick" | "standard" | "extended";
export type Exercise = {
  id: string;
  name: string;
  muscle: string;
  equipment: string;
  cue: string;
  previous?: [number, number];
  mode?: TrackingMode;
  archivedAt?: number;
  secondaryMuscles?: string[];
};
export type RoutineExercise = {
  exerciseId: string;
  sets: number;
  reps: number;
  weightLb: number;
  seconds?: number;
  meters?: number;
};
export type RoutineTemplate = {
  id: string;
  name: string;
  description: string;
  minutes: number;
  exercises: RoutineExercise[];
  days?: number[];
};
export type ExerciseSet = {
  id: string;
  weightLb: number;
  reps: number;
  done: boolean;
  type?: "working" | "warmup" | "drop" | "failure";
  effort?: number;
  seconds?: number;
  meters?: number;
};
export type SessionExercise = {
  id: string;
  exercise: Exercise;
  planned?: { sets: number; reps: number; weightLb: number };
  sets: ExerciseSet[];
  notes?: string;
};
export type WarmUpStep = {
  id: string;
  name: string;
  dose: string;
  cue: string;
  alternate: { name: string; dose: string; cue: string };
  swapped: boolean;
  status: "pending" | "done" | "skipped";
};
export type Stage = "readiness" | "warmup" | "strength" | "cooldown";
export type WorkoutSession = {
  id: string;
  profileId: string;
  name: string;
  startedAt: number;
  completedAt?: number;
  stage: Stage;
  readiness?: string;
  warmup: WarmUpStep[];
  exercises: SessionExercise[];
  restUntil?: number;
  cooldownDone: boolean;
  warmupLength?: WarmupLength;
};
export type CardioEntry = {
  id: string;
  profileId: string;
  durationSeconds: number;
  distanceMeters?: number;
};
export type BodyMeasurement = {
  id: string;
  profileId: string;
  at: number;
  weightKg: number;
};
export type Achievement = {
  id: string;
  profileId: string;
  title: string;
  at: number;
};
export type Settings = {
  theme: "light" | "dark" | "system";
  units: Units;
  faith: boolean;
  ducks: boolean;
  reducedMotion: boolean;
};
export type SyncOperation = {
  id: string;
  entityId: string;
  baseRevision: string | null;
  payload: unknown;
};
export type WorkspaceData = {
  schemaVersion: 2;
  profileId: string | null;
  profiles: Profile[];
  active: Record<string, WorkoutSession>;
  history: WorkoutSession[];
  custom: Record<string, RoutineTemplate[]>;
  settings: Settings;
  customExercises: Record<string, Exercise[]>;
  favorites: Record<string, string[]>;
  archivedExercises: Record<string, string[]>;
};
export const toDisplay = (pounds: number, units: Units) =>
  units === "kg"
    ? Math.round(pounds * 0.45359237 * 10) / 10
    : Math.round(pounds * 10) / 10;
export const toPounds = (value: number, units: Units) =>
  units === "kg" ? value / 0.45359237 : value;
export const completedSets = (session: WorkoutSession) =>
  session.exercises
    .flatMap((exercise) => exercise.sets)
    .filter((set) => set.done);
export const volume = (session: WorkoutSession) =>
  session.exercises
    .filter(({ exercise }) => !exercise.mode || exercise.mode === "weighted")
    .flatMap(({ sets }) => sets)
    .filter((set) => set.done && set.type !== "warmup")
    .reduce((total, set) => total + set.weightLb * set.reps, 0);
