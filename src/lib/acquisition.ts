import { hasAnalyticsConsent, readConsent } from "./consent";
import { automated, shouldTrack } from "./publicTracking";
import { repCode } from "./fieldRep";

const enabled = () => import.meta.env.VITE_PGI_TRACKING === "true";
const pages = ["/", "/us-lenders", "/questions", "/us-brokers", "/lenders", "/brokers"];
let pending: { token: string; page: string } | undefined;
let referral = "";
let campaign = "";

// Before the router or any tags start. Never persist the bearer or put it in booking metadata.
export function takeCampaignLink() {
  const url = new URL(window.location.href);
  const tokens = url.searchParams.getAll("pgi");
  if (!tokens.length) return;
  url.searchParams.delete("pgi");
  try { history.replaceState(history.state, "", url.href); } catch { return; }
  pending = undefined;
  if (!enabled() || readConsent() === "denied" || automated() || tokens.length !== 1 ||
      !/^[\w-]{43}$/.test(tokens[0]) || url.origin !== "https://www.boreal.insure" ||
      !pages.includes(url.pathname) || url.search || (url.hash && url.hash !== "#how")) return;
  pending = { token: tokens[0], page: url.href };
}

export function forgetCampaign() {
  referral = campaign = "";
  pending = undefined;
}

export function observeCampaign(path: string, search: string) {
  if (!enabled() || !hasAnalyticsConsent() || automated() || !shouldTrack(path)) return;
  const params = new URLSearchParams(search);
  referral ||= repCode(params.get("rep"));
  const label = params.get("utm_campaign");
  if (label && /^[\w-]{1,100}$/.test(label)) campaign ||= label;
  if (!pending || !pages.includes(path) || !crypto.randomUUID) return;
  const link = pending;
  pending = undefined;
  void fetch("/api/pgi-visit", {
    method: "POST", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...link, consent: true, externalId: crypto.randomUUID() }),
  }).catch(() => {});
}

export function bookingAttribution(rep: string) {
  const allowed = enabled() && hasAnalyticsConsent() && !automated();
  return {
    rep: (allowed && referral) || repCode(rep) || undefined,
    campaign: (allowed && campaign) || undefined,
  };
}
