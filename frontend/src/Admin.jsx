import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Users,
  ShieldCheck,
  LogOut,
  Search,
  RefreshCw,
  Lock,
  Zap,
  BookOpen,
  CheckCircle2,
} from "lucide-react";
import { API_BASE } from "./api";

const format = (n) => new Intl.NumberFormat("en").format(n || 0);
const date = (value) =>
  value
    ? new Date(
        value.length === 10 ? value + "T12:00:00" : value,
      ).toLocaleDateString("en", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Not recorded";
export default function Admin() {
  const [token, setToken] = useState(
      () => sessionStorage.getItem("luma-admin-token") || "",
    ),
    [password, setPassword] = useState(""),
    [username, setUsername] = useState("owner"),
    [newUsername, setNewUsername] = useState(""),
    [newPassword, setNewPassword] = useState(""),
    [audit, setAudit] = useState([]),
    [adminNotice, setAdminNotice] = useState(""),
    [tab, setTab] = useState("overview"),
    [analytics, setAnalytics] = useState(null),
    [users, setUsers] = useState(null),
    [query, setQuery] = useState(""),
    [debounced, setDebounced] = useState(""),
    [page, setPage] = useState(0),
    [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(query);
      setPage(0);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);
  async function request(path, { method = "GET", body, session = token } = {}) {
    let response;
    try {
      response = await fetch(`${API_BASE}/api/admin${path}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(session ? { Authorization: `Bearer ${session}` } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
    } catch {
      throw new Error(
        "Cannot reach the server. Check the connection and try again.",
      );
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401 && session) {
        sessionStorage.removeItem("luma-admin-token");
        setToken("");
      }
      throw new Error(data.message || "The request could not be completed.");
    }
    return data;
  }
  const load = async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      if (tab === "overview") setAnalytics(await request("/analytics"));
      else
        setUsers(
          await request(
            `/users?q=${encodeURIComponent(debounced)}&page=${page}`,
          ),
        );
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, [token, tab, debounced, page]);
  const login = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const r = await request("/session", {
        method: "POST",
        body: { username, password },
        session: "",
      });
      sessionStorage.setItem("luma-admin-token", r.token);
      setToken(r.token);
      setPassword("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  const logout = async () => {
    try {
      await request("/session", { method: "DELETE" });
    } catch {}
    sessionStorage.removeItem("luma-admin-token");
    setToken("");
    setAnalytics(null);
    setUsers(null);
  };
  return (
    <div className="admin-app">
      <header className="admin-topbar">
        <a href="#learn" className="admin-brand">
          <span>l_</span>luma<span className="admin-label">ADMINISTRATION</span>
        </a>
        <div>
          <a href="#learn">
            <ArrowLeft size={15} />
            Back to learning
          </a>
          {token && (
            <button onClick={logout}>
              <LogOut size={15} />
              Sign out
            </button>
          )}
        </div>
      </header>
      {!token ? (
        <main className="admin-signin">
          <span className="admin-lock">
            <ShieldCheck size={30} />
          </span>
          <span className="eyebrow">RESTRICTED WORKSPACE</span>
          <h1>Administration.</h1>
          <p>Sign in to view learner profiles and platform analytics.</p>
          <form onSubmit={login}>
            <label>
              Admin sign-in name
              <input
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                maxLength={120}
              />
            </label>
            <label>
              Admin password
              <input
                type="password"
                autoComplete="current-password"
                required
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button
              className="btn primary full"
              disabled={loading || !password.trim()}
            >
              {loading ? "Signing in…" : "Sign in"}
              <ArrowRight size={16} />
            </button>
          </form>
          <small>
            <Lock size={13} />
            Admin access is separate from learner profiles.
          </small>
        </main>
      ) : (
        <main className="admin-main">
          <details className="admin-security">
            <summary>Administrator accounts & audit log</summary>
            <form
              className="settings-form"
              onSubmit={async (e) => {
                e.preventDefault();
                setAdminNotice("");
                try {
                  await request("/accounts", {
                    method: "POST",
                    body: { username: newUsername, password: newPassword },
                  });
                  setAdminNotice(
                    "Administrator created. Share credentials privately.",
                  );
                  setNewPassword("");
                  setNewUsername("");
                } catch (e) {
                  setAdminNotice(e.message);
                }
              }}
            >
              <label>
                New administrator name
                <input
                  required
                  minLength={3}
                  maxLength={60}
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                />
              </label>
              <label>
                New administrator password
                <input
                  required
                  type="password"
                  minLength={12}
                  maxLength={128}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </label>
              <button className="btn outline">Add administrator</button>
            </form>
            <p role="status">{adminNotice}</p>
            <button
              className="text-button"
              onClick={async () => {
                try {
                  setAudit(await request("/audit"));
                } catch (e) {
                  setAdminNotice(e.message);
                }
              }}
            >
              Load latest 100 audit events
            </button>
            <ul>
              {audit.map((r, i) => (
                <li key={i}>
                  {date(String(r.occurred_at))} · {r.username} · {r.action}
                </li>
              ))}
            </ul>
          </details>
          <div className="admin-heading">
            <div>
              <span className="eyebrow">LUMA / OPERATIONS</span>
              <h1>
                {tab === "overview"
                  ? "Platform overview."
                  : "Learner profiles."}
              </h1>
              <p>
                {tab === "overview"
                  ? "Real activity from the connected learning database."
                  : "Search device profiles and review their learning activity."}
              </p>
            </div>
            <button className="btn outline" onClick={load} disabled={loading}>
              <RefreshCw size={15} />
              {loading ? "Updating…" : "Refresh data"}
            </button>
          </div>
          <nav className="admin-tabs">
            <button
              className={tab === "overview" ? "active" : ""}
              onClick={() => setTab("overview")}
            >
              <BarChart3 size={17} />
              Overview
            </button>
            <button
              className={tab === "users" ? "active" : ""}
              onClick={() => setTab("users")}
            >
              <Users size={17} />
              Users
            </button>
          </nav>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          {loading && !analytics && !users && (
            <div className="admin-loading">
              <div className="loader" />
              <p>Loading data…</p>
            </div>
          )}
          {tab === "overview" && analytics && (
            <>
              <div className="admin-stat-grid">
                {[
                  [Users, analytics.totals.profiles, "Device profiles"],
                  [CheckCircle2, analytics.totals.activeToday, "Active today"],
                  [
                    BookOpen,
                    analytics.totals.completedLessons,
                    "Lessons completed",
                  ],
                  [Zap, analytics.totals.xp, "Total XP earned"],
                ].map(([Icon, n, label]) => (
                  <section className="admin-stat" key={label}>
                    <div>
                      <span>{label}</span>
                      <Icon size={19} />
                    </div>
                    <strong>{format(n)}</strong>
                  </section>
                ))}
              </div>
              <div className="admin-chart-grid">
                <section className="admin-panel">
                  <div className="admin-panel-title">
                    <div>
                      <h2>Practice activity</h2>
                      <p>XP earned over the last seven calendar days.</p>
                    </div>
                    <span className="eyebrow">7 DAYS</span>
                  </div>
                  <div className="admin-bars">
                    {analytics.activity.map((d) => (
                      <div key={d.date}>
                        <span>{format(d.xp)}</span>
                        <div className="admin-bar-slot">
                          <div
                            style={{
                              height: `${Math.max(2, (d.xp / Math.max(1, ...analytics.activity.map((x) => x.xp))) * 100)}%`,
                            }}
                            title={`${d.date}: ${d.xp} XP, ${d.activeProfiles} active profiles`}
                          />
                        </div>
                        <small>
                          {new Date(d.date + "T12:00:00").toLocaleDateString(
                            "en",
                            { weekday: "short" },
                          )}
                        </small>
                      </div>
                    ))}
                  </div>
                  <p className="admin-chart-note">
                    Grouped by each profile’s recorded learning date.
                  </p>
                </section>
                <section className="admin-panel">
                  <div className="admin-panel-title">
                    <div>
                      <h2>Course usage</h2>
                      <p>Current language selections.</p>
                    </div>
                  </div>
                  <div className="admin-course-bars">
                    {analytics.courses.map((c) => (
                      <div key={c.id}>
                        <div>
                          <strong>{c.name}</strong>
                          <span>{c.selectedBy} profiles</span>
                        </div>
                        <div className="progress-track">
                          <span
                            style={{
                              width: `${(c.selectedBy / Math.max(1, analytics.totals.profiles)) * 100}%`,
                            }}
                          />
                        </div>
                        <small>
                          {c.completedActivities} activities completed ·{" "}
                          {c.coreLevels} core levels + {c.numberModules} number
                          modules
                        </small>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
              <div className="admin-summary-strip">
                <span>
                  <strong>{format(analytics.totals.activeLast7Days)}</strong>
                  active profiles this week
                </span>
                <span>
                  <strong>{analytics.totals.averageAccuracy}%</strong>average
                  saved accuracy
                </span>
                <span>
                  <strong>
                    {format(analytics.totals.completedChallenges)}
                  </strong>
                  challenges completed
                </span>
              </div>
              <section className="admin-panel">
                <div className="admin-panel-title">
                  <div>
                    <h2>Newest profiles</h2>
                    <p>Device profiles, including local test profiles.</p>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => setTab("users")}
                  >
                    View all users
                    <ArrowRight size={14} />
                  </button>
                </div>
                <UserTable rows={analytics.recentProfiles} />
              </section>
              <p className="admin-footnote">
                Updated {new Date(analytics.generatedAt).toLocaleString()}.
                Older profiles may not have registration timestamps. Profiles
                are not verified email accounts.
              </p>
            </>
          )}
          {tab === "users" && (
            <>
              <label className="search-box admin-search">
                <Search size={18} />
                <input
                  aria-label="Search users"
                  placeholder="Search by name or language code…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                {users && <span>{users.total} profiles</span>}
              </label>
              {users && (
                <section className="admin-panel">
                  <UserTable rows={users.users} />
                  <div className="admin-pagination">
                    <span>
                      Page {users.page + 1} of {users.totalPages} ·{" "}
                      {users.total} profiles
                    </span>
                    <div>
                      <button
                        className="btn outline"
                        disabled={loading || page === 0}
                        onClick={() => setPage(page - 1)}
                      >
                        <ArrowLeft size={15} />
                        Previous
                      </button>
                      <button
                        className="btn outline"
                        disabled={loading || page + 1 >= users.totalPages}
                        onClick={() => setPage(page + 1)}
                      >
                        Next
                        <ArrowRight size={15} />
                      </button>
                    </div>
                  </div>
                </section>
              )}
              <p className="admin-footnote">
                This panel is read-only. Recovery keys, token hashes, admin
                secrets, and conversation transcripts are never included in
                these results.
              </p>
            </>
          )}
        </main>
      )}
    </div>
  );
}
function UserTable({ rows }) {
  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Profile</th>
            <th>Course</th>
            <th>Lessons</th>
            <th>Challenges</th>
            <th>XP</th>
            <th>Last activity</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((user) => (
            <tr key={user.id}>
              <td>
                <strong>{user.name}</strong>
                <small>{user.id.slice(0, 12)}</small>
              </td>
              <td>
                <span className="admin-course-code">
                  {user.course.toUpperCase()}
                </span>
              </td>
              <td>{user.lessonsCompleted}</td>
              <td>{user.challengesCompleted}</td>
              <td>{format(user.xp)}</td>
              <td>{date(user.lastActiveAt || user.lastActivityDate)}</td>
              <td>{date(user.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <div className="empty-state">
          <Users size={30} />
          <h3>No profiles found.</h3>
          <p>Try another name or language code.</p>
        </div>
      )}
    </div>
  );
}
