// BI_WEBSITE_US_AUDIENCE_v2 (rewritten by BI_WEBSITE_US_PARTNERS_v1) - two United States pages, one for banks and lenders (/us-lenders) and one for
// commercial loan brokers (/us-brokers). They are opened on a phone from a rep's QR code at an event, so each one
// asks for one thing first (an email or a mobile), then says what Personal Guarantee Insurance is, what the OCC has
// said about it, and how that reader can use it: in underwriting for a lender, to win and close business for a broker.
// Nothing here names an underwriter or a compensation arrangement: those are added once the carrier confirms them.
import PgiDemo from "../components/PgiDemo";
import { bookingAttribution } from "../lib/acquisition";
import { CONSENT_EVENT, hasAnalyticsConsent } from "../lib/consent";
import { automated } from "../lib/publicTracking";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { bookUrlFor, contactToken, repCode } from "../lib/fieldRep";
import { apiRequest } from "../api/request";
import { requestInformation } from "../lib/leadRequest";
import { track } from "../lib/analytics";
import { emailValid, phoneValid } from "../lib/validation";
import { OPERATOR_PHONE_DISPLAY, OPERATOR_PHONE_HREF } from "../lib/operator";
import { APPLY_PATH, BOREAL_ROLE, PGI_DISCLAIMER, US_KEY_TERMS, VOID_LINE } from "../lib/pgiPartner"; // BI_WEBSITE_US_REFERRAL_v1

export const OCC_LETTER_URL = "https://www.occ.gov/topics/charters-and-licensing/interpretations-and-decisions/2026/int1194.pdf";
/** Boreal's booking page: pick a time for a phone call or a Teams meeting. */
export const BOOK_A_CALL_URL = "https://www.boreal.financial/book-pgi";
export const US_LENDERS_QUICK_CONSENT = "By sending this you agree that Boreal Risk Management may contact you about Personal Guarantee Insurance.";
/** One box takes an email address or a mobile number; null when it is neither. */
export function quickContact(raw: string): { email: string } | { phone: string } | null {
  const v = raw.trim();
  if (emailValid(v)) return { email: v };
  const digits = v.replace(/[^\d+]/g, "");
  return !v.includes("@") && phoneValid(digits) ? { phone: v } : null;
}

export type Audience = "lender" | "broker";
type Copy = {
  path: string; other: { path: string; label: string }; eyebrow: string; h1: string; lead: string; intake: { path: string; label: string };
  placeholder: string; leadCompany: string; occNote: string; product: string;
  opportunityTitle: string; opportunity: Array<[string, string]>; borrowerTitle: string; borrower: string;
  partTitle: string; part: Array<[string, string]>; steps: Array<[string, string]>;
};
// BI_WEBSITE_US_PARTNERS_v1 (Todd 2026-11-29) - US banks, lenders and brokers can sign up as partners now. The pages
// explain the timing (from PGI America Ltd.'s November 2026 one-pager), the product, the opportunity for the partner
// and how the option helps a deal close, and send the reader to the partner or broker intake.
// Still under PGI's rules (BI_WEBSITE_PGI_COMPLIANCE_v1): no rates, limits, shares, excess amounts, insurer name or
// eligibility rules; no pay figures (Todd: "opportunity, no numbers" - PGI America Ltd. sets the terms);
// the lender only makes borrowers aware; BI_WEBSITE_FOLLOW_OCC_v1 (Todd 2026-12-13): say only what OCC IL 1194 says,
// so nothing on whether a lender may or may not require it; no claims that it improves the guarantee or the recovery.
export const US_TIMELINE: Array<[string, string, string]> = [
  ["Now", "Partners sign up", "Send the intake and get set up before launch. PGicover (PGI America Ltd.) appoints partners directly."],
  ["January 1, 2027", "US quotes open", "Business owners apply directly with PGicover."],
  ["March 1, 2027", "US policies can start", "The first United States policies can take effect."],
];
export const US_COPY: Record<Audience, Copy> = {
  lender: {
    path: "/us-lenders", other: { path: "/us-brokers", label: "I am a loan broker" },
    eyebrow: "For United States banks and lenders",
    h1: "Personal Guarantee Insurance for Lenders",
    lead: "Loans with a personal guarantee, SBA or conventional, often stall at the signature. Personal Guarantee Insurance gives owners a clear answer, with no insurance risk for the lender.",
    intake: { path: "/partner-intake", label: "Become a partner" },
    placeholder: "you@yourbank.com or (512) 555-0142", leadCompany: "US lender page (event)",
    occNote: "Each lender's own counsel decides how it applies.",
    product: "",
    opportunityTitle: "What the lender gains",
    opportunity: [
      ["A clear answer at the guarantee", "A clear answer for owners who hesitate at the guarantee."],
      ["No insurance risk", "No captive, no capital and no new operations for the lender."],
      ["Nothing changes in the loan", "No change to the loan agreement, the guarantee or the credit decision."],
      ["A named role, if you choose it", "The lender may be named as an additional insured and can open a claim through a demand notice."],
      ["Partnership options", "PGicover is open to referral partnerships, revenue share arrangements, technology integrations and lender programs, with terms agreed with each partner."],
      ["Onboarding support", "Boreal Risk Management supports you through onboarding."],
    ],
    borrowerTitle: "The issue",
    borrower: "SBA rules generally require each owner of 20% or more to guarantee the loan (13 CFR 120.160). Conventional term, line, equipment, acquisition and commercial real estate loans often carry one too. Owners who weigh that exposure may delay, negotiate hard or withdraw, even on a loan the lender is ready to approve. What the lender needs is a way for the owner to manage the personal exposure without changing the loan.",
    partTitle: "The lender's role",
    part: [
      ["Does", "Makes the option known to borrowers; may be named as an additional insured; may open a claim through a demand notice."],
      ["Does not", "Quote, advise on or recommend cover, take applications or handle policies."],
      ["How an owner applies", "Directly with PGicover, which does its own underwriting."],
    ],
    steps: [
      ["Send the partner intake", "Five minutes: who you are, how you lend and who we deal with."],
      ["Get set up", "PGicover (PGI America Ltd.) appoints partners directly. We support you through onboarding."],
      ["Make borrowers aware from 2027", "US quotes open January 1, 2027. Interested owners apply directly with PGicover."],
    ],
  },
  broker: {
    path: "/us-brokers", other: { path: "/us-lenders", label: "I work at a bank or lender" },
    eyebrow: "For United States commercial loan brokers",
    h1: "Personal Guarantee Insurance for loan brokers",
    lead: "Loans with a personal guarantee, SBA or conventional, often stall at the signature. Personal Guarantee Insurance gives owners a clear answer, without changing the loan.",
    intake: { path: "/broker-intake", label: "Become a broker partner" },
    placeholder: "you@yourfirm.com or (512) 555-0142", leadCompany: "US broker page (event)",
    occNote: "Banks you work with decide for themselves, with their own counsel.",
    product: "",
    opportunityTitle: "Working together",
    opportunity: [
      ["A clear answer at the guarantee", "A clear answer for clients who hesitate at the guarantee."],
      ["Nothing changes in the loan", "No change to the loan, the guarantee or the lender's credit decision."],
      ["Partnership options", "PGicover is open to referral partnerships, revenue share arrangements, technology integrations and lender programs, with terms agreed with each partner."],
      ["Onboarding support", "Boreal Risk Management supports you through onboarding."],
    ],
    borrowerTitle: "The issue",
    borrower: "SBA rules generally require each owner of 20% or more to guarantee the loan (13 CFR 120.160), and many conventional business loans carry one too. Owners who weigh that exposure may delay, negotiate hard or withdraw. Personal Guarantee Insurance gives them a clear answer, without changing the loan.",
    partTitle: "Your role",
    part: [
      ["Does", "Makes the option known to clients and points them to PGicover."],
      ["Does not", "Quote, advise on or recommend cover, take applications or handle policies."],
      ["How an owner applies", "Directly with PGicover, which does its own underwriting."],
    ],
    steps: [
      ["Send the broker intake", "Five minutes: your firm, the deals you place and who we deal with."],
      ["Get set up", "PGicover (PGI America Ltd.) appoints partners directly. We support you through onboarding."],
      ["Tell clients from 2027", "US quotes open January 1, 2027. Interested owners apply directly with PGicover."],
    ],
  },
};

const H2 = "text-2xl font-bold leading-tight text-[#0B1F3A] sm:text-3xl";
const BODY = "mt-3 text-base leading-relaxed text-bf-body";
const INPUT = "w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-base text-[#0B1F3A]";
const DARK_BTN = "bf-btn w-full !border-[#0B1F3A] !text-[#0B1F3A] sm:w-auto";

export function USAudiencePage({ audience }: { audience: Audience }) {
  const copy = US_COPY[audience];
  const [quick, setQuick] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  // BI_WEBSITE_FIELD_REPS_v1 - a rep's QR code or email link carries ?rep=<code> (who gets the credit) and, from the
  // email, ?c=<token> (which contact followed the link). Both are optional; the page works without them.
  const [params] = useSearchParams();
  const rep = bookingAttribution(repCode(params.get("rep"))).rep || "";
  const visitor = contactToken(params.get("c"));
  const bookUrl = rep ? bookUrlFor(rep) : BOOK_A_CALL_URL;
  const next = new URLSearchParams();
  if (rep) next.set("rep", rep);
  const intake = params.get("t");
  if (intake) next.set("t", intake);
  const otherPath = copy.other.path + (next.size ? "?" + next.toString() : "");
  const intakePath = copy.intake.path + (params.get("t") ? `?t=${encodeURIComponent(params.get("t") ?? "")}` : "");
  const recorded = useRef("");
  useEffect(() => {
    function recordOpen() {
      if (import.meta.env.VITE_PGI_TRACKING !== "true" || !visitor || recorded.current === visitor ||
          !hasAnalyticsConsent() || automated()) return;
      recorded.current = visitor;
      void apiRequest("/api/v1/field/visit", { method: "POST", body: JSON.stringify({ c: visitor }) }).catch(() => {});
    }
    recordOpen();
    window.addEventListener(CONSENT_EVENT, recordOpen);
    return () => window.removeEventListener(CONSENT_EVENT, recordOpen);
  }, [visitor]);

  async function send(ev: React.FormEvent) {
    ev.preventDefault();
    const c = quickContact(quick);
    if (!c) { setStatus({ ok: false, text: "Enter an email address or a mobile number." }); return; }
    setBusy(true); setStatus(null);
    try {
      await requestInformation({ source: "us_lenders_quick", company: copy.leadCompany, audience, ...c, ...(rep ? { rep } : {}), casl_consent: true, casl_consent_text: US_LENDERS_QUICK_CONSENT });
      track(audience === "broker" ? "us_brokers_quick" : "us_lenders_quick");
      setQuick("");
      setStatus({ ok: true, text: "Got it. We will send you the details and follow up within one business day." });
    } catch {
      setStatus({ ok: false, text: `We could not send that. Please try again, or call us at ${OPERATOR_PHONE_DISPLAY}.` });
    } finally { setBusy(false); }
  }

  const BecomePartner = ({ className = "" }: { className?: string }) => (
    <Link reloadDocument to={intakePath} className={`bf-btn bf-btn--primary w-full text-lg sm:w-auto ${className}`} onClick={() => track(audience === "broker" ? "us_brokers_intake" : "us_lenders_intake")} data-testid="us-become-partner">
      {copy.intake.label}
    </Link>
  );

  return (
    <main style={{ colorScheme: "light" }} className="bi-light min-h-screen bg-white text-[#0B1F3A]" data-testid={audience === "broker" ? "us-brokers" : "us-lenders"}>
      <section className="bg-bf-bg">
        <div className="mx-auto max-w-3xl px-5 py-10 text-center sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-widest text-bf-cta sm:text-sm">{copy.eyebrow}</p>
          <h1 className="mt-3 text-[2rem] font-bold leading-tight text-white sm:text-5xl">{copy.h1}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-bf-textMuted sm:text-lg">{copy.lead}</p>
          <div className="mx-auto mt-7 flex max-w-md flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
            <BecomePartner />
            <a href={bookUrl} target="_blank" rel="noopener noreferrer" className="bf-btn bf-btn--secondary w-full sm:w-auto" onClick={() => track("us_lenders_book_call")}>Book a call</a>
          </div>
          <PgiDemo rep={rep} />
          <p className="mt-5 text-sm text-bf-textMuted">
            <a href={OPERATOR_PHONE_HREF} className="text-white underline">Call {OPERATOR_PHONE_DISPLAY}</a>
            <span aria-hidden="true"> · </span>
            <Link to={otherPath} className="text-white underline">{copy.other.label}</Link>
            <span aria-hidden="true"> · </span>
            <Link reloadDocument to={APPLY_PATH} className="text-white underline" data-testid="us-owner-apply">Business owner? Apply with PGicover</Link>
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-10" data-testid="us-timeline">
        <h2 className={H2}>When it starts</h2>
        <ol className="mt-6 space-y-4 border-l-2 border-bf-cta pl-5">
          {US_TIMELINE.map(([when, what, detail]) => (
            <li key={when} className="relative">
              <span aria-hidden="true" className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full bg-bf-cta" />
              <div className="text-sm font-semibold uppercase tracking-wide text-bf-ctaInk">{when}</div>
              <div className="text-lg font-semibold">{what}</div>
              <div className="text-sm text-bf-body">{detail}</div>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-bf-line bg-bf-mist">
        <div className="mx-auto max-w-3xl px-5 py-10">
          <h2 className={H2}>What Personal Guarantee Insurance is</h2>
          <p className={BODY}>Personal Guarantee Insurance is a claims-made policy held by the business owner who signs the personal guarantee on a business loan. If the guarantee is called, it caps the owner&apos;s personal loss, subject to the policy terms.</p>
          <p className={BODY}>It does not pay the whole loan, and it does not prevent default or business failure. The owner still signs the guarantee, and the loan is unchanged. It sits beside the loan as a separate policy.</p>
          <h3 className="mt-8 text-xl font-bold">Key terms (USA)</h3>
          <table className="mt-3 w-full text-left text-sm" data-testid="us-key-terms"><tbody>
            {US_KEY_TERMS.map(([k, v]) => (<tr key={k} className="border-b border-bf-line"><th scope="row" className="py-2 pr-4 align-top font-semibold">{k}</th><td className="py-2 text-bf-body">{v}</td></tr>))}
          </tbody></table>
        </div>
      </section>

      {audience === "lender" && (
        <section className="mx-auto max-w-3xl px-5 py-10" data-testid="us-lender-video">
          {/* BI_WEBSITE_US_LENDER_VIDEO_v1 (Todd 2026-11-30) - the 88-second lender story, under What PGI is. */}
          <h2 className={H2}>When the guarantee stops a deal</h2>
          <p className={BODY}>A short story: an approved loan, an owner who will not sign the personal guarantee, and what changes when the owner learns the guarantee can be insured.</p>
          <video className="mt-5 w-full rounded-2xl border border-bf-line bg-black" controls playsInline preload="metadata" poster="/video/pgi-lender-story.jpg" aria-label="Video: when the guarantee stops a deal">
            <source src="/video/pgi-lender-story.mp4" type="video/mp4" />
            <track kind="captions" srcLang="en" label="English" src="/video/pgi-lender-story.en.vtt" default />
          </video>
          <p className="mt-2 text-xs text-slate-600">A dramatization; names and figures are illustrative.</p>
        </section>
      )}

      <section className="mx-auto max-w-3xl px-5 py-10">
        <h2 className={H2}>{copy.opportunityTitle}</h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {copy.opportunity.map(([t, d]) => (<li key={t} className="rounded-2xl border border-bf-line p-4"><div className="font-semibold">{t}</div><div className="mt-1 text-sm leading-relaxed text-bf-body">{d}</div></li>))}
        </ul>
        <div className="mt-6"><BecomePartner /></div>
      </section>

      <section className="border-y border-bf-line bg-bf-mist">
        <div className="mx-auto max-w-3xl px-5 py-10">
          <h2 className={H2}>{copy.borrowerTitle}</h2>
          <p className={BODY}>{copy.borrower}</p>
          <h3 className="mt-8 text-xl font-bold">{copy.partTitle}</h3>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {copy.part.map(([t, d]) => (<li key={t} className="rounded-2xl border border-bf-line bg-white p-4"><div className="font-semibold">{t}</div><div className="mt-1 text-sm leading-relaxed text-bf-body">{d}</div></li>))}
          </ul>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-3xl scroll-mt-20 px-5 py-10">
        <h2 className={H2}>How to become a partner</h2>
        <ol className="mt-5 grid gap-3 sm:grid-cols-3">
          {copy.steps.map(([t, d], i) => (<li key={t} className="rounded-2xl border border-bf-line p-4"><div className="text-xl font-bold text-bf-ctaInk">{i + 1}</div><div className="mt-1 font-semibold">{t}</div><div className="mt-1 text-sm leading-relaxed text-bf-body">{d}</div></li>))}
        </ol>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <BecomePartner />
          <a href={bookUrl} target="_blank" rel="noopener noreferrer" className={DARK_BTN}>Book a call with us</a>
        </div>
      </section>

      <section className="border-y border-bf-line bg-bf-mist">
        <div className="mx-auto max-w-3xl px-5 py-10">
          <h2 className={H2}>What the OCC has said</h2>
          <p className={BODY}>In September 2026 the OCC issued Interpretive Letter 1194. On the facts presented, it concluded that personal guarantee insurance is credit-related insurance that a national bank may offer to a guarantor when the guarantee is signed, in conjunction with a lending product. {copy.occNote}</p>
          <p className={BODY}>Personal Guarantee Insurance is not an SBA product, and it is not endorsed by the SBA.</p>
          <p className="mt-4"><a href={OCC_LETTER_URL} onClick={() => track("pgi_occ_letter")} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#1e3a8a] underline">Read OCC Interpretive Letter 1194 (PDF)</a></p>
          {/* BI_WEBSITE_PGI_KB_v1 */}
          <p className="mt-2"><Link to="/questions" className="font-semibold text-[#1e3a8a] underline">Questions from lenders, answered by PGicover</Link></p>
          <p className="mt-4 rounded-xl border border-bf-line bg-white p-4 text-sm text-bf-body">This page is information, not legal advice.</p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-10">
        <form onSubmit={send} noValidate aria-label="Send me the details" className="rounded-2xl border border-bf-line p-4 sm:p-5">
          <label className="block text-base font-semibold text-[#0B1F3A]" htmlFor="us-quick">Not ready yet? Leave your email or mobile and we will send you the details.</label>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input id="us-quick" className={`${INPUT} flex-1`} inputMode="email" autoComplete="email" placeholder={copy.placeholder} value={quick} onChange={(e) => setQuick(e.target.value)} />
            <button type="submit" disabled={busy} className={`${DARK_BTN} flex-none`}>{busy ? "Sending..." : "Send me the details"}</button>
          </div>
          {status ? <p role={status.ok ? "status" : "alert"} className={`mt-2 text-sm font-semibold ${status.ok ? "text-green-700" : "text-red-700"}`}>{status.text}</p> : null}
          <p className="mt-2 text-xs text-slate-600">{US_LENDERS_QUICK_CONSENT}</p>
        </form>
        <p className="mt-4"><a href="/boreal-pgi.vcf" download="Boreal-PGI.vcf" className="text-sm font-semibold text-[#1e3a8a] underline" onClick={() => track("us_lenders_save_contact")}>Save our contact</a></p>
      </section>

      <section className="mx-auto max-w-3xl px-5 pb-10">
        <p className="text-xs leading-relaxed text-bf-body">{BOREAL_ROLE} Boreal Risk Management, a trade name of 2630108 Alberta Ltd., is not a licensed insurance producer and does not quote, sell, negotiate or bind insurance. Dates are PGI America Ltd.&apos;s and may change. Boreal Risk Management is not affiliated with the Office of the Comptroller of the Currency.</p>
        <p className="mt-2 text-xs leading-relaxed text-bf-body">{PGI_DISCLAIMER} {VOID_LINE}</p>
      </section>
    </main>
  );
}

/** Where a rep's QR code and the information email land when we do not know who the visitor is: they say so themselves. */
export function USChooser() {
  const [params] = useSearchParams();
  const rep = bookingAttribution(repCode(params.get("rep"))).rep || "";
  const visitor = contactToken(params.get("c"));
  const query = [rep ? `rep=${rep}` : "", visitor ? `c=${visitor}` : "", params.get("t") ? `t=${encodeURIComponent(params.get("t")!)}` : ""].filter(Boolean).join("&");
  const to = (path: string) => (query ? `${path}?${query}` : path);
  const CHOICE = "bf-btn bf-btn--primary block w-full py-5 text-center text-lg";
  return (
    <main className="min-h-screen bg-bf-bg text-white" data-testid="us-chooser">
      <div className="mx-auto max-w-xl px-5 py-12 text-center sm:py-20">
        <p className="text-sm font-semibold uppercase tracking-widest text-bf-cta">Personal Guarantee Insurance</p>
        <h1 className="mt-3 text-3xl font-bold leading-tight sm:text-4xl">Insurance for the personal guarantee on a business loan.</h1>
        <p className="mt-4 text-base text-bf-textMuted sm:text-lg">Tell us who you are and we will show you how it works for you.</p>
        <div className="mt-8 grid gap-4">
          <Link to={to("/us-lenders")} className={CHOICE}>I work at a bank or lender</Link>
          <Link to={to("/us-brokers")} className={CHOICE}>I am a loan broker</Link>
        </div>
        <p className="mt-8 text-sm text-bf-textMuted">Or call us at <a href={OPERATOR_PHONE_HREF} className="text-white underline">{OPERATOR_PHONE_DISPLAY}</a></p>
      </div>
    </main>
  );
}

export default function USLenders() { return <USAudiencePage audience="lender" />; }
export function USBrokers() { return <USAudiencePage audience="broker" />; }
