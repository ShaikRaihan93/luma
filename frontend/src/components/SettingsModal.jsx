import { useState } from "react";
import { Check, Lock, Download } from "lucide-react";

import { Dialog } from "./Shared";
import AccountPanel from "./AccountPanel";

export default function SettingsModal({
  me,
  catalog,
  onClose,
  update,
  notify,
}) {
  const [name, setName] = useState(me.name),
    [course, setCourse] = useState(me.course),
    [goal, setGoal] = useState(me.dailyGoal),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [recovery, setRecovery] = useState("");
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await update({ name: name.trim(), course, dailyGoal: Number(goal) });
      notify("Preferences saved.");
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const backup = () => {
    if (!localStorage.getItem("luma-token")) {
      notify(
        "Start a lesson or create an account before downloading a backup.",
      );
      return;
    }
    const blob = new Blob(
        [
          JSON.stringify(
            {
              app: "Luma",
              version: 1,
              recoveryKey: localStorage.getItem("luma-token"),
              server: location.origin,
              profile: me,
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = "luma-private-profile-backup.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify(
      "Keep this backup private. Its recovery key gives access to your profile.",
    );
  };
  const restore = async () => {
    if (!recovery.trim()) return;
    setBusy(true);
    try {
      const res = await fetch(
        `${(import.meta.env.VITE_API_URL || "").replace(/\/$/, "")}/api/me`,
        { headers: { Authorization: `Bearer ${recovery.trim()}` } },
      );
      if (!res.ok)
        throw new Error("That recovery key was not found on this server.");
      localStorage.setItem("luma-token", recovery.trim());
      localStorage.removeItem("luma-account");
      location.reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog onClose={onClose} label="Your learning profile">
      <span className="eyebrow">PROFILE & PREFERENCES</span>
      <h2>Make it your routine.</h2>
      <p className="muted">Choose your course and a daily practice target.</p>
      <form className="settings-form" onSubmit={save}>
        <label>
          Your name
          <input
            required
            maxLength={40}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          I’m learning
          <select value={course} onChange={(e) => setCourse(e.target.value)}>
            {catalog.map((c) => (
              <option value={c.id} key={c.id}>
                {c.flag} {c.name}
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend>Daily goal</legend>
          <div className="goal-options">
            {[30, 50, 100].map((n) => (
              <button
                key={n}
                type="button"
                className={Number(goal) === n ? "selected" : ""}
                onClick={() => setGoal(n)}
              >
                <strong>{n} XP</strong>
                <span>
                  {n === 30 ? "Light" : n === 50 ? "Regular" : "Intensive"}
                </span>
              </button>
            ))}
          </div>
        </fieldset>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="btn primary full" disabled={busy || !name.trim()}>
          {busy ? "Saving…" : "Save my preferences"}
          <Check size={17} />
        </button>
      </form>
      <div className="profile-backup">
        <AccountPanel />
        <p>
          <Lock size={14} />
          This device uses a private learning profile, without a password.
          Create an optional account above, or back it up to recover it in
          another browser on the same server.
        </p>
        <button className="text-button" onClick={backup}>
          <Download size={15} />
          Download private backup
        </button>
        <details>
          <summary>Restore using a recovery key</summary>
          <label>
            Recovery key
            <input
              type="password"
              value={recovery}
              onChange={(e) => setRecovery(e.target.value)}
              autoComplete="off"
            />
          </label>
          <button
            className="btn outline"
            disabled={busy || !recovery.trim()}
            onClick={restore}
          >
            Restore profile
          </button>
        </details>
      </div>
    </Dialog>
  );
}
