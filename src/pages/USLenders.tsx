// BI_WEBSITE_US_AUDIENCE_v2 (rewritten by BI_WEBSITE_US_PARTNERS_v1) - two United States pages, one for banks and lenders (/us-lenders) and one for
// commercial loan brokers (/us-brokers). They are opened on a phone from a rep's QR code at an event, so each one
// asks for one thing first (an email or a mobile), then says what Personal Guarantee Insurance is, what the OCC has
// said about it, and how that reader can use it: in underwriting for a lender, to win and close business for a broker.
// Nothing here names an underwriter or a compensation arrangement: those are added once the carrier confirms them.
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { bookUrlFor, contactToken, repCode } from "../lib/fieldRep";
import { apiRequest } from "../api/request";
import { track } from "../lib/analytics";
import { emailValid, phoneValid } from "../lib/validation";
import { OPERATOR_PHONE_DISPLAY, OPERATOR_PHONE_HREF } from "../lib/operator";
import { US_SMALL_PRINT, US_SMS_CONSENT } from "./USSignup";

export const OCC_LETTER_URL = "https://www.occ.gov/topics/charters-and-licensing/interpretations-and-decisions/2026/int1194.pdf";
/** Boreal's booking page: pick a time for a phone call or a Teams meeting. */
export const BOOK_A_CALL_URL = "https://www.boreal.financial/book-pgi";
export const US_LENDERS_QUICK_CONSENT = "By sending this you agree that Boreal Risk Management may contact you by email about Personal Guarantee Insurance.";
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
// the lender only makes borrowers aware; the policy is optional, never a condition and never part of the credit
// decision; no claims that it improves the guarantee or the recovery.
// BI_WEBSITE_PGICOVER_US_v1 (Craig 2026-12-03) - PGicover in the text, the legal name only in the small print; no partner
// agreement or income promised; capped "if a lender enforces the guarantee"; US small print, not Canadian.
export const US_TIMELINE: Array<[string, string, string]> = [
  ["Now", "Sign up", "Banks and lenders sign up with us; loan brokers join our list."],
  ["January 1, 2027", "US quotes open", "Business owners can ask PGicover for a quote."],
  ["March 1, 2027", "US policies can start", "The first United States policies can take effect."],
];
export const US_COPY: Record<Audience, Copy> = {
  lender: {
    path: "/us-lenders", other: { path: "/us-brokers", label: "I am a loan broker" },
    eyebrow: "For United States banks and lenders",
    h1: "Offer Personal Guarantee Insurance to your business borrowers.",
    lead: "Personal Guarantee Insurance opens in the United States in 2027 through PGicover. Banks and lenders are signing up now, so they are ready on day one.",
    intake: { path: "/us-lender-signup", label: "Sign up" },
    placeholder: "you@yourbank.com or (512) 555-0142", leadCompany: "US lender page (event)",
    occNote: "Any bank that wants to make customers aware of PGI still needs to complete its own due diligence.",
    product: "In the United States it is for personal guarantees on SBA and conventional business loans, insured by an insurer rated A (Excellent) by AM Best. PGicover, the licensed broker, sets the limits, pricing and conditions.",
    opportunityTitle: "Why it matters to your institution",
    opportunity: [
      ["More value for your borrowers", "Give owners a way to cap their personal risk on the guarantee, and one more reason to move ahead with the deal."],
      ["Be first in your market", "Few US lenders can offer it. Institutions signed up before launch can offer it from the first day."],
      ["Something new for business owners", "Owners who sign personal guarantees rarely know the risk can be insured. You can tell them it can."],
      ["We do the set-up", "Borrower materials and training for your loan officers."],
    ],
    borrowerTitle: "How it helps your deals",
    borrower: "The personal guarantee is often the hardest part of a business loan to sign. When an owner hesitates, letting them know the guarantee can be insured gives them an option to consider, which can help them say yes and close. It is always the borrower's choice: never a condition of a loan and never part of your credit decision.",
    partTitle: "The lender's part",
    part: [
      ["Make borrowers aware it exists", "Your role is to let business owners know the option exists."],
      ["Optional, and separate from credit", "It is the borrower's choice. It is never a condition of a loan and never part of the credit decision."],
      ["Details come from PGicover", "Quotes, policies and conditions come from PGicover, the licensed broker."],
    ],
    steps: [
      ["Sign up", "One minute: who you are and where you lend."],
      ["We set you up", "Your borrower materials and loan officer training."],
      ["Make borrowers aware from 2027", "From January 1, 2027 interested owners go to PGicover for a quote."],
    ],
  },
  broker: {
    path: "/us-brokers", other: { path: "/us-lenders", label: "I work at a bank or lender" },
    eyebrow: "For United States commercial loan brokers",
    h1: "Offer Personal Guarantee Insurance to your clients.",
    lead: "Personal Guarantee Insurance opens in the United States in 2027 through PGicover. Join our broker list to hear when it is ready for your clients.",
    intake: { path: "/us-broker-list", label: "Join the broker list" },
    placeholder: "you@yourfirm.com or (512) 555-0142", leadCompany: "US broker page (event)",
    occNote: "Banks you work with will make their own decisions and complete their own due diligence.",
    product: "In the United States it is for personal guarantees on SBA and conventional business loans, insured by an insurer rated A (Excellent) by AM Best. PGicover, the licensed broker, sets the limits, pricing and conditions.",
    opportunityTitle: "Why it matters to your clients",
    opportunity: [
      ["More value for your clients", "Give owners a way to cap their personal risk on the guarantee, and one more reason to move ahead with the deal."],
      ["Stand out to clients", "Most owners have never heard that a personal guarantee can be insured. You can be the one who tells them."],
      ["Ready on day one", "Brokers on the list hear first when it opens."],
      ["Client materials", "Simple materials to let clients know the option exists."],
    ],
    borrowerTitle: "How it helps your deals",
    borrower: "Deals stall when an owner will not sign the personal guarantee. Letting them know the guarantee can be insured gives them an option to consider, which can help them say yes and close. It is always the client's choice and never a condition of a loan.",
    partTitle: "Your part",
    part: [
      ["Let clients know it exists", "Your role is to tell clients the option exists and point them to PGicover."],
      ["Quotes come from PGicover", "PGicover, the licensed broker, quotes and issues the policy."],
      ["Optional for the client", "It is the client's choice and is never a condition of a loan."],
    ],
    steps: [
      ["Join the list", "One minute: your name, firm and email."],
      ["Hear when it opens", "We let you know when it is ready for your clients."],
      ["Tell clients from 2027", "From January 1, 2027 interested owners go to PGicover for a quote."],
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
  const [sms, setSms] = useState(false); // BI_WEBSITE_PGICOVER_US_v1 - PGicover's text consent, only kept with a mobile
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  // BI_WEBSITE_FIELD_REPS_v1 - a rep's QR code or email link carries ?rep=<code> (who gets the credit) and, from the
  // email, ?c=<token> (which contact followed the link). Both are optional; the page works without them.
  const [params] = useSearchParams();
  const rep = repCode(params.get("rep"));
  const visitor = contactToken(params.get("c"));
  const bookUrl = rep ? bookUrlFor(rep) : BOOK_A_CALL_URL;
  const otherPath = copy.other.path + (rep ? `?rep=${rep}` : "");
  const intakePath = copy.intake.path + (params.get("t") ? `?t=${encodeURIComponent(params.get("t") ?? "")}` : "");
  useEffect(() => {
    if (visitor) void apiRequest("/api/v1/field/visit", { method: "POST", body: JSON.stringify({ c: visitor }) }).catch(() => {});
  }, [visitor]);

  async function send(ev: React.FormEvent) {
    ev.preventDefault();
    const c = quickContact(quick);
    if (!c) { setStatus({ ok: false, text: "Enter an email address or a mobile number." }); return; }
    setBusy(true); setStatus(null);
    try {
      await apiRequest("/api/v1/crm/lead", { method: "POST", body: JSON.stringify({ source: "us_lenders_quick", company: copy.leadCompany, audience, ...c, ...(rep ? { rep } : {}), casl_consent: true, casl_consent_text: US_LENDERS_QUICK_CONSENT, ...("phone" in c && sms ? { sms_consent: true, sms_consent_text: US_SMS_CONSENT } : {}) }) });
      track(audience === "broker" ? "us_brokers_quick" : "us_lenders_quick");
      setQuick("");
      setStatus({ ok: true, text: "Got it. We will send you the details and follow up within one business day." });
    } catch {
      setStatus({ ok: false, text: `We could not send that. Please try again, or call us at ${OPERATOR_PHONE_DISPLAY}.` });
    } finally { setBusy(false); }
  }

  const BecomePartner = ({ className = "" }: { className?: string }) => (
    <Link to={intakePath} className={`bf-btn bf-btn--primary w-full text-lg sm:w-auto ${className}`} onClick={() => track(audience === "broker" ? "us_brokers_intake" : "us_lenders_intake")} data-testid="us-become-partner">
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
          <p className="mt-5 text-sm text-bf-textMuted">
            <a href={OPERATOR_PHONE_HREF} className="text-white underline">Call {OPERATOR_PHONE_DISPLAY}</a>
            <span aria-hidden="true"> · </span>
            <Link to={otherPath} className="text-white underline">{copy.other.label}</Link>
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
          <p className={BODY}>When a business borrows, the owners are often asked to guarantee the loan personally. Personal Guarantee Insurance covers a personal guarantee given to a recognised lender on a business loan, and can cap the owner&apos;s personal loss if a lender enforces the guarantee. It does not prevent default, insolvency or lender enforcement, and it does not protect all of the owner&apos;s assets.</p>
          <p className={BODY}>{copy.product}</p>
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
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">
            {copy.part.map(([t, d]) => (<li key={t} className="rounded-2xl border border-bf-line bg-white p-4"><div className="font-semibold">{t}</div><div className="mt-1 text-sm leading-relaxed text-bf-body">{d}</div></li>))}
          </ul>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-3xl scroll-mt-20 px-5 py-10">
        <h2 className={H2}>{audience === "broker" ? "How to join" : "How to sign up"}</h2>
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
          <p className={BODY}>On September 3, 2026 the Office of the Comptroller of the Currency published Interpretive Letter 1194. A national bank asked whether it could offer PGI, as an optional product, to its commercial loan customers. The OCC concluded that PGI is credit-related insurance, an authorized product under section 302 of the Gramm-Leach-Bliley Act, and that offering it as proposed is permissible for a national bank.</p>
          <p className={BODY}>{copy.occNote}</p>
          <p className="mt-4"><a href={OCC_LETTER_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#1e3a8a] underline">Read OCC Interpretive Letter 1194 (PDF)</a></p>
          <p className="mt-4 rounded-xl border border-bf-line bg-white p-4 text-sm text-bf-body">The letter is limited to the facts that bank presented, which included the bank reinsuring the policies through its own subsidiary, and the OCC says different facts could lead to a different conclusion. It speaks to national banks. How it applies to any institution is a question for that institution&apos;s own counsel. This page is information, not legal advice.</p>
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
          <label className="mt-3 flex items-start gap-3 text-xs text-slate-600" data-testid="us-quick-sms">
            <input type="checkbox" className="mt-0.5 h-5 w-5 flex-none accent-[#0B1F3A]" checked={sms} onChange={(e) => setSms(e.target.checked)} />
            <span>{US_SMS_CONSENT}</span>
          </label>
        </form>
        <p className="mt-4"><a href="/boreal-pgi.vcf" download="Boreal-PGI.vcf" className="text-sm font-semibold text-[#1e3a8a] underline" onClick={() => track("us_lenders_save_contact")}>Save our contact</a></p>
      </section>

      <section className="mx-auto max-w-3xl px-5 pb-10">
        <p className="text-xs leading-relaxed text-bf-body">{US_SMALL_PRINT} Dates are PGicover&apos;s and may change. Boreal Risk Management is not affiliated with the Office of the Comptroller of the Currency.</p>
      </section>
    </main>
  );
}

/** Where a rep's QR code and the information email land when we do not know who the visitor is: they say so themselves. */
export function USChooser() {
  const [params] = useSearchParams();
  const rep = repCode(params.get("rep"));
  const visitor = contactToken(params.get("c"));
  const query = [rep ? `rep=${rep}` : "", visitor ? `c=${visitor}` : ""].filter(Boolean).join("&");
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
