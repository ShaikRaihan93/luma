export const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}
let creatingProfile;
async function ensureProfile() {
  if (localStorage.getItem("luma-token")) return;
  if (!creatingProfile)
    creatingProfile = (async () => {
      const preferences = readSaved("luma-guest", {
        name: "Explorer",
        course: "es",
        zone: zone(),
      });
      const response = await fetch(`${API_BASE}/api/session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: preferences.name,
          course: preferences.course,
          zone: preferences.zone,
        }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new ApiError(
          data.message || "Please try again later.",
          response.status,
        );
      localStorage.setItem("luma-token", data.token);
    })().finally(() => {
      creatingProfile = null;
    });
  await creatingProfile;
}
export async function api(path, { method = "GET", body, signal } = {}) {
  if (!["/catalog", "/status", "/session", "/account/session"].includes(path))
    await ensureProfile();
  let response;
  try {
    response = await fetch(`${API_BASE}/api${path}`, {
      method,
      signal,
      headers: {
        "Content-Type": "application/json",
        ...(localStorage.getItem("luma-token")
          ? { Authorization: `Bearer ${localStorage.getItem("luma-token")}` }
          : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new ApiError(
      "Cannot reach your learning server. Check that the API is running and try again.",
      0,
    );
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new ApiError(
      data.message || "Something went wrong. Please try again.",
      response.status,
    );
  return data;
}
export const zone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
export function shuffle(items) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function readSaved(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
