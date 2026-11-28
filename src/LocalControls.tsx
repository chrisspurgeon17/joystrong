import { useState } from "react";
import type { Profile, WorkspaceData } from "./model";
import { parseBackup } from "./storage";

export function downloadBackup(data: WorkspaceData) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "joystrong-backup.json";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function BackupControls({
  data,
  restore,
}: {
  data: WorkspaceData;
  restore: (data: WorkspaceData) => void;
}) {
  const [message, setMessage] = useState("");
  return (
    <section className="panel flow local-controls">
      <h2>Device backup</h2>
      <p className="muted">
        Backups include profiles, photos, routines, and workouts. Keep this file
        somewhere private.
      </p>
      <div className="actions">
        <button className="secondary" onClick={() => downloadBackup(data)}>
          Download backup
        </button>
        <label className="field">
          Restore backup
          <input
            type="file"
            accept=".json,application/json"
            onChange={async (event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (!file) return;
              setMessage("");
              try {
                if (file.size > 25 * 1024 * 1024)
                  throw new Error("File too large");
                const backup = parseBackup(JSON.parse(await file.text()));
                if (
                  window.confirm(
                    "Replace all profiles, routines, and workouts on this device with this backup?",
                  )
                ) {
                  restore(backup);
                  setMessage(
                    "Backup loaded. Check the save status for confirmation.",
                  );
                }
              } catch {
                setMessage(
                  "This file could not be restored. Choose a valid JoyStrong backup under 25 MB.",
                );
              }
            }}
          />
        </label>
      </div>
      <p role="status">{message}</p>
    </section>
  );
}

async function photoData(file: File): Promise<string> {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 12 * 1024 * 1024
  )
    throw new Error("Choose a JPG, PNG, or WebP under 12 MB.");
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 320 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not prepare the photo.");
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/webp", 0.82);
  } finally {
    bitmap.close();
  }
}

export function ProfileManager({
  profiles,
  save,
  archive,
  close,
}: {
  profiles: Profile[];
  save: (profile: Profile) => void;
  archive: (profile: Profile) => void;
  close: () => void;
}) {
  const [editing, setEditing] = useState<Profile | null>(null);
  const [error, setError] = useState("");
  const [loadingPhoto, setLoadingPhoto] = useState(false);
  const set = (change: Partial<Profile>) =>
    setEditing((current) => current && { ...current, ...change });
  function newProfile() {
    setError("");
    setEditing({
      id: crypto.randomUUID(),
      name: "",
      initials: "",
      color: "#d8ebe5",
      units: "lb",
      warmupLength: "standard",
    });
  }
  return (
    <section className="panel flow">
      <h1>Manage profiles</h1>
      <p className="muted">
        Profiles and photos stay in this browser. Archiving keeps the workout
        history.
      </p>
      <div className="profile-list">
        {profiles.map((profile) => (
          <div className="activity-row profile-manager-row" key={profile.id}>
            <strong className="grow">
              {profile.name}
              {profile.archivedAt ? " · Archived" : ""}
            </strong>
            <button
              className="secondary"
              aria-label={`Edit ${profile.name}`}
              disabled={loadingPhoto}
              onClick={() => {
                setError("");
                setEditing(profile);
              }}
            >
              Edit
            </button>
            <button
              className="text-button"
              aria-label={`${profile.archivedAt ? "Restore" : "Archive"} ${profile.name}`}
              onClick={() => {
                archive(profile);
                setEditing(null);
              }}
            >
              {profile.archivedAt ? "Restore" : "Archive"}
            </button>
          </div>
        ))}
      </div>
      <div className="actions">
        <button
          className="primary"
          onClick={newProfile}
          disabled={loadingPhoto}
        >
          Add profile
        </button>
        <button className="text-button" onClick={close}>
          Back to profiles
        </button>
      </div>
      {editing && (
        <form
          className="flow local-form"
          onSubmit={(event) => {
            event.preventDefault();
            const name = editing.name.trim();
            if (!name || loadingPhoto) return;
            const initials = name
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part[0])
              .join("")
              .toUpperCase();
            save({ ...editing, name, initials });
            setEditing(null);
          }}
        >
          <h2>
            {profiles.some((profile) => profile.id === editing.id)
              ? "Edit profile"
              : "New profile"}
          </h2>
          <label className="field">
            Display name
            <input
              required
              maxLength={60}
              value={editing.name}
              onChange={(e) => set({ name: e.target.value })}
            />
          </label>
          <label className="field">
            Profile photo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={loadingPhoto}
              onChange={async (e) => {
                const file = e.currentTarget.files?.[0];
                if (!file) return;
                setError("");
                setLoadingPhoto(true);
                try {
                  set({ photo: await photoData(file) });
                } catch (failure) {
                  setError(
                    failure instanceof Error
                      ? failure.message
                      : "Could not open this photo.",
                  );
                } finally {
                  setLoadingPhoto(false);
                }
              }}
            />
          </label>
          {editing.photo && (
            <div className="actions">
              <img
                className="avatar avatar-image"
                src={editing.photo}
                alt="Profile photo"
              />
              <button
                className="text-button"
                type="button"
                onClick={() => set({ photo: undefined })}
              >
                Remove photo
              </button>
            </div>
          )}
          <div className="builder-inputs">
            {(
              [
                ["age", "Age", 1, 120],
                ["heightCm", "Height (cm)", 20, 260],
                ["weightKg", "Weight (kg)", 1, 600],
              ] as const
            ).map(([key, label, min, max]) => (
              <label className="field" key={key}>
                {label}
                <input
                  type="number"
                  min={min}
                  max={max}
                  step={key === "age" ? 1 : "any"}
                  value={editing[key] ?? ""}
                  onChange={(e) =>
                    set({
                      [key]:
                        e.target.value === ""
                          ? undefined
                          : e.target.valueAsNumber,
                    })
                  }
                />
              </label>
            ))}
          </div>
          <label className="field">
            Preferred lifting units
            <select
              value={editing.units ?? "lb"}
              onChange={(e) =>
                set({ units: e.target.value as Profile["units"] })
              }
            >
              <option value="lb">Pounds</option>
              <option value="kg">Kilograms</option>
            </select>
          </label>
          <label className="field">
            Experience
            <select
              value={editing.experience ?? ""}
              onChange={(e) =>
                set({
                  experience: (e.target.value ||
                    undefined) as Profile["experience"],
                })
              }
            >
              <option value="">Choose if you like</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </label>
          <label className="field">
            Preferred warm-up
            <select
              value={editing.warmupLength ?? "standard"}
              onChange={(e) =>
                set({ warmupLength: e.target.value as Profile["warmupLength"] })
              }
            >
              <option value="quick">Quick</option>
              <option value="standard">Standard</option>
              <option value="extended">Extended</option>
            </select>
          </label>
          {(
            [
              ["goals", "Goals"],
              ["equipment", "Available equipment"],
              ["restrictions", "Movement preferences and restrictions"],
            ] as const
          ).map(([key, label]) => (
            <label className="field" key={key}>
              {label}
              <input
                maxLength={240}
                value={editing[key] ?? ""}
                onChange={(e) => set({ [key]: e.target.value })}
              />
            </label>
          ))}
          {error && (
            <p role="alert" className="notice">
              {error}
            </p>
          )}
          <button
            className="primary"
            disabled={!editing.name.trim() || loadingPhoto}
          >
            Save profile
          </button>
        </form>
      )}
    </section>
  );
}
