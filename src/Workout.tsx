import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  Clock3,
  Dumbbell,
  Flame,
  Footprints,
  HeartPulse,
  Repeat2,
  Sparkles,
} from "lucide-react";
import { completedSets, toDisplay, toPounds } from "./model";
import type {
  ExerciseSet,
  Profile,
  Stage,
  Units,
  WarmupLength,
  WorkoutSession,
} from "./model";
import { generateWarmup } from "./demo";

const stages: { key: Stage; title: string; icon: typeof Flame }[] = [
  { key: "readiness", title: "Check in", icon: HeartPulse },
  { key: "warmup", title: "Warm up", icon: Flame },
  { key: "strength", title: "Strength", icon: Dumbbell },
  { key: "cooldown", title: "Cool down", icon: Footprints },
];
const restDeadline = () => Date.now() + 60000;
const encouragements = [
  "One rep at a time adds up.",
  "Showing up is how you get stronger.",
  "Good work. Take a breath.",
];

export function Workout({
  session,
  units,
  ducks,
  profile,
  update,
  finish,
  discard,
}: {
  session: WorkoutSession;
  units: Units;
  ducks: boolean;
  profile: Profile;
  update: (patch: Partial<WorkoutSession>) => void;
  finish: () => void;
  discard: () => void;
}) {
  const [now, setNow] = useState(Date.now);
  const [celebratedExercise, setCelebratedExercise] = useState<string | null>(
    null,
  );
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  const resting = Math.max(
    0,
    Math.ceil(((session.restUntil ?? 0) - now) / 1000),
  );
  const count = completedSets(session).length;
  const total = session.exercises.reduce(
    (sum, exercise) => sum + exercise.sets.length,
    0,
  );
  const warmCount = session.warmup.filter(
    (step) => step.status !== "pending",
  ).length;
  const stageIndex = stages.findIndex((stage) => stage.key === session.stage);
  function updateSet(
    exerciseId: string,
    setId: string,
    patch: Partial<ExerciseSet>,
  ) {
    if (patch.done === true) {
      const move = session.exercises.find(
        (exercise) => exercise.id === exerciseId,
      );
      if (
        move?.sets.some((set) => set.id === setId && !set.done) &&
        move.sets.every((set) => set.id === setId || set.done)
      ) {
        setCelebratedExercise(exerciseId);
      }
    } else if (patch.done === false && celebratedExercise === exerciseId) {
      setCelebratedExercise(null);
    }
    update({
      exercises: session.exercises.map((move) =>
        move.id === exerciseId
          ? {
              ...move,
              sets: move.sets.map((set) =>
                set.id === setId ? { ...set, ...patch } : set,
              ),
            }
          : move,
      ),
      ...(patch.done ? { restUntil: restDeadline() } : {}),
    });
  }
  return (
    <>
      <div className="page-head">
        <div className="eyebrow">ACTIVE SESSION</div>
        <h1>{session.name}</h1>
      </div>
      <ol className="stages">
        {stages.map(({ key, title, icon: Icon }, index) => (
          <li
            key={key}
            aria-current={index === stageIndex ? "step" : undefined}
            className={index <= stageIndex ? "current" : ""}
          >
            <Icon size={17} />
            <span>{title}</span>
          </li>
        ))}
      </ol>
      {session.stage === "readiness" && (
        <section className="panel flow">
          <h2>How are you feeling?</h2>
          <p className="muted">Take a moment to check in before you start.</p>
          <div className="choices">
            {["Ready to go", "A little sore", "Low energy", "Feeling pain"].map(
              (option) => (
                <button
                  key={option}
                  className={
                    session.readiness === option ? "choice selected" : "choice"
                  }
                  aria-pressed={session.readiness === option}
                  onClick={() => update({ readiness: option })}
                >
                  {option}
                </button>
              ),
            )}
          </div>
          {session.readiness === "Feeling pain" && (
            <p role="status" className="notice">
              Consider stopping for today. Avoid movements that cause pain.
            </p>
          )}
          <button
            className="primary"
            onClick={() => update({ stage: "warmup" })}
          >
            Continue to warm-up <ArrowRight size={17} />
          </button>
        </section>
      )}
      {session.stage === "warmup" && (
        <section className="flow">
          <div className="section-title">
            <h2>Guided warm-up</h2>
            <span>
              {warmCount} of {session.warmup.length} reviewed
            </span>
          </div>
          <label className="field warmup-length">
            Warm-up length
            <select
              value={session.warmupLength ?? "standard"}
              onChange={(event) => {
                const length = event.target.value as WarmupLength;
                const warmup = generateWarmup(
                  session.exercises,
                  length,
                  profile,
                ).map((step) => {
                  const prior = session.warmup.find(
                    (item) => item.id === step.id,
                  );
                  return prior && (prior.status !== "pending" || prior.swapped)
                    ? prior
                    : step;
                });
                update({ warmupLength: length, warmup });
              }}
            >
              <option value="quick">Quick</option>
              <option value="standard">Standard</option>
              <option value="extended">Extended</option>
            </select>
          </label>
          {profile.restrictions && (
            <p className="muted small">
              Your movement preferences: {profile.restrictions}
            </p>
          )}
          {session.warmup.map((step, index) => {
            const move = step.swapped ? step.alternate : step;
            const patch = (change: Partial<typeof step>) =>
              update({
                warmup: session.warmup.map((item) =>
                  item.id === step.id ? { ...item, ...change } : item,
                ),
              });
            return (
              <article className="panel step" key={step.id}>
                <div className="tile-icon">
                  {step.status === "done" ? <Check size={19} /> : index + 1}
                </div>
                <div className="grow">
                  <h3>{move.name}</h3>
                  <p className="small accent">
                    {move.dose}
                    {step.status === "skipped" ? " · Skipped" : ""}
                  </p>
                  <p className="muted">{move.cue}</p>
                  <details className="local-details">
                    <summary>Edit step</summary>
                    <label className="field">
                      Duration or reps
                      <input
                        maxLength={80}
                        value={move.dose}
                        onChange={(event) =>
                          patch(
                            step.swapped
                              ? {
                                  alternate: {
                                    ...move,
                                    dose: event.target.value,
                                  },
                                }
                              : { dose: event.target.value },
                          )
                        }
                      />
                    </label>
                    <label className="field">
                      Instructions
                      <input
                        maxLength={240}
                        value={move.cue}
                        onChange={(event) =>
                          patch(
                            step.swapped
                              ? {
                                  alternate: {
                                    ...move,
                                    cue: event.target.value,
                                  },
                                }
                              : { cue: event.target.value },
                          )
                        }
                      />
                    </label>
                  </details>
                  <div className="actions">
                    <button
                      className="secondary"
                      onClick={() =>
                        patch({
                          status: step.status === "done" ? "pending" : "done",
                        })
                      }
                    >
                      {step.status === "done"
                        ? "Undo completion"
                        : "Mark complete"}
                    </button>
                    <button
                      className="text-button"
                      onClick={() =>
                        patch({ swapped: !step.swapped, status: "pending" })
                      }
                    >
                      <Repeat2 size={15} /> Swap
                    </button>
                    <button
                      className="text-button"
                      onClick={() =>
                        patch({
                          status:
                            step.status === "skipped" ? "pending" : "skipped",
                        })
                      }
                    >
                      {step.status === "skipped" ? "Undo skip" : "Skip"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
          <button
            className="primary"
            onClick={() => update({ stage: "strength" })}
          >
            Begin strength training <ArrowRight size={17} />
          </button>
        </section>
      )}
      {session.stage === "strength" && (
        <section className="flow">
          <div className="panel session-meter">
            <div className="section-title">
              <strong>
                {count} of {total} sets completed
              </strong>
              {resting > 0 && (
                <span className="inline">
                  <Clock3 size={16} /> Rest {Math.floor(resting / 60)}:
                  {String(resting % 60).padStart(2, "0")}{" "}
                  <button
                    className="text-button"
                    onClick={() => update({ restUntil: undefined })}
                  >
                    Skip
                  </button>
                </span>
              )}
            </div>
            <progress value={count} max={total} aria-label="Sets completed" />
          </div>
          {session.exercises.map((move, index) => (
            <article className="panel flow" key={move.id}>
              <div>
                <div className="eyebrow">{move.exercise.muscle}</div>
                <h3>{move.exercise.name}</h3>
                <p className="muted">
                  {move.exercise.previous
                    ? `Previous: ${toDisplay(move.exercise.previous[0], units)} ${units} × ${move.exercise.previous[1]} reps`
                    : "No previous sets for this profile."}
                </p>
                {move.planned &&
                  move.exercise.mode !== "timed" &&
                  move.exercise.mode !== "distance" && (
                    <p className="small accent">
                      Target: {move.planned.sets} × {move.planned.reps}
                      {move.planned.weightLb > 0
                        ? " @ " +
                          toDisplay(move.planned.weightLb, units) +
                          " " +
                          units
                        : ""}
                    </p>
                  )}
              </div>
              <div className="sets">
                <span>SET</span>
                <span>
                  {move.exercise.mode === "distance"
                    ? "DISTANCE (m)"
                    : move.exercise.mode === "assisted"
                      ? `ASSIST (${units})`
                      : ["timed", "bodyweight"].includes(
                            move.exercise.mode ?? "",
                          )
                        ? ""
                        : `WEIGHT (${units})`}
                </span>
                <span>
                  {move.exercise.mode === "timed" ||
                  move.exercise.mode === "distance"
                    ? "SECONDS"
                    : "REPS"}
                </span>
                <span>DONE</span>
                {move.sets.map((set, index) => (
                  <div className="set-row" key={set.id}>
                    <strong>{index + 1}</strong>
                    {move.exercise.mode === "distance" ? (
                      <input
                        type="number"
                        min="0"
                        step="any"
                        inputMode="decimal"
                        aria-label={`${move.exercise.name} set ${index + 1} distance in meters`}
                        value={set.meters ?? ""}
                        onChange={(event) =>
                          updateSet(move.id, set.id, {
                            meters:
                              event.target.value === ""
                                ? undefined
                                : Math.max(0, Number(event.target.value)),
                          })
                        }
                      />
                    ) : move.exercise.mode === "timed" ||
                      move.exercise.mode === "bodyweight" ? (
                      <span />
                    ) : (
                      <input
                        aria-label={`${move.exercise.name} set ${index + 1} weight`}
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="any"
                        value={toDisplay(set.weightLb, units) || ""}
                        placeholder="0"
                        onChange={(e) =>
                          updateSet(move.id, set.id, {
                            weightLb: toPounds(
                              Math.max(0, Number(e.target.value)),
                              units,
                            ),
                          })
                        }
                      />
                    )}
                    {move.exercise.mode === "timed" ||
                    move.exercise.mode === "distance" ? (
                      <input
                        type="number"
                        min="0"
                        inputMode="numeric"
                        aria-label={`${move.exercise.name} set ${index + 1} seconds`}
                        value={set.seconds ?? ""}
                        onChange={(event) =>
                          updateSet(move.id, set.id, {
                            seconds:
                              event.target.value === ""
                                ? undefined
                                : Math.max(
                                    0,
                                    Math.trunc(Number(event.target.value)),
                                  ),
                          })
                        }
                      />
                    ) : (
                      <input
                        aria-label={`${move.exercise.name} set ${index + 1} reps`}
                        type="number"
                        inputMode="numeric"
                        min="0"
                        value={set.reps || ""}
                        onChange={(e) =>
                          updateSet(move.id, set.id, {
                            reps: Math.max(
                              0,
                              Math.trunc(Number(e.target.value)),
                            ),
                          })
                        }
                      />
                    )}
                    <button
                      className={set.done ? "check checked" : "check"}
                      aria-label={`${move.exercise.name} set ${index + 1} complete`}
                      aria-pressed={set.done}
                      onClick={() =>
                        updateSet(move.id, set.id, { done: !set.done })
                      }
                    >
                      <Check size={18} />
                    </button>
                  </div>
                ))}
              </div>
              <details className="local-details exercise-options">
                <summary>Set types, effort, and notes</summary>
                <label className="field">
                  Exercise notes
                  <textarea
                    maxLength={1000}
                    value={move.notes ?? ""}
                    onChange={(event) =>
                      update({
                        exercises: session.exercises.map((item) =>
                          item.id === move.id
                            ? { ...item, notes: event.target.value }
                            : item,
                        ),
                      })
                    }
                  />
                </label>
                {move.sets.map((set, index) => (
                  <div className="actions" key={set.id}>
                    <label className="field">
                      Set {index + 1} type
                      <select
                        value={set.type ?? "working"}
                        onChange={(event) =>
                          updateSet(move.id, set.id, {
                            type: event.target.value as ExerciseSet["type"],
                          })
                        }
                      >
                        <option value="working">Working</option>
                        <option value="warmup">Warm-up</option>
                        <option value="drop">Drop</option>
                        <option value="failure">Failure</option>
                      </select>
                    </label>
                    <label className="field">
                      Set {index + 1} effort (1–10)
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={set.effort ?? ""}
                        onChange={(event) =>
                          updateSet(move.id, set.id, {
                            effort:
                              event.target.value === ""
                                ? undefined
                                : Math.min(
                                    10,
                                    Math.max(1, Number(event.target.value)),
                                  ),
                          })
                        }
                      />
                    </label>
                  </div>
                ))}
              </details>
              <div className="exercise-feedback" role="status">
                {celebratedExercise === move.id && (
                  <div className="exercise-celebration">
                    <span className="celebration-icon" aria-hidden="true">
                      {ducks && index % 2 === 0 ? "🦆" : <Sparkles size={19} />}
                    </span>
                    <div>
                      <strong>{move.exercise.name} complete!</strong>
                      <p>{encouragements[index % encouragements.length]}</p>
                    </div>
                  </div>
                )}
              </div>
            </article>
          ))}
          <button
            className="primary"
            onClick={() => update({ stage: "cooldown" })}
          >
            Continue to cool-down <ArrowRight size={17} />
          </button>
          <button
            className="text-button"
            onClick={() => update({ stage: "warmup" })}
          >
            Back to warm-up
          </button>
        </section>
      )}
      {session.stage === "cooldown" && (
        <section className="panel flow">
          <h2>Cool down</h2>
          <p className="muted">
            Take an easy two-minute walk and let your breathing settle. This
            step is optional.
          </p>
          <button
            className="secondary"
            aria-pressed={session.cooldownDone}
            onClick={() => update({ cooldownDone: !session.cooldownDone })}
          >
            {session.cooldownDone
              ? "✓ Cool-down complete"
              : "Mark cool-down complete"}
          </button>
          <div className="actions">
            <button className="primary" onClick={finish}>
              Save workout <Check size={17} />
            </button>
            <button
              className="text-button"
              onClick={() => update({ stage: "strength" })}
            >
              Back to strength
            </button>
          </div>
        </section>
      )}
      <button className="text-button danger discard" onClick={discard}>
        Discard workout
      </button>
    </>
  );
}
