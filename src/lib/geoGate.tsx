// BI_WEBSITE_SITE_GEO_v1 (Todd 2026-12-03) - each visitor sees one side of boreal.insure.
//   Canada            -> the Canadian side only (a US page sends them to the Canadian home page)
//   United States     -> the US side only (a Canadian page sends them to /us)
//   anywhere else     -> "available only in the United States and Canada"
//   looks like a VPN  -> the visitor picks Canada or the United States (remembered for the visit)
// The country comes from BI-Server, which looks the internet address up in its own country list. A "VPN" here is free
// guesswork: the address says one country while the device's time zone or language says the other, or the address is
// outside North America on a device set to Canadian or US time. Search engines see both sides. Two private review
// links (?review=<token>, printed only in the PDF for PGicover) open both sides for that visit.
import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { apiRequest } from "../api/request";
import { looksCanadian } from "./market";

export type Side = "CA" | "US";
export type Access = { kind: "side"; side: Side } | { kind: "all" } | { kind: "choose" } | { kind: "elsewhere" } | { kind: "loading" };

/** Which side a page belongs to. Legal pages belong to both. */
export function sideOfPath(path: string): Side | "both" {
  if (/^\/us(-|\/|$)/.test(path)) return "US";
  if (/^\/(privacy|terms)(\/|$)/.test(path)) return "both";
  return "CA";
}
export const homeOf = (side: Side) => (side === "US" ? "/us" : "/");

const BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|linkedinbot|twitterbot|embedly|lighthouse|headlesschrome|playwright/i;
export const isBot = (ua: string | undefined) => BOT.test(String(ua ?? ""));

// Device time zones that only exist in the United States (Canadian ones are in market.ts).
const US_ZONE = /^(America\/(New_York|Chicago|Denver|Phoenix|Los_Angeles|Anchorage|Detroit|Boise|Juneau|Sitka|Nome|Adak|Metlakatla|Yakutat|Menominee|Indiana\/.+|Kentucky\/.+|North_Dakota\/.+)|Pacific\/Honolulu|US\/.+)$/;
export function deviceCountry(timeZone: string | undefined, languages: readonly string[] | undefined): Side | null {
  if (looksCanadian(timeZone, languages)) return "CA";
  if (timeZone && US_ZONE.test(timeZone)) return "US";
  return null;
}

/** The decision, from the address's country, the device, a review link and a choice made earlier in the visit. */
export function decide(input: { country: string | null; device: Side | null; review: Side | null; choice: Side | null; bot: boolean }): Access {
  if (input.bot || input.review) return { kind: "all" };
  if (input.choice) return { kind: "side", side: input.choice };
  const c = input.country;
  if (c === "US" || c === "CA") {
    if (input.device && input.device !== c) return { kind: "choose" }; // address and device disagree: likely a VPN
    return { kind: "side", side: c };
  }
  if (c && input.device) return { kind: "choose" }; // abroad by address, North American device: likely a VPN
  if (c) return { kind: "elsewhere" };
  return { kind: "choose" }; // the lookup failed: let them say
}

const S_GEO = "bi.geo.v1", S_CHOICE = "bi.side.choice", S_REVIEW = "bi.review";
const sget = (k: string) => { try { return sessionStorage.getItem(k) ?? ""; } catch { return ""; } };
const sset = (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* private window */ } };
const asSide = (v: unknown): Side | null => (v === "US" || v === "CA" ? v : null);

export function useAccess(): [Access, (s: Side) => void] {
  const { search } = useLocation();
  const [access, setAccess] = useState<Access>({ kind: "loading" });
  const [tick, setTick] = useState(0);
  const token = new URLSearchParams(search).get("review") ?? "";
  useEffect(() => {
    let live = true;
    const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
    let zone: string | undefined;
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { zone = undefined; }
    const device = deviceCountry(zone, typeof navigator !== "undefined" ? navigator.languages : undefined);
    const base = { device, choice: asSide(sget(S_CHOICE)), bot: isBot(ua) };
    const cached = sget(S_GEO);
    if (cached && !token) {
      try {
        const g = JSON.parse(cached) as { country: string | null; review: Side | null };
        setAccess(decide({ ...base, country: g.country, review: asSide(sget(S_REVIEW)) ?? g.review }));
        return;
      } catch { /* look it up again */ }
    }
    const timer = setTimeout(() => { if (live) setAccess(decide({ ...base, country: null, review: asSide(sget(S_REVIEW)) })); }, 4000);
    apiRequest<{ country: string | null; review: Side | null }>(`/api/v1/public/geo${token ? `?review=${encodeURIComponent(token)}` : ""}`)
      .then((g) => {
        const review = asSide(g?.review) ?? asSide(sget(S_REVIEW));
        if (review) sset(S_REVIEW, review);
        sset(S_GEO, JSON.stringify({ country: g?.country ?? null, review }));
        if (live) setAccess(decide({ ...base, country: g?.country ?? null, review }));
      })
      .catch(() => { if (live) setAccess(decide({ ...base, country: null, review: asSide(sget(S_REVIEW)) })); })
      .finally(() => clearTimeout(timer));
    return () => { live = false; clearTimeout(timer); };
  }, [token, tick]);
  const choose = (s: Side) => { sset(S_CHOICE, s); setTick((n) => n + 1); };
  return [access, choose];
}

const WRAP = "mx-auto max-w-xl px-5 py-16 text-center sm:py-24";
export function ChooseCountry({ onChoose }: { onChoose: (s: Side) => void }) {
  return (
    <div className={WRAP} data-testid="geo-choose">
      <h1 className="text-3xl font-bold text-white">Where is your business?</h1>
      <p className="mt-4 text-bf-textMuted">Personal Guarantee Insurance is available in Canada and the United States. Choose your country to see the right information.</p>
      <div className="mt-8 grid gap-4">
        <button type="button" className="bf-btn bf-btn--primary py-4 text-lg" onClick={() => onChoose("CA")}>Canada</button>
        <button type="button" className="bf-btn bf-btn--primary py-4 text-lg" onClick={() => onChoose("US")}>United States</button>
      </div>
    </div>
  );
}
export function Elsewhere() {
  return (
    <div className={WRAP} data-testid="geo-elsewhere">
      <h1 className="text-3xl font-bold text-white">Available in Canada and the United States only</h1>
      <p className="mt-4 text-bf-textMuted">Personal Guarantee Insurance is only available to businesses in Canada and the United States.</p>
      <p className="mt-6 text-sm text-bf-textMuted"><Link to="/privacy" className="text-white underline">Privacy Policy</Link></p>
    </div>
  );
}

/** Wraps the page: shows it, sends the visitor to their side, or asks. */
export function GeoGate({ access, onChoose, children }: { access: Access; onChoose: (s: Side) => void; children: ReactNode }) {
  const { pathname, search } = useLocation();
  const pageSide = sideOfPath(pathname);
  if (access.kind === "loading") return <div className="min-h-[60vh]" aria-busy="true" />;
  if (access.kind === "all" || pageSide === "both") return <>{children}</>;
  if (access.kind === "choose") return <ChooseCountry onChoose={onChoose} />;
  if (access.kind === "elsewhere") return <Elsewhere />;
  if (pageSide !== access.side) return <Navigate to={`${homeOf(access.side)}${search}`} replace />;
  return <>{children}</>;
}
