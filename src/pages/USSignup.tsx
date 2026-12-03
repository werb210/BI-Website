// BI_WEBSITE_PGICOVER_US_v1 (Todd 2026-12-03, after Craig's notes) - the two United States sign-ups.
//   /us-lender-signup  banks and lenders sign up with Boreal Risk Management: a short form that goes on the register.
//   /us-broker-list    commercial loan brokers only join a list for now: no partner agreement, no fees, no promises.
// Both carry PGicover's text-message consent wording, unticked by default and only kept when a mobile is given.
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest } from "../api/request";
import { track } from "../lib/analytics";
import { emailValid } from "../lib/validation";
import { Field, INPUT, LABEL } from "./PartnerIntake";

export const US_SMS_CONSENT = "I agree to receive marketing texts from Boreal Risk Management about Personal Guarantee Insurance at this number, which may be sent by automated means. Consent is not a condition of any purchase. Message and data rates may apply. Reply STOP to opt out.";
export const US_LENDER_REGISTER_CONSENT = "I agree that Boreal Risk Management may record my institution as introduced by Boreal Risk Management and share the contact details on this form with PGicover (PGI America Ltd.) for that purpose.";
// BI_WEBSITE_SITE_GEO_v1 (Todd 2026-12-03) - the shorter US small print until the agreement is signed. After signing (and
// PGicover's approval) it becomes US_SMALL_PRINT_AFTER_AGREEMENT.
export const US_SMALL_PRINT = "PGicover is offered in the United States by PGI America Ltd., a licensed insurance broker. Boreal Risk Management makes introductions only and does not sell insurance. U.S. quotes open January 1, 2027. Available in all 50 States.";
export const US_SMALL_PRINT_AFTER_AGREEMENT = "Boreal Risk Management is the marketing and technology partner of PGicover for U.S. lenders, banks and brokers. PGicover is offered by PGI America Ltd., a licensed insurance broker. Available in all 50 States.";
export const US_STATES = ["AL","AK","AZ","AR","CA","CO","CT","DE","DC","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY"];
export const LENDER_TYPES = ["Bank", "Credit union", "Non-bank lender", "SBA lender"];

const BOX = "mt-0.5 h-5 w-5 flex-none accent-[#0B1F3A]";

function Done({ title, text }: { title: string; text: string }) {
  return (
    <main className="bi-light min-h-screen bg-white text-[#0B1F3A]" style={{ colorScheme: "light" }} data-testid="us-signup-done">
      <div className="mx-auto max-w-2xl px-5 py-16">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="mt-4 text-bf-body">{text}</p>
        <p className="mt-10 text-xs leading-relaxed text-bf-body">{US_SMALL_PRINT}</p>
      </div>
    </main>
  );
}

function SmsBox({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="mt-4 flex items-start gap-3 text-sm text-bf-body" data-testid="us-sms-consent">
      <input type="checkbox" className={BOX} checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{US_SMS_CONSENT}</span>
    </label>
  );
}

export function USLenderSignup() {
  const [params] = useSearchParams();
  const t = params.get("t") ?? "";
  const [v, setV] = useState({ name: "", title: "", institution: "", type: "", email: "", phone: "", state: "", existing: "" });
  const [consent, setConsent] = useState(false);
  const [sms, setSms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const set = (k: keyof typeof v) => (x: string) => setV((p) => ({ ...p, [k]: x }));

  useEffect(() => {
    if (!t) return;
    apiRequest<{ contact: { name?: string; title?: string; email?: string; phone?: string; company?: string } | null }>(
      `/api/v1/bi/public/partner-intake?t=${encodeURIComponent(t)}`,
    ).then((r) => {
      const c = r?.contact;
      if (c) setV((p) => ({ ...p, name: c.name ?? "", title: c.title ?? "", email: c.email ?? "", phone: c.phone ?? "", institution: c.company ?? "" }));
    }).catch(() => undefined);
  }, [t]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const missing: string[] = [];
    if (!v.name.trim()) missing.push("Your name");
    if (!v.institution.trim()) missing.push("Institution");
    if (!v.type) missing.push("Type of institution");
    if (!emailValid(v.email.trim())) missing.push("Your email");
    if (!v.state) missing.push("State");
    if (!v.existing) missing.push("Whether you already have an agreement for personal guarantee insurance");
    if (!consent) missing.push("Your agreement to be recorded as introduced by Boreal Risk Management");
    if (missing.length) { setProblems(missing); return; }
    setBusy(true); setProblems([]);
    try {
      await apiRequest("/api/v1/bi/public/partner-intake", {
        method: "POST",
        body: JSON.stringify({
          t: t || undefined,
          answers: {
            kind: "lender", source: "us_lender_signup",
            institution: { legal_name: v.institution, type: v.type, country: "US", regions: v.state },
            submitter: { name: v.name, title: v.title, email: v.email, phone: v.phone },
            existing: { has_agreement: v.existing },
            attest: true, consent,
            sms_consent: sms && Boolean(v.phone.trim()), sms_consent_text: sms ? US_SMS_CONSENT : "",
          },
        }),
      });
      track("us_lender_signup");
      setDone(true);
      window.scrollTo(0, 0);
    } catch (err) {
      const detail = (err as { detail?: { problems?: string[] } })?.detail;
      setProblems(detail?.problems?.length ? detail.problems : ["We could not send the form. Please try again."]);
    } finally { setBusy(false); }
  }

  if (done) return <Done title="Thank you" text="You are signed up. Someone from Boreal Risk Management will contact you about next steps." />;

  return (
    <main className="bi-light min-h-screen bg-white text-[#0B1F3A]" style={{ colorScheme: "light" }} data-testid="us-lender-signup">
      <div className="mx-auto max-w-2xl px-5 py-10 sm:py-12">
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">For United States banks and lenders</p>
        <h1 className="mt-2 text-3xl font-bold">Sign up</h1>
        <p className="mt-3 text-bf-body">
          A short form so we can get your institution ready to let business borrowers know a personal guarantee can be insured.
          PGicover sets the offer, the program details and the conditions, and handles every application, quote and policy.
        </p>
        <form onSubmit={send} noValidate className="mt-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Your name" value={v.name} onChange={set("name")} />
            <Field label="Title" value={v.title} onChange={set("title")} />
            <Field label="Institution" value={v.institution} onChange={set("institution")} />
            <label className="block">
              <span className={`${LABEL} truncate`}>Type of institution</span>
              <select className={INPUT} value={v.type} onChange={(e) => set("type")(e.target.value)}>
                <option value="">Choose one</option>
                {LENDER_TYPES.map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
            </label>
            <Field label="Email" type="email" placeholder="you@yourbank.com" value={v.email} onChange={set("email")} />
            <Field label="Phone" type="tel" placeholder="(512) 555-0142" value={v.phone} onChange={set("phone")} />
            <label className="block">
              <span className={`${LABEL} truncate`}>State (head office)</span>
              <select className={INPUT} value={v.state} onChange={(e) => set("state")(e.target.value)}>
                <option value="">Choose one</option>
                {US_STATES.map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
            </label>
            <label className="block">
              <span className={`${LABEL} truncate`}>Already have a PGI agreement?</span>
              <select className={INPUT} value={v.existing} onChange={(e) => set("existing")(e.target.value)}>
                <option value="">Choose one</option>
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>
            </label>
          </div>
          <label className="mt-5 flex items-start gap-3 text-sm text-bf-body">
            <input type="checkbox" className={BOX} checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>{US_LENDER_REGISTER_CONSENT}</span>
          </label>
          <SmsBox checked={sms} onChange={setSms} />
          {problems.length > 0 && (
            <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              Please add: {problems.join(", ")}.
            </div>
          )}
          <button type="submit" disabled={busy} className="bf-btn bf-btn--primary mt-6 w-full sm:w-auto">{busy ? "Sending..." : "Sign up"}</button>
        </form>
        <p className="mt-6 text-sm"><Link to="/us-broker-list" className="font-semibold text-[#1e3a8a] underline">Loan broker? Join the broker list.</Link></p>
        <p className="mt-10 text-xs leading-relaxed text-bf-body">{US_SMALL_PRINT}</p>
      </div>
    </main>
  );
}

export function USBrokerList() {
  const [v, setV] = useState({ name: "", firm: "", email: "", phone: "", state: "" });
  const [sms, setSms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const set = (k: keyof typeof v) => (x: string) => setV((p) => ({ ...p, [k]: x }));

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!v.name.trim() || !emailValid(v.email.trim())) { setErr("Please add your name and a valid email."); return; }
    setBusy(true); setErr(null);
    try {
      await apiRequest("/api/v1/crm/lead", {
        method: "POST",
        body: JSON.stringify({
          source: "us_broker_list", audience: "broker", name: v.name, email: v.email, phone: v.phone,
          company: v.firm || undefined, state: v.state || undefined,
          sms_consent: sms && Boolean(v.phone.trim()), sms_consent_text: sms ? US_SMS_CONSENT : undefined,
        }),
      });
      track("us_broker_list");
      setDone(true);
      window.scrollTo(0, 0);
    } catch {
      setErr("We could not send that. Please try again.");
    } finally { setBusy(false); }
  }

  if (done) return <Done title="You are on the list" text="Thank you. We will be in touch when there is news for loan brokers." />;

  return (
    <main className="bi-light min-h-screen bg-white text-[#0B1F3A]" style={{ colorScheme: "light" }} data-testid="us-broker-list">
      <div className="mx-auto max-w-2xl px-5 py-10 sm:py-12">
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">For United States commercial loan brokers</p>
        <h1 className="mt-2 text-3xl font-bold">Join the broker list</h1>
        <p className="mt-3 text-bf-body">
          Leave your details and we will keep you posted on Personal Guarantee Insurance for your clients.
          PGicover sets the offer, the program details and the conditions, and handles every application, quote and policy.
        </p>
        <form onSubmit={send} noValidate className="mt-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Your name" value={v.name} onChange={set("name")} />
            <Field label="Firm" value={v.firm} onChange={set("firm")} />
            <Field label="Email" type="email" placeholder="you@yourfirm.com" value={v.email} onChange={set("email")} />
            <Field label="Mobile (optional)" type="tel" placeholder="(512) 555-0142" value={v.phone} onChange={set("phone")} />
            <label className="block">
              <span className={`${LABEL} truncate`}>State</span>
              <select className={INPUT} value={v.state} onChange={(e) => set("state")(e.target.value)}>
                <option value="">Choose one</option>
                {US_STATES.map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
            </label>
          </div>
          <SmsBox checked={sms} onChange={setSms} />
          {err && <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{err}</div>}
          <button type="submit" disabled={busy} className="bf-btn bf-btn--primary mt-6 w-full sm:w-auto">{busy ? "Sending..." : "Join the list"}</button>
        </form>
        <p className="mt-6 text-sm"><Link to="/us-lender-signup" className="font-semibold text-[#1e3a8a] underline">Bank or lender? Sign up here.</Link></p>
        <p className="mt-10 text-xs leading-relaxed text-bf-body">{US_SMALL_PRINT}</p>
      </div>
    </main>
  );
}
