// src/utils/clickstream.js
import api from "../axiosInstance";

const ENDPOINT = "/analytics/events/";
const FLUSH_MS = 1000;
const MAX_BATCH = 1;

const state = {
  queue: [],
  timer: null,
  sessionId: null,
  lastRoute: null,
};

function getSessionId() {
  if (!state.sessionId) {
    state.sessionId =
      localStorage.getItem("lf_session_id") ||
      Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem("lf_session_id", state.sessionId);
  }
  return state.sessionId;
}

export function track(event_type, data = {}) {
  const session_id = getSessionId();

  const normalizeId = (val) =>
    val && typeof val === "object" && "id" in val ? val.id : val;

  const payload = {
    session_id,
    event_type,
    ts: new Date().toISOString(),
    route: data.route || window.location.pathname + window.location.search,
    referrer: state.lastRoute || document.referrer || "",
    course: normalizeId(data.course) || null,
    module: normalizeId(data.module) || null,
    video: normalizeId(data.video) || null,
    quiz: normalizeId(data.quiz) || null,
    meta: data.meta || null,
  };

  state.queue.push(payload);
  if (state.queue.length >= MAX_BATCH) {
    return flush();
  } else {
    schedule();
  }
}

function schedule() {
  if (state.timer) return;
  state.timer = setTimeout(flush, FLUSH_MS);
}

export async function flush() {
  clearTimeout(state.timer);
  state.timer = null;
  const batch = state.queue.splice(0, MAX_BATCH);
  if (!batch.length) return;

  const base = api.defaults.baseURL ? api.defaults.baseURL.replace(/\/$/, "") : "";
  const url = base + ENDPOINT;

  const token =
    (api.defaults.headers?.common?.Authorization) ||
    (localStorage.getItem("access_token") && `Bearer ${localStorage.getItem("access_token")}`) ||
    "";

  const body = batch.length === 1 ? JSON.stringify(batch[0]) : JSON.stringify(batch);

  try {
    const res = await fetch(url, {
      method: "POST",
      body,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: token } : {}),
        "X-Events-Format": batch.length === 1 ? "single" : "array",
      },
      keepalive: true,
      credentials: "include",
    });

    if (res.ok) return;
    const text = await res.text().catch(() => "");
    console.error("Analytics POST (fetch) failed", res.status, text);
  } catch (e) {
    console.warn("Analytics POST (fetch) error, falling back to axios", e);
  }

  try {
    await api.post(ENDPOINT, batch.length === 1 ? batch[0] : batch, {
      headers: {
        ...(token ? { Authorization: token } : {}),
        "X-Events-Format": batch.length === 1 ? "single" : "array",
      },
    });
  } catch (e) {
    console.error("Analytics POST (axios) failed", e?.response?.status, e?.response?.data || e.message);
    state.queue.unshift(...batch);
  }
}

export function trackRoute(route) {
  state.lastRoute = window.location.pathname + window.location.search;
  track("page_view", { route });
}

window.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") flush();
});
window.addEventListener("beforeunload", () => flush());
