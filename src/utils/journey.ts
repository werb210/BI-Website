import { hasAnalyticsConsent } from "../lib/consent";
import { shouldTrack } from "../lib/publicTracking";
import { API_BASE } from "../config";
export { shouldTrack };

const SESSION_KEY = "bi_journey_session";
const ATTRIBUTION_KEY = "bi_attribution_v2";
const endpoint = () => `${API_BASE}/api/v1/bi/track/journey`;

type JourneyEvent = { type: string; path?: string; title?: string; dwellMs?: number };

export function getJourneySessionId(): string {
  let id = window.localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = window.crypto?.randomUUID?.() ?? `s_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    window.localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

export function captureAttribution(href: string, referrer: string): Record<string, string> {
  const url = new URL(href);
  const out: Record<string, string> = { landing_page: url.pathname };
  try {
    const from = new URL(referrer);
    if (from.origin !== url.origin && /^https?:$/.test(from.protocol)) out.referrer = from.origin + "/";
  } catch { /* direct visit */ }
  const fields = ["gclid", "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];
  if (import.meta.env.VITE_PGI_TRACKING === "true") fields.push("utm_id", "rep");
  for (const k of fields) {
    const v = url.searchParams.get(k);
    if (v && /^[\w-]{1,100}$/.test(v)) out[k] = v;
  }
  return out;
}

function attribution(): Record<string, unknown> {
  try {
    const raw = window.localStorage.getItem(ATTRIBUTION_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

let queue: JourneyEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let currentPath: string | null = null;
let enteredAt = 0;
let started = false;

function post(useBeacon: boolean): void {
  if (!queue.length || !hasAnalyticsConsent()) return;
  try {
    const body = JSON.stringify({ sessionId: getJourneySessionId(), attribution: attribution(), events: queue });
    queue = [];
    if (useBeacon && navigator.sendBeacon) {
      navigator.sendBeacon(endpoint(), new Blob([body], { type: "text/plain" }));
      return;
    }
    void fetch(endpoint(), { method: "POST", headers: { "Content-Type": "text/plain" }, body, keepalive: true }).catch(() => {});
  } catch { /* never break the page */ }
}

export function trackPageview(path: string): void {
  try {
    const now = Date.now();
    if (currentPath !== null) {
      queue.push({ type: "pageview", path: currentPath, title: document.title, dwellMs: now - enteredAt });
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => post(false), 2000);
    }
    currentPath = shouldTrack(path) ? path : null;
    enteredAt = now;
  } catch { /* never break the page */ }
}

export function startJourney(): void {
  if (!hasAnalyticsConsent()) return;
  try {
    window.localStorage.removeItem("bi_attribution");
    if (!window.localStorage.getItem(ATTRIBUTION_KEY)) {
      window.localStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(captureAttribution(window.location.href, document.referrer)));
    }
    getJourneySessionId();
    if (started) return;
    started = true;
    const finish = () => {
      if (!hasAnalyticsConsent()) return stopJourney(true);
      if (currentPath !== null) {
        queue.push({ type: "pageview", path: currentPath, title: document.title, dwellMs: Date.now() - enteredAt });
        currentPath = null;
      }
      post(true);
    };
    window.addEventListener("pagehide", finish);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") finish(); });
  } catch { /* never break the page */ }
}

export function stopJourney(revoke: boolean) {
  if (timer) clearTimeout(timer);
  queue = [];
  currentPath = null;
  if (revoke) {
    try {
      for (const key of [SESSION_KEY, ATTRIBUTION_KEY, "bi_attribution"]) localStorage.removeItem(key);
    } catch { /* storage unavailable */ }
  }
}

export function trackResource(event: string) {
  if (import.meta.env.VITE_PGI_TRACKING !== "true" || !currentPath || !hasAnalyticsConsent()) return;
  queue.push({ type: event, path: currentPath });
  post(false);
}
