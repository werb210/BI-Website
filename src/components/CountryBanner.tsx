// BI_WEBSITE_US_REFERRAL_v1 (Todd 2026-12-10) - boreal.insure is for the United States. A visitor in Canada is told
// so and sent to the Canadian site; a visitor in Quebec is told the program is not available there. The country comes
// from server.boreal.financial (GET /api/privacy/region, from the visitor's IP address, never stored); when it is
// unknown nothing is shown.
import { useEffect, useState } from "react";
import { CANADA_SITE_URL } from "../lib/pgiPartner";

const REGION_URL = "https://server.boreal.financial/api/privacy/region";
type Where = "CA" | "QC" | null;

export function whereFrom(body: unknown): Where {
  const b = (body ?? {}) as { region?: unknown; country?: unknown };
  if (b.region === "QC") return "QC";
  return b.country === "CA" ? "CA" : null;
}

export default function CountryBanner() {
  const [where, setWhere] = useState<Where>(null);
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    let live = true;
    fetch(REGION_URL, { credentials: "omit" })
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => { if (live) setWhere(whereFrom(b)); })
      .catch(() => undefined);
    return () => { live = false; };
  }, []);
  if (!where || closed) return null;
  return (
    <div role="region" aria-label="Your country" data-testid="country-banner" className="w-full bg-bf-cta px-4 py-2 text-center text-sm font-semibold text-[#0B1F3A]">
      {where === "CA" ? (
        <>We noticed you are in Canada. <a href={CANADA_SITE_URL} className="text-[#0B1F3A] underline">Click here to visit the Canadian site.</a></>
      ) : (
        <>We noticed you are in Quebec. Personal Guarantee Insurance is not available in Quebec.</>
      )}
      <button type="button" onClick={() => setClosed(true)} aria-label="Close" className="ml-3 rounded px-1 font-bold">×</button>
    </div>
  );
}
