import { useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  Dumbbell,
  Flame,
  House,
  Plus,
  Settings2,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import {
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useNavigate,
  useParams,
} from "react-router-dom";
import { activities, routines, startSession } from "./demo";
import { completedSets, toDisplay, toPounds, volume } from "./model";
import type {
  WorkspaceData,
  Exercise,
  Profile,
  RoutineTemplate,
  Settings,
  WorkoutSession,
} from "./model";
import { Workout } from "./Workout";
import { catalog } from "./catalog";
import { workspaceStorage } from "./storage";
import {
  BackupControls,
  ProfileManager,
  downloadBackup,
} from "./LocalControls";

const nav = [
  { path: "/", label: "Home", icon: House },
  { path: "/workouts", label: "Workouts", icon: Dumbbell },
  { path: "/exercises", label: "Exercises", icon: BookOpen },
  { path: "/progress", label: "Progress", icon: ChartNoAxesCombined },
  { path: "/settings", label: "Settings", icon: Settings2 },
];
const sampleTrend = [
  { day: "Mon", sessions: 1 },
  { day: "Tue", sessions: 1 },
  { day: "Wed", sessions: 2 },
  { day: "Thu", sessions: 2 },
  { day: "Fri", sessions: 3 },
  { day: "Sat", sessions: 3 },
  { day: "Sun", sessions: 3 },
];
const archiveTimestamp = () => Date.now();

function Avatar({ profile }: { profile: Profile }) {
  return (
    <span className="avatar" style={{ background: profile.color }}>
      {profile.photo ? (
        <img className="avatar-image" src={profile.photo} alt="" />
      ) : (
        profile.initials
      )}
    </span>
  );
}
function PageHead({
  kicker,
  title,
  children,
}: {
  kicker: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-head">
      <div className="eyebrow">{kicker}</div>
      <h1>{title}</h1>
      {children}
    </div>
  );
}
function Brand() {
  return (
    <Link className="brand" to="/">
      <span className="brand-mark">
        <Dumbbell size={23} />
      </span>
      <span>
        Joy<strong>Strong</strong>
        <small>FAMILY FITNESS</small>
      </span>
    </Link>
  );
}
function duration(session: WorkoutSession) {
  return Math.max(
    1,
    Math.round(
      ((session.completedAt ?? Date.now()) - session.startedAt) / 60000,
    ),
  );
}
function DashboardMetrics({
  history,
  sample,
}: {
  history: WorkoutSession[];
  sample: boolean;
}) {
  const [now] = useState(Date.now);
  const week = history.filter(
    (session) => now - (session.completedAt ?? 0) < 7 * 86400000,
  );
  const values = [
    {
      icon: Dumbbell,
      label: "Workouts this week",
      value: String(week.length + (sample ? 3 : 0)),
      tone: "mint",
    },
    {
      icon: Clock3,
      label: "Training minutes",
      value: String(
        week.reduce((sum, item) => sum + duration(item), 0) +
          (sample ? 104 : 0),
      ),
      tone: "gold",
    },
    {
      icon: Target,
      label: "Completed sets",
      value: String(
        week.reduce((sum, item) => sum + completedSets(item).length, 0) +
          (sample ? 27 : 0),
      ),
      tone: "lilac",
    },
  ];
  return (
    <div className="metrics">
      {values.map(({ icon: Icon, label, value, tone }) => (
        <div className="panel metric" key={label}>
          <span className={`tile-icon ${tone}`}>
            <Icon size={19} />
          </span>
          <div>
            <strong>{value}</strong>
            <p>{label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
function ActivityList({
  history,
  sample,
}: {
  history: WorkoutSession[];
  sample: boolean;
}) {
  const items = [
    ...history.slice(0, 4).map((item) => ({
      id: item.id,
      title: item.name,
      date: new Date(item.completedAt ?? item.startedAt).toLocaleDateString(),
      minutes: duration(item),
      saved: true,
    })),
    ...(sample ? activities.map((item) => ({ ...item, saved: false })) : []),
  ].slice(0, 4);
  return (
    <div className="panel activity-list">
      {items.length ? (
        items.map((item) => (
          <Link
            className="activity-row"
            key={item.id}
            to={item.saved ? `/summary/${item.id}` : "/progress"}
          >
            <span className="tile-icon">
              <Dumbbell size={18} />
            </span>
            <span className="grow">
              <strong>{item.title}</strong>
              <small>
                {item.date} · {item.minutes} min
              </small>
            </span>
            <ChevronRight size={17} />
          </Link>
        ))
      ) : (
        <p className="muted empty">Saved workouts will appear here.</p>
      )}
    </div>
  );
}
function Builder({
  initial,
  units,
  exercises,
  archived,
  save,
}: {
  initial: RoutineTemplate | undefined;
  units: Settings["units"];
  exercises: Exercise[];
  archived: string[];
  save: (routine: RoutineTemplate) => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [moves, setMoves] = useState(initial?.exercises ?? []);
  const available = exercises.filter((item) => !archived.includes(item.id));
  const [exerciseId, setExerciseId] = useState(available[0]?.id ?? "");
  const [days, setDays] = useState(initial?.days ?? []);
  return (
    <>
      <PageHead
        kicker="WORKOUTS"
        title={initial ? "Edit routine" : "Create a routine"}
      />
      <form
        className="panel flow"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim() && moves.length)
            save({
              id: initial?.id || crypto.randomUUID(),
              name: name.trim(),
              description: "Custom routine",
              minutes: Math.max(10, moves.length * 10),
              exercises: moves,
              days,
            });
        }}
      >
        <label className="field">
          Routine name
          <input
            required
            maxLength={70}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Friday strength"
          />
        </label>
        <fieldset className="field">
          <legend>Show on these days</legend>
          <div className="actions">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
              (day, index) => (
                <label className="day-choice" key={day}>
                  <input
                    type="checkbox"
                    checked={days.includes(index)}
                    onChange={(e) =>
                      setDays(
                        e.target.checked
                          ? [...days, index]
                          : days.filter((value) => value !== index),
                      )
                    }
                  />{" "}
                  {day}
                </label>
              ),
            )}
          </div>
        </fieldset>
        {moves.map((move, index) => {
          const patch = (change: Partial<typeof move>) =>
            setMoves(
              moves.map((item, i) =>
                i === index ? { ...item, ...change } : item,
              ),
            );
          const mode = exercises.find(
            (item) => item.id === move.exerciseId,
          )?.mode;
          const fields =
            mode === "distance"
              ? ([
                  ["sets", "Sets"],
                  ["seconds", "Seconds"],
                  ["meters", "Meters"],
                ] as const)
              : mode === "timed"
                ? ([
                    ["sets", "Sets"],
                    ["seconds", "Seconds"],
                  ] as const)
                : mode === "bodyweight"
                  ? ([
                      ["sets", "Sets"],
                      ["reps", "Reps"],
                    ] as const)
                  : ([
                      ["sets", "Sets"],
                      ["reps", "Reps"],
                      [
                        "weightLb",
                        mode === "assisted"
                          ? `Assist (${units})`
                          : `Weight (${units})`,
                      ],
                    ] as const);
          const reorder = (offset: number) => {
            const next = [...moves];
            [next[index], next[index + offset]] = [
              next[index + offset],
              next[index],
            ];
            setMoves(next);
          };
          return (
            <div className="builder-row" key={index}>
              <label className="field">
                Exercise
                <select
                  value={move.exerciseId}
                  onChange={(e) => patch({ exerciseId: e.target.value })}
                >
                  {exercises
                    .filter(
                      (item) =>
                        item.id === move.exerciseId ||
                        !archived.includes(item.id),
                    )
                    .map((exercise) => (
                      <option key={exercise.id} value={exercise.id}>
                        {exercise.name}
                      </option>
                    ))}
                </select>
              </label>
              <div className="builder-inputs">
                {fields.map(([key, label]) => (
                  <label className="field" key={key}>
                    {label}
                    <input
                      required
                      type="number"
                      min={key === "weightLb" || key === "meters" ? 0 : 1}
                      max={
                        key === "sets" ? 20 : key === "reps" ? 999 : undefined
                      }
                      step={key === "weightLb" || key === "meters" ? "any" : 1}
                      value={
                        key === "weightLb"
                          ? toDisplay(move[key], units)
                          : (move[key] ?? (key === "seconds" ? 30 : 0))
                      }
                      onChange={(e) =>
                        patch({
                          [key]:
                            key === "weightLb"
                              ? toPounds(Number(e.target.value), units)
                              : Number(e.target.value),
                        })
                      }
                    />
                  </label>
                ))}
              </div>
              <div className="actions">
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Move exercise ${index + 1} up`}
                  disabled={!index}
                  onClick={() => reorder(-1)}
                >
                  <ArrowUp size={16} />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Move exercise ${index + 1} down`}
                  disabled={index === moves.length - 1}
                  onClick={() => reorder(1)}
                >
                  <ArrowDown size={16} />
                </button>
                <button
                  type="button"
                  className="icon-button danger"
                  aria-label={`Remove exercise ${index + 1}`}
                  onClick={() => setMoves(moves.filter((_, i) => i !== index))}
                >
                  <X size={17} />
                </button>
              </div>
            </div>
          );
        })}
        <div className="actions">
          <select
            aria-label="Exercise to add"
            value={exerciseId}
            onChange={(e) => setExerciseId(e.target.value)}
          >
            {available.map((exercise) => (
              <option key={exercise.id} value={exercise.id}>
                {exercise.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="secondary"
            disabled={!exerciseId}
            onClick={() =>
              setMoves([
                ...moves,
                { exerciseId, sets: 3, reps: 10, weightLb: 0 },
              ])
            }
          >
            <Plus size={16} /> Add exercise
          </button>
        </div>
        <button className="primary" disabled={!moves.length || !name.trim()}>
          Save routine <Check size={17} />
        </button>
      </form>
    </>
  );
}
function BuilderRoute({
  custom,
  units,
  exercises,
  archived,
  save,
}: {
  custom: RoutineTemplate[];
  units: Settings["units"];
  exercises: Exercise[];
  archived: string[];
  save: (routine: RoutineTemplate) => void;
}) {
  const { id } = useParams();
  const preset = routines.find((item) => item.id === id);
  const initial =
    custom.find((item) => item.id === id) ??
    (preset ? { ...preset, id: "" } : undefined);
  if (id && !initial) return <Navigate to="/workouts" replace />;
  return (
    <Builder
      key={id ?? "new"}
      initial={initial}
      units={units}
      exercises={exercises}
      archived={archived}
      save={save}
    />
  );
}
function Library({
  history,
  sample,
  units,
  exercises,
  archived,
  favorites,
  onFavorite,
  onArchive,
  onCreate,
}: {
  history: WorkoutSession[];
  sample: boolean;
  units: Settings["units"];
  exercises: Exercise[];
  archived: string[];
  favorites: string[];
  onFavorite: (id: string) => void;
  onArchive: (id: string) => void;
  onCreate: (exercise: Exercise) => void;
}) {
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState("All muscles");
  const [selected, setSelected] = useState<string | null>(null);
  const [equipment, setEquipment] = useState("All equipment");
  const [view, setView] = useState("Available");
  const [adding, setAdding] = useState(false);
  const recent = new Set(
    history.flatMap((session) =>
      session.exercises
        .filter((move) => move.sets.some((set) => set.done))
        .map((move) => move.exercise.id),
    ),
  );
  const filtered = exercises.filter(
    (item) =>
      item.name.toLowerCase().includes(query.trim().toLowerCase()) &&
      (muscle === "All muscles" ||
        item.muscle === muscle ||
        item.secondaryMuscles?.includes(muscle)) &&
      (equipment === "All equipment" || item.equipment === equipment) &&
      (view === "Archived"
        ? archived.includes(item.id)
        : !archived.includes(item.id)) &&
      (view !== "Favorites" || favorites.includes(item.id)) &&
      (view !== "Recently logged" || recent.has(item.id)),
  );
  return (
    <>
      <PageHead kicker="EXERCISE LIBRARY" title="Find a movement" />
      <button
        className="secondary library-add"
        aria-expanded={adding}
        onClick={() => setAdding(!adding)}
      >
        <Plus size={16} /> Custom exercise
      </button>
      {adding && (
        <form
          className="panel flow local-controls"
          onSubmit={(event) => {
            event.preventDefault();
            const fields = new FormData(event.currentTarget);
            const name = String(fields.get("name")).trim();
            if (!name) return;
            onCreate({
              id: crypto.randomUUID(),
              name,
              muscle: String(fields.get("muscle")).trim(),
              equipment: String(fields.get("equipment")).trim(),
              mode: fields.get("mode") as Exercise["mode"],
              cue: String(fields.get("cue")).trim(),
            });
            setQuery(name);
            setView("Available");
            setEquipment("All equipment");
            setMuscle("All muscles");
            setAdding(false);
          }}
        >
          <label className="field">
            Exercise name
            <input name="name" required maxLength={80} />
          </label>
          <label className="field">
            Muscle group
            <input name="muscle" required maxLength={60} />
          </label>
          <label className="field">
            Equipment
            <input name="equipment" required maxLength={60} />
          </label>
          <label className="field">
            Tracking
            <select name="mode">
              {["weighted", "bodyweight", "assisted", "timed", "distance"].map(
                (mode) => (
                  <option key={mode}>{mode}</option>
                ),
              )}
            </select>
          </label>
          <label className="field">
            Technique cue
            <input name="cue" maxLength={240} />
          </label>
          <button className="primary">Save exercise</button>
        </form>
      )}
      <div className="actions filters">
        <input
          aria-label="Search exercises"
          placeholder="Search exercises…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          aria-label="Filter by muscle"
          value={muscle}
          onChange={(e) => setMuscle(e.target.value)}
        >
          {[
            "All muscles",
            ...new Set(exercises.map((item) => item.muscle)),
          ].map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </div>
      <div className="actions filters">
        <select
          aria-label="Filter by equipment"
          value={equipment}
          onChange={(e) => setEquipment(e.target.value)}
        >
          {[
            "All equipment",
            ...new Set(exercises.map((item) => item.equipment)),
          ].map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select
          aria-label="Exercise view"
          value={view}
          onChange={(e) => setView(e.target.value)}
        >
          {["Available", "Favorites", "Recently logged", "Archived"].map(
            (item) => (
              <option key={item}>{item}</option>
            ),
          )}
        </select>
      </div>
      <div className="panel activity-list">
        {filtered.map((item) => {
          const records = history.flatMap((session) =>
            session.exercises
              .filter(
                (move) =>
                  move.exercise.id === item.id &&
                  move.sets.some((set) => set.done),
              )
              .map((move) => ({ session, move })),
          );
          return (
            <div key={item.id}>
              <button
                className="activity-row"
                aria-expanded={selected === item.id}
                onClick={() =>
                  setSelected(selected === item.id ? null : item.id)
                }
              >
                <span className="tile-icon">
                  <Dumbbell size={18} />
                </span>
                <span className="grow">
                  <strong>{item.name}</strong>
                  <small>
                    {item.muscle} · {item.equipment}
                  </small>
                </span>
                <ChevronDown size={17} />
              </button>
              {selected === item.id && (
                <div className="exercise-detail">
                  <p>{item.cue}</p>
                  <p className="muted small">
                    {item.mode ?? "weighted"}
                    {item.secondaryMuscles?.length
                      ? ` · Also works ${item.secondaryMuscles.join(", ")}`
                      : ""}
                  </p>
                  <div className="actions">
                    <button
                      className="secondary"
                      onClick={() => onFavorite(item.id)}
                    >
                      {favorites.includes(item.id)
                        ? "Remove favorite"
                        : "Add favorite"}
                    </button>
                    <button
                      className="text-button"
                      onClick={() => onArchive(item.id)}
                    >
                      {archived.includes(item.id)
                        ? "Restore exercise"
                        : "Archive exercise"}
                    </button>
                  </div>
                  <h3>Recent sets</h3>
                  {records.length ? (
                    records.slice(0, 3).map(({ session, move }) => (
                      <p key={move.id}>
                        {new Date(
                          session.completedAt ?? session.startedAt,
                        ).toLocaleDateString()}{" "}
                        ·{" "}
                        {move.sets
                          .filter((set) => set.done)
                          .map((set) =>
                            move.exercise.mode === "timed"
                              ? `${set.seconds ?? 0} sec`
                              : move.exercise.mode === "distance"
                                ? `${set.meters ?? 0} m · ${set.seconds ?? 0} sec`
                                : move.exercise.mode === "bodyweight"
                                  ? `${set.reps} reps`
                                  : `${toDisplay(set.weightLb, units)} ${units}${move.exercise.mode === "assisted" ? " assist" : ""} × ${set.reps}`,
                          )
                          .join(", ")}
                      </p>
                    ))
                  ) : (
                    <p className="muted">
                      {sample && item.previous
                        ? `Sample: ${toDisplay(item.previous[0], units)} ${units} × ${item.previous[1]}`
                        : "No logged sets yet."}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {!filtered.length && (
          <p className="empty muted">No exercises match that search.</p>
        )}
      </div>
    </>
  );
}
function Summary({
  history,
  settings,
}: {
  history: WorkoutSession[];
  settings: Settings;
}) {
  const { id } = useParams();
  const session = history.find((item) => item.id === id);
  if (!session) return <Navigate to="/" replace />;
  const sets = completedSets(session).length;
  return (
    <>
      <PageHead
        kicker="SESSION SUMMARY"
        title={sets ? "Workout complete!" : "Session complete"}
      />
      <section className="panel flow">
        <span className="tile-icon">
          <Check size={20} />
        </span>
        <h2>{session.name}</h2>
        <p className="muted">
          {duration(session)} min · {sets} completed sets ·{" "}
          {toDisplay(volume(session), settings.units).toLocaleString()}{" "}
          {settings.units} volume
        </p>
        {settings.faith && sets > 0 && (
          <p className="accent">Keep going. James 1:2–4</p>
        )}
        {settings.ducks && sets > 0 && (
          <p>
            <span aria-hidden="true">🐤</span> One workout closer.
          </p>
        )}
        <Link className="primary" to="/progress">
          Review progress <ArrowRight size={17} />
        </Link>
      </section>
    </>
  );
}
export function App() {
  const [loaded, setLoaded] =
    useState<Awaited<ReturnType<typeof workspaceStorage.load>>>();
  const [error, setError] = useState(false);
  useEffect(() => {
    let mounted = true;
    workspaceStorage
      .load(() =>
        JSON.parse(localStorage.getItem("joystrong-preview-v1") ?? "null"),
      )
      .then((record) => {
        if (mounted) setLoaded(record);
      })
      .catch(() => {
        if (mounted) setError(true);
      });
    return () => {
      mounted = false;
    };
  }, []);
  if (!loaded)
    return (
      <div className="welcome">
        <Brand />
        <section className="panel flow">
          <h1>
            {error ? "Couldn’t open local storage" : "Opening JoyStrong…"}
          </h1>
          {error && (
            <>
              <p className="muted">
                Check that this browser allows site storage and try again.
              </p>
              <button
                className="primary"
                onClick={() => window.location.reload()}
              >
                Try again
              </button>
            </>
          )}
        </section>
      </div>
    );
  return <Workspace initial={loaded.data} initialRevision={loaded.revision} />;
}

function Workspace({
  initial,
  initialRevision,
}: {
  initial: WorkspaceData;
  initialRevision: number;
}) {
  const [data, renderData] = useState(initial);
  const latest = useRef(initial);
  const revision = useRef(initialRevision);
  const writes = useRef(Promise.resolve());
  const counter = useRef(0);
  const [pick, setPick] = useState(false);
  const [managing, setManaging] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "error">(
    "saved",
  );
  const [storageError, setStorageError] = useState("");
  const navigate = useNavigate();
  const profile = data.profiles.find(
    (item) => item.id === data.profileId && !item.archivedAt,
  );
  const session = profile ? data.active[profile.id] : undefined;
  const history = profile
    ? data.history.filter((item) => item.profileId === profile.id)
    : [];
  const custom = profile ? (data.custom[profile.id] ?? []) : [];
  const sample = profile?.id === "chris";
  const sampleDashboard = sample && history.length === 0;
  const units = profile?.units ?? data.settings.units;
  const exercises = [
    ...catalog,
    ...(profile ? (data.customExercises[profile.id] ?? []) : []),
  ];
  const archived = profile ? (data.archivedExercises[profile.id] ?? []) : [];
  const favorites = profile ? (data.favorites[profile.id] ?? []) : [];
  function persist(next: WorkspaceData) {
    const ticket = ++counter.current;
    setSaveStatus("saving");
    writes.current = writes.current.then(async () => {
      if (ticket !== counter.current) return;
      try {
        revision.current = await workspaceStorage.save(next, revision.current);
        if (ticket === counter.current) setSaveStatus("saved");
      } catch (error) {
        if (ticket !== counter.current) return;
        setStorageError(
          error instanceof Error
            ? error.message
            : "Check available storage and try again.",
        );
        setSaveStatus("error");
      }
    });
  }
  function setData(change: (current: WorkspaceData) => WorkspaceData) {
    const next = change(latest.current);
    latest.current = next;
    renderData(next);
    persist(next);
  }
  function saveProfile(person: Profile) {
    setData((current) => ({
      ...current,
      profiles: current.profiles.some((item) => item.id === person.id)
        ? current.profiles.map((item) =>
            item.id === person.id ? person : item,
          )
        : [...current.profiles, person],
    }));
  }
  function archiveProfile(person: Profile) {
    saveProfile({
      ...person,
      archivedAt: person.archivedAt ? undefined : archiveTimestamp(),
    });
  }
  function restore(backup: WorkspaceData) {
    setData(() => backup);
    navigate("/");
  }
  const saveFeedback =
    saveStatus === "error" ? (
      <div className="notice" role="alert">
        <p>Changes are only in this open tab. {storageError}</p>
        <div className="actions">
          <button className="secondary" onClick={() => persist(latest.current)}>
            Retry save
          </button>
          <button
            className="secondary"
            onClick={() => downloadBackup(latest.current)}
          >
            Download current data
          </button>
        </div>
      </div>
    ) : null;
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = data.settings.theme;
    root.dataset.motion = data.settings.reducedMotion ? "reduce" : "system";
  }, [data.settings.theme, data.settings.reducedMotion]);
  function select(item: Profile) {
    setData((current) => ({ ...current, profileId: item.id }));
    setPick(false);
    navigate("/");
  }
  function begin(routine: RoutineTemplate) {
    if (!profile) return;
    if (!session) {
      const draft = startSession(routine, profile.id, exercises, profile);
      for (const move of draft.exercises) {
        const prior = history
          .flatMap((item) => item.exercises)
          .find(
            (item) =>
              item.exercise.id === move.exercise.id &&
              item.sets.some((set) => set.done && set.type !== "warmup"),
          );
        const last = prior?.sets
          .filter((set) => set.done && set.type !== "warmup")
          .at(-1);
        if (
          last &&
          move.exercise.mode !== "timed" &&
          move.exercise.mode !== "distance"
        )
          move.exercise.previous = [last.weightLb, last.reps];
      }
      setData((current) => ({
        ...current,
        active: { ...current.active, [profile.id]: draft },
      }));
    }
    navigate("/session");
  }
  function update(change: Partial<WorkoutSession>) {
    if (!profile) return;
    setData((current) => {
      const active = current.active[profile.id];
      return active
        ? {
            ...current,
            active: {
              ...current.active,
              [profile.id]: { ...active, ...change },
            },
          }
        : current;
    });
  }
  function finish() {
    if (!profile || !session) return;
    setData((current) => {
      const active = { ...current.active };
      const draft = active[profile.id];
      if (!draft) return current;
      delete active[profile.id];
      return {
        ...current,
        active,
        history: [{ ...draft, completedAt: Date.now() }, ...current.history],
      };
    });
    navigate(`/summary/${session.id}`);
  }
  function discard() {
    if (!profile || !window.confirm("Discard this workout?")) return;
    setData((current) => {
      const active = { ...current.active };
      delete active[profile.id];
      return { ...current, active };
    });
    navigate("/");
  }
  function settings(change: Partial<Settings>) {
    setData((current) => ({
      ...current,
      settings: { ...current.settings, ...change },
    }));
  }
  if (managing)
    return (
      <div className="welcome management">
        <Brand />
        <ProfileManager
          profiles={data.profiles}
          save={saveProfile}
          archive={archiveProfile}
          close={() => {
            setManaging(false);
            setPick(true);
          }}
        />
        <p className="muted" role="status">
          {saveStatus === "saving"
            ? "Saving on this device…"
            : saveStatus === "saved"
              ? "Saved on this device"
              : ""}
        </p>
        {saveFeedback}
      </div>
    );
  if (!profile || pick)
    return (
      <div className="welcome">
        <Brand />
        <section className="panel flow">
          <div className="eyebrow">FAMILY WORKSPACE</div>
          <h1>Who’s training?</h1>
          <p className="muted">
            Choose a profile to start or pick up a workout.
          </p>
          <div className="profile-list">
            {data.profiles
              .filter((item) => !item.archivedAt)
              .map((item) => (
                <button
                  className="activity-row"
                  key={item.id}
                  onClick={() => select(item)}
                >
                  <Avatar profile={item} />
                  <span className="grow">
                    <strong>{item.name}</strong>
                    {["chris", "joy", "amaris"].includes(item.id) && (
                      <small>Sample profile</small>
                    )}
                  </span>
                  <ChevronRight size={18} />
                </button>
              ))}
          </div>
          <button className="secondary" onClick={() => setManaging(true)}>
            Manage profiles
          </button>
          {saveFeedback}
          {profile && (
            <button className="text-button" onClick={() => setPick(false)}>
              <ArrowLeft size={16} /> Back to workout space
            </button>
          )}
        </section>
        <BackupControls data={data} restore={restore} />
        <p>Strength for Today. Growth for Tomorrow.</p>
      </div>
    );
  const today = new Date().getDay();
  const recommendation =
    custom.find((routine) => routine.days?.includes(today)) ?? routines[0];
  return (
    <div className="shell">
      <aside className="sidebar">
        <Brand />
        <nav aria-label="Main navigation">
          {nav.map(({ path, label, icon: Icon }) => (
            <NavLink key={path} to={path} end={path === "/"}>
              <Icon size={20} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="side-footer">
          <span>YOUR FAMILY WORKSPACE</span>
          <button className="profile-button" onClick={() => setPick(true)}>
            <Avatar profile={profile} />
            <span className="grow">
              {profile.name}
              <small>Switch profile</small>
            </span>
            <ChevronDown size={17} />
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="mobile-brand">
            <Brand />
          </div>
          <span className="preview" role="status">
            <span />{" "}
            {saveStatus === "saving"
              ? "Saving…"
              : saveStatus === "error"
                ? "Not saved"
                : "Saved on device"}
          </span>
          <button
            className="profile-button top-profile"
            aria-label="Switch profile"
            onClick={() => setPick(true)}
          >
            <Avatar profile={profile} />
            <span>{profile.name}</span>
            <ChevronDown size={15} />
          </button>
        </header>
        <main>
          {saveFeedback}
          <Routes>
            <Route
              path="/"
              element={
                <>
                  <PageHead
                    kicker="YOUR TRAINING SPACE"
                    title={`Let’s get stronger, ${profile.name}.`}
                  >
                    <p className="muted">
                      A little stronger every time you show up.
                    </p>
                  </PageHead>
                  <section className="hero">
                    <div className="hero-content">
                      <div className="eyebrow">
                        <Flame size={16} />{" "}
                        {session ? "IN PROGRESS" : "TODAY’S WORKOUT"}
                      </div>
                      <h2>{session?.name ?? recommendation.name}</h2>
                      <p>
                        {session
                          ? "Pick up where you left off."
                          : recommendation.description}
                      </p>
                      <div className="hero-details">
                        <span>
                          <Clock3 size={16} /> {recommendation.minutes} min
                        </span>
                        <span>
                          <Dumbbell size={16} />{" "}
                          {session?.exercises.length ??
                            recommendation.exercises.length}{" "}
                          exercises
                        </span>
                      </div>
                      <button
                        className="hero-button"
                        onClick={() => begin(recommendation)}
                      >
                        {session ? "Resume workout" : "Start workout"}{" "}
                        <ArrowRight size={17} />
                      </button>
                    </div>
                  </section>
                  <section className="dashboard-section">
                    <div className="section-title">
                      <h2>This week</h2>
                      <Link className="text-button accent" to="/progress">
                        View progress <ArrowRight size={16} />
                      </Link>
                    </div>
                    <DashboardMetrics
                      history={history}
                      sample={sampleDashboard}
                    />
                  </section>
                  <section className="dashboard-section">
                    <div className="section-title">
                      <h2>Recent activity</h2>
                      <Link className="text-button accent" to="/workouts">
                        All workouts <ArrowRight size={16} />
                      </Link>
                    </div>
                    <ActivityList history={history} sample={sampleDashboard} />
                  </section>
                </>
              }
            />
            <Route
              path="/workouts"
              element={
                <>
                  <PageHead kicker="YOUR TRAINING" title="Workouts" />
                  <div className="section-title">
                    <h2>Routines</h2>
                    <Link className="primary" to="/workouts/new">
                      <Plus size={17} /> Create routine
                    </Link>
                  </div>
                  <div className="routine-grid">
                    {[...routines, ...custom].map((routine) => (
                      <article className="panel flow" key={routine.id}>
                        <span className="tile-icon">
                          <Dumbbell size={19} />
                        </span>
                        <div>
                          <h3>{routine.name}</h3>
                          <p className="muted">{routine.description}</p>
                        </div>
                        <p className="small muted">
                          {routine.minutes} min · {routine.exercises.length}{" "}
                          exercises
                        </p>
                        <div className="actions">
                          <button
                            className="secondary"
                            onClick={() => begin(routine)}
                          >
                            {session
                              ? "Resume active workout"
                              : "Start routine"}{" "}
                            <ArrowRight size={16} />
                          </button>
                          <Link
                            className="text-button"
                            to={`/workouts/edit/${routine.id}`}
                          >
                            {custom.some((item) => item.id === routine.id)
                              ? "Edit"
                              : "Customize"}
                          </Link>
                          <button
                            className="text-button"
                            onClick={() =>
                              saveRoutine(
                                {
                                  ...routine,
                                  id: crypto.randomUUID(),
                                  name: `${routine.name.slice(0, 62)} copy`,
                                  days: [],
                                },
                                false,
                              )
                            }
                          >
                            Duplicate
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              }
            />
            <Route
              path="/workouts/new"
              element={
                <BuilderRoute
                  custom={custom}
                  units={units}
                  exercises={exercises}
                  archived={archived}
                  save={saveRoutine}
                />
              }
            />
            <Route
              path="/workouts/edit/:id"
              element={
                <BuilderRoute
                  custom={custom}
                  units={units}
                  exercises={exercises}
                  archived={archived}
                  save={saveRoutine}
                />
              }
            />
            <Route
              path="/session"
              element={
                session ? (
                  <Workout
                    key={session.id}
                    session={session}
                    units={units}
                    ducks={data.settings.ducks}
                    profile={profile}
                    update={update}
                    finish={finish}
                    discard={discard}
                  />
                ) : (
                  <div className="panel flow">
                    <h2>No active workout</h2>
                    <Link className="primary" to="/workouts">
                      Choose a routine
                    </Link>
                  </div>
                )
              }
            />
            <Route
              path="/summary/:id"
              element={
                <Summary
                  history={history}
                  settings={{ ...data.settings, units }}
                />
              }
            />
            <Route
              path="/exercises"
              element={
                <Library
                  key={profile.id}
                  history={history}
                  sample={sample}
                  units={units}
                  exercises={exercises}
                  archived={archived}
                  favorites={favorites}
                  onFavorite={(id) => toggleExercise("favorites", id)}
                  onArchive={(id) => toggleExercise("archivedExercises", id)}
                  onCreate={(exercise) =>
                    setData((current) => ({
                      ...current,
                      customExercises: {
                        ...current.customExercises,
                        [profile.id]: [
                          ...(current.customExercises[profile.id] ?? []),
                          exercise,
                        ],
                      },
                    }))
                  }
                />
              }
            />
            <Route
              path="/progress"
              element={
                <>
                  <PageHead kicker="YOUR TRAINING" title="Progress" />
                  <DashboardMetrics
                    history={history}
                    sample={sampleDashboard}
                  />
                  <section className="panel chart">
                    <div className="section-title">
                      <h2>
                        {sampleDashboard
                          ? "Sample workout trend"
                          : "Workouts over the last 7 days"}
                      </h2>
                      <Activity size={20} />
                    </div>
                    {sampleDashboard || history.length > 0 ? (
                      <ResponsiveContainer width="100%" height={190}>
                        <AreaChart
                          data={
                            sampleDashboard
                              ? sampleTrend
                              : Array.from({ length: 7 }, (_, index) => {
                                  const day = new Date();
                                  day.setDate(day.getDate() - 6 + index);
                                  return {
                                    day: day.toLocaleDateString(undefined, {
                                      weekday: "short",
                                    }),
                                    sessions: history.filter(
                                      (item) =>
                                        new Date(
                                          item.completedAt ?? item.startedAt,
                                        ).toDateString() === day.toDateString(),
                                    ).length,
                                  };
                                })
                          }
                        >
                          <XAxis
                            dataKey="day"
                            tickLine={false}
                            axisLine={false}
                          />
                          <Tooltip />
                          <Area
                            type="monotone"
                            dataKey="sessions"
                            stroke="#248675"
                            fill="#b9e0d7"
                            strokeWidth={3}
                            isAnimationActive={false}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <p className="muted">
                        Complete a workout to see your trend.
                      </p>
                    )}
                  </section>
                  <div className="section-title">
                    <h2>Workout history</h2>
                  </div>
                  <ActivityList history={history} sample={sampleDashboard} />
                </>
              }
            />
            <Route
              path="/settings"
              element={
                <>
                  <PageHead kicker="YOUR WORKSPACE" title="Settings" />
                  <div className="panel flow">
                    <h2>Preferences</h2>
                    <label className="setting">
                      Appearance
                      <select
                        value={data.settings.theme}
                        onChange={(e) =>
                          settings({
                            theme: e.target.value as Settings["theme"],
                          })
                        }
                      >
                        <option value="system">Follow system</option>
                        <option value="light">Light</option>
                        <option value="dark">Dark</option>
                      </select>
                    </label>
                    <label className="setting">
                      Weight units
                      <select
                        value={units}
                        onChange={(e) =>
                          saveProfile({
                            ...profile,
                            units: e.target.value as Settings["units"],
                          })
                        }
                      >
                        <option value="lb">Pounds</option>
                        <option value="kg">Kilograms</option>
                      </select>
                    </label>
                    {(
                      [
                        ["faith", "Faith encouragement"],
                        ["ducks", "Duck easter eggs"],
                        ["reducedMotion", "Reduce motion"],
                      ] as const
                    ).map(([key, label]) => (
                      <label className="setting" key={key}>
                        {label}
                        <input
                          type="checkbox"
                          checked={data.settings[key]}
                          onChange={(e) =>
                            settings({ [key]: e.target.checked })
                          }
                        />
                      </label>
                    ))}
                    <button
                      className="secondary"
                      onClick={() => setManaging(true)}
                    >
                      Manage profiles
                    </button>
                    <button className="secondary" onClick={() => setPick(true)}>
                      Switch profile <ChevronRight size={16} />
                    </button>
                  </div>
                  <BackupControls data={data} restore={restore} />
                  {data.settings.ducks && (
                    <p className="duck">
                      <Sparkles size={15} /> <span aria-hidden="true">🐤</span>{" "}
                      A little joy goes a long way.
                    </p>
                  )}
                </>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        {session && (
          <Link className="resume" to="/session">
            <Dumbbell size={18} />
            <span>{session.name}</span>
            <span>
              Resume <ArrowRight size={15} />
            </span>
          </Link>
        )}
        <nav className="bottom-nav" aria-label="Mobile navigation">
          {nav.map(({ path, label, icon: Icon }) => (
            <NavLink key={path} to={path} end={path === "/"}>
              <Icon size={20} />
              {label}
            </NavLink>
          ))}
        </nav>
        <footer className="footer">
          <CalendarDays size={15} /> Strength for Today. Growth for Tomorrow.
        </footer>
      </div>
    </div>
  );

  function toggleExercise(key: "favorites" | "archivedExercises", id: string) {
    if (!profile) return;
    setData((current) => {
      const list = current[key][profile.id] ?? [];
      return {
        ...current,
        [key]: {
          ...current[key],
          [profile.id]: list.includes(id)
            ? list.filter((item) => item !== id)
            : [...list, id],
        },
      };
    });
  }
  function saveRoutine(routine: RoutineTemplate, openList = true) {
    if (!profile) return;
    setData((current) => {
      const list = current.custom[profile.id] ?? [];
      return {
        ...current,
        custom: {
          ...current.custom,
          [profile.id]: list.some((item) => item.id === routine.id)
            ? list.map((item) => (item.id === routine.id ? routine : item))
            : [...list, routine],
        },
      };
    });
    if (openList) navigate("/workouts");
  }
}
