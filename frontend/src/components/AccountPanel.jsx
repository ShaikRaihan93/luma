import { useState } from "react";
import { api } from "../api";
export default function AccountPanel() {
  const [mode, setMode] = useState("login"),
    [username, setUsername] = useState(""),
    [password, setPassword] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const connected = localStorage.getItem("luma-account");
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await api(
        `/account/${mode === "register" ? "register" : "session"}`,
        { method: "POST", body: { username, password } },
      );
      localStorage.setItem("luma-token", data.token);
      localStorage.setItem("luma-account", data.username);
      location.reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true);
    try {
      await api("/account/session", { method: "DELETE" });
      localStorage.removeItem("luma-token");
      localStorage.removeItem("luma-account");
      location.reload();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <section className="account-panel">
      <h3>
        {connected
          ? `Signed in as ${connected}`
          : "Keep your progress across devices."}
      </h3>
      {connected ? (
        <button className="btn outline" disabled={busy} onClick={logout}>
          Sign out of this device
        </button>
      ) : (
        <>
          <p>
            Optional account: use a unique sign-in name (or email) and password.
            An email address is used only as a sign-in name; email verification
            and password-reset emails are not available. Keep your private
            recovery backup.
          </p>
          <form className="settings-form" onSubmit={submit}>
            <label>
              Sign-in name
              <input
                required
                autoComplete="username"
                minLength={3}
                maxLength={120}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </label>
            <label>
              Password
              <input
                required
                type="password"
                autoComplete={
                  mode === "register" ? "new-password" : "current-password"
                }
                minLength={12}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <button className="btn primary" disabled={busy}>
              {busy
                ? "Connecting…"
                : mode === "register"
                  ? "Create account & save progress"
                  : "Sign in to your account"}
            </button>
          </form>
          <button
            className="text-button"
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setError("");
            }}
          >
            {mode === "login"
              ? "Create an optional account"
              : "I already have an account"}
          </button>
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
