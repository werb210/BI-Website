// BI_WEBSITE_LINKEDIN_INSIGHT_v1 (Todd 2026-12-09) - LinkedIn's Insight Tag, loaded only after the visitor accepts
// cookies. The partner ID comes from server.boreal.financial (GET /api/linkedin-ads/insight-tag, set in the portal);
// with no ID set, nothing loads.
import { automated, tagSafe } from "./publicTracking";
import { hasAnalyticsConsent } from "./consent";
const INSIGHT_ID_URL = "https://server.boreal.financial/api/linkedin-ads/insight-tag";
type LintrkFn = ((...args: unknown[]) => void) & { q?: unknown[] };
let started = false;

export function injectInsightTag(partnerId: string): void {
  const id = String(partnerId).replace(/[^0-9]/g, "");
  if (!id || typeof window === "undefined" || typeof document === "undefined") return;
  const w = window as unknown as { _linkedin_partner_id?: string; _linkedin_data_partner_ids?: string[]; lintrk?: LintrkFn };
  w._linkedin_partner_id = id;
  w._linkedin_data_partner_ids = w._linkedin_data_partner_ids || [];
  if (!w._linkedin_data_partner_ids.includes(id)) w._linkedin_data_partner_ids.push(id);
  if (!w.lintrk) {
    const q: LintrkFn = function (a: unknown, b: unknown) { (q.q = q.q || []).push([a, b]); };
    q.q = [];
    w.lintrk = q;
  }
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://snap.licdn.com/li.lms-analytics/insight.min.js";
  document.head.appendChild(s);
}

export async function loadLinkedInInsight(): Promise<void> {
  if (started || automated() || !tagSafe() || !hasAnalyticsConsent()) return;
  started = true;
  try {
    const res = await fetch(INSIGHT_ID_URL, { credentials: "omit" });
    if (!res.ok) return;
    const j = (await res.json()) as { partner_id?: string | null };
    if (j?.partner_id && tagSafe() && hasAnalyticsConsent()) injectInsightTag(j.partner_id);
  } catch {
    /* tracking must never break the site */
  }
}
