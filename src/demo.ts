import type {
  Profile as Trainee,
  SessionExercise,
  WarmupLength,
  Exercise,
  Profile,
  RoutineTemplate,
  WarmUpStep,
  WorkoutSession,
} from "./model";

export const profiles: Profile[] = [
  { id: "chris", name: "Alex", initials: "AL", color: "#d8ebe5" },
  { id: "joy", name: "Jordan", initials: "JO", color: "#f4dfb5" },
  { id: "amaris", name: "Riley", initials: "RI", color: "#e8e0f4" },
];
export const exercises: Exercise[] = [
  {
    id: "squat",
    name: "Goblet Squat",
    muscle: "Legs",
    equipment: "Dumbbell",
    cue: "Hold the weight near your chest. Sit down between your hips and stand with control.",
    previous: [35, 10],
  },
  {
    id: "press",
    name: "Dumbbell Bench Press",
    muscle: "Chest",
    equipment: "Dumbbells",
    cue: "Keep your feet planted and lower the dumbbells with control before pressing.",
    previous: [30, 10],
  },
  {
    id: "row",
    name: "Single-Arm Dumbbell Row",
    muscle: "Back",
    equipment: "Dumbbell",
    cue: "Brace your free hand on a bench and draw your elbow toward your hip.",
    previous: [25, 12],
  },
  {
    id: "rdl",
    name: "Dumbbell Romanian Deadlift",
    muscle: "Legs",
    equipment: "Dumbbells",
    cue: "Push your hips back with soft knees, keeping the weights close to your legs.",
    previous: [35, 10],
  },
  {
    id: "ohp",
    name: "Dumbbell Shoulder Press",
    muscle: "Shoulders",
    equipment: "Dumbbells",
    cue: "Keep your ribs stacked over your hips as you press overhead.",
    previous: [20, 8],
  },
  {
    id: "curl",
    name: "Dumbbell Curl",
    muscle: "Arms",
    equipment: "Dumbbells",
    cue: "Keep your elbows by your sides as you curl the weights.",
  },
  {
    id: "lunge",
    name: "Reverse Lunge",
    muscle: "Legs",
    equipment: "Bodyweight",
    cue: "Step back and lower with control, then push through the front foot.",
  },
  {
    id: "deadbug",
    name: "Dead Bug",
    muscle: "Core",
    equipment: "Bodyweight",
    cue: "Lower the opposite arm and leg while keeping your lower back steady.",
  },
];
export const routines: RoutineTemplate[] = [
  {
    id: "full",
    name: "Full Body Strength",
    description: "A balanced session for legs, chest, and back.",
    minutes: 40,
    exercises: [
      { exerciseId: "squat", sets: 3, reps: 10, weightLb: 35 },
      { exerciseId: "press", sets: 3, reps: 10, weightLb: 30 },
      { exerciseId: "row", sets: 3, reps: 12, weightLb: 25 },
    ],
  },
  {
    id: "upper",
    name: "Upper Body Strength",
    description: "Train your chest, back, and shoulders.",
    minutes: 35,
    exercises: [
      { exerciseId: "press", sets: 3, reps: 10, weightLb: 30 },
      { exerciseId: "row", sets: 3, reps: 12, weightLb: 25 },
      { exerciseId: "ohp", sets: 3, reps: 8, weightLb: 20 },
    ],
  },
  {
    id: "lower",
    name: "Lower Body & Core",
    description: "Build control through your legs and core.",
    minutes: 30,
    exercises: [
      { exerciseId: "squat", sets: 3, reps: 10, weightLb: 35 },
      { exerciseId: "rdl", sets: 3, reps: 10, weightLb: 35 },
      { exerciseId: "deadbug", sets: 2, reps: 8, weightLb: 0 },
    ],
  },
];
function step(
  id: string,
  name: string,
  dose: string,
  cue: string,
  alternate: WarmUpStep["alternate"],
): WarmUpStep {
  return { id, name, dose, cue, alternate, swapped: false, status: "pending" };
}
export function startSession(
  routine: RoutineTemplate,
  profileId: string,
  library: Exercise[] = exercises,
  profile?: Trainee,
): WorkoutSession {
  const moves = routine.exercises.flatMap((plan) => {
    const exercise = library.find((item) => item.id === plan.exerciseId);
    if (!exercise) return [];
    const weightLb =
      profileId === "chris" || !routines.some((item) => item.id === routine.id)
        ? plan.weightLb
        : 0;
    return [
      {
        id: crypto.randomUUID(),
        exercise: {
          ...exercise,
          previous: profileId === "chris" ? exercise.previous : undefined,
        },
        planned: { sets: plan.sets, reps: plan.reps, weightLb },
        sets: Array.from({ length: plan.sets }, () => ({
          id: crypto.randomUUID(),
          weightLb,
          reps: plan.reps,
          done: false,
          seconds:
            exercise.mode === "timed" || exercise.mode === "distance"
              ? (plan.seconds ?? 30)
              : undefined,
          meters: exercise.mode === "distance" ? plan.meters : undefined,
        })),
      },
    ];
  });
  const warmupLength = profile?.warmupLength ?? "standard";
  return {
    id: crypto.randomUUID(),
    profileId,
    name: routine.name,
    startedAt: Date.now(),
    stage: "readiness",
    warmup: generateWarmup(moves, warmupLength, profile),
    warmupLength,
    exercises: moves,
    cooldownDone: false,
  };
}

export function generateWarmup(
  moves: SessionExercise[],
  length: WarmupLength,
  profile?: Trainee,
): WarmUpStep[] {
  const legs = moves.some((move) =>
    ["Legs", "Cardio"].includes(move.exercise.muscle),
  );
  const upper = moves.some((move) =>
    ["Chest", "Back", "Shoulders", "Arms"].includes(move.exercise.muscle),
  );
  const warmup = [
    step(
      "general",
      "Easy walk",
      length === "quick" ? "1 min" : length === "extended" ? "4 min" : "2 min",
      "Start easy and gradually pick up your pace.",
      {
        name: /bike|cycle/i.test(profile?.equipment ?? "")
          ? "Easy cycling"
          : "March in place",
        dose:
          length === "quick"
            ? "1 min"
            : length === "extended"
              ? "4 min"
              : "2 min",
        cue: "Keep an easy, steady pace.",
      },
    ),
  ];
  if (legs)
    warmup.push(
      step(
        "legs",
        "Bodyweight squat",
        "8 reps",
        "Use a comfortable range and a steady pace.",
        {
          name: "Sit to stand",
          dose: "8 reps",
          cue: "Use a stable bench and stand with control.",
        },
      ),
    );
  if (upper)
    warmup.push(
      step(
        "upper",
        "Arm circles",
        "8 each direction",
        "Start with small, controlled circles.",
        {
          name: "Shoulder rolls",
          dose: "8 each direction",
          cue: "Roll your shoulders slowly without shrugging.",
        },
      ),
    );
  if (length === "extended")
    warmup.push(
      step(
        "mobility",
        "Easy movement rehearsal",
        "6 slow reps",
        "Try a comfortable range of motion before adding effort.",
        {
          name: "Standing weight shifts",
          dose: "30 sec",
          cue: "Shift gently from one foot to the other.",
        },
      ),
    );
  warmup.push(
    step(
      "practice",
      "Practice your first exercise",
      length === "extended" && profile?.experience !== "beginner"
        ? "2 easy sets"
        : "1 easy set",
      `Rehearse ${moves[0]?.exercise.name ?? "the first movement"} unloaded or with a lighter weight.`,
      {
        name: "Unloaded rehearsal",
        dose: "5 reps",
        cue: "Practice a comfortable range of motion without added weight.",
      },
    ),
  );
  return warmup;
}
export const activities = [
  { title: "Upper Body Strength", date: "Monday", minutes: 38, id: "upper" },
  { title: "Lower Body & Core", date: "Last Friday", minutes: 34, id: "lower" },
];
