// BI_WEBSITE_PARTNER_INTAKE_v1 (Todd 2026-11-29) - the intake for banks and lenders that want to make their borrowers
// aware of Personal Guarantee Insurance. Opened from the link in our emails (?t= says who it was sent to, so the form
// starts filled in) or directly. It asks who the institution is, how it lends, who we deal with, whether it already has
// an agreement for personal guarantee insurance (answered and confirmed), and how it would tell borrowers. Sending it
// registers the institution with PGI as introduced by Boreal Risk Management. No rates, fees or program terms here.
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest } from "../api/request";
import { formatDone, formatLive, plainNumber, type FieldFormat } from "../lib/intakeFormat";

type Person = { name: string; title: string; email: string; phone: string };
const P = (): Person => ({ name: "", title: "", email: "", phone: "" });
export const INSTITUTION_TYPES = ["National bank", "State bank", "Credit union", "Canadian bank", "Non-bank lender", "Other"];
export const PRODUCTS = ["SBA 7(a)", "SBA 504", "CSBFP", "Term loans", "Lines of credit", "Commercial real estate", "Equipment finance", "Other"];
export const AWARENESS = ["Our loan officers mention it", "A link we share", "A handout", "Through a lender portal"];
export const NEW_TO_IT = "New to this? Leave it blank. We will show you what works.";
export const INTAKE_CONSENT =
  "I agree that Boreal Risk Management may register my institution with PGI (PGI America Ltd. in the United States, PGI Canada Ltd. in Canada) as introduced by Boreal Risk Management, and share the contact details on this form with PGI for that purpose.";
export const INTAKE_ATTEST = "I confirm the answers on this form are accurate, including the answer about existing agreements.";

export const INPUT = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-[#0B1F3A]";
export const LABEL = "block text-sm font-semibold text-[#0B1F3A] mb-1";
export const H2 = "text-xl font-bold text-[#0B1F3A] mt-10 mb-3";

export function Field({ label, value, onChange, type = "text", placeholder, format, hint }: {
  label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; format?: FieldFormat; hint?: string;
}) {
  // BI_WEBSITE_INTAKE_FORMAT_v1 - labels stay on one line so fields side by side line up; extra help sits under the box.
  const kind: FieldFormat = format ?? (type === "email" ? "email" : type === "tel" ? "phone" : "text");
  const mode = kind === "money" || kind === "count" ? "numeric" : kind === "phone" ? "tel" : kind === "email" ? "email" : kind === "url" ? "url" : undefined;
  return (
    <label className="block">
      <span className={`${LABEL} truncate`}>{label}</span>
      <input className={INPUT} type={type === "number" ? "text" : type} inputMode={mode} value={value} placeholder={placeholder}
        autoComplete={kind === "email" ? "email" : kind === "phone" ? "tel" : kind === "url" ? "url" : undefined}
        onChange={(e) => onChange(formatLive(kind, e.target.value))} onBlur={(e) => { const d = formatDone(kind, e.target.value); if (d !== value) onChange(d); }} />
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}
export function PersonFields({ title, value, onChange }: { title: string; value: Person; onChange: (p: Person) => void }) {
  const set = (k: keyof Person) => (v: string) => onChange({ ...value, [k]: v });
  return (
    <fieldset className="mt-4 rounded-lg border border-slate-200 p-4">
      <legend className="px-1 text-sm font-semibold text-[#0B1F3A]">{title}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name" value={value.name} onChange={set("name")} />
        <Field label="Title" value={value.title} onChange={set("title")} />
        <Field label="Email" type="email" value={value.email} onChange={set("email")} />
        <Field label="Phone" type="tel" value={value.phone} onChange={set("phone")} />
      </div>
    </fieldset>
  );
}
export function Checks({ options, value, onChange }: { options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {options.map((o) => (
        <label key={o} className="flex min-h-[44px] items-center gap-3 text-[#0B1F3A]">
          <input type="checkbox" className="h-5 w-5 flex-none accent-[#0B1F3A]" checked={value.includes(o)} onChange={(e) => onChange(e.target.checked ? [...value, o] : value.filter((x) => x !== o))} />
          {o}
        </label>
      ))}
    </div>
  );
}

// BI_WEBSITE_INTAKE_CLEANER_v1 (Todd 2026-11-30) - one contacts section (you, the decision-maker, compliance) and a
// slider for the share of guaranteed deals that stall or walk away, so we can say "X deals with a guarantee, Y% walk".
export type Role = { key: string; label: string; required?: boolean; sameAs?: string };
export function ContactsSection({ roles, values, onChange, same, onSame }: {
  roles: Role[]; values: Record<string, Person>; onChange: (key: string, p: Person) => void;
  same: Record<string, boolean>; onSame: (key: string, v: boolean) => void;
}) {
  // Tabs: only "You" is needed now; the decision-maker and compliance can be added later or marked "Same as me".
  const [tab, setTab] = useState(roles[0]?.key ?? "you");
  const filled = (k: string) => !!(same[k] || values[k]?.name || values[k]?.email);
  const r = roles.find((x) => x.key === tab) ?? roles[0];
  const v = values[r.key] ?? P();
  const set = (k: keyof Person) => (x: string) => onChange(r.key, { ...v, [k]: x });
  const isSame = !!(r.sameAs && same[r.key]);
  return (
    <div data-testid="intake-contacts">
      <div role="tablist" aria-label="Contacts" className="flex gap-1 overflow-x-auto border-b border-slate-200">
        {roles.map((x) => (
          <button key={x.key} type="button" role="tab" aria-selected={tab === x.key} onClick={() => setTab(x.key)} data-testid={`contact-tab-${x.key}`}
            className={`flex min-h-[44px] flex-none items-center gap-2 border-b-2 px-4 text-sm font-semibold ${tab === x.key ? "border-[#0B1F3A] text-[#0B1F3A]" : "border-transparent text-slate-500"}`}>
            {x.label}
            {filled(x.key) ? <span aria-label="added" className="text-emerald-600">✓</span> : !x.required ? <span className="font-normal text-slate-400">+</span> : null}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="rounded-b-lg border border-t-0 border-slate-200 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-slate-600">{r.required ? "Required." : "Optional. Add now or later."}</p>
          {r.sameAs && (
            <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#0B1F3A]">
              <input type="checkbox" className="h-5 w-5 accent-[#0B1F3A]" checked={isSame} onChange={(e) => onSame(r.key, e.target.checked)} />
              Same as {r.sameAs}
            </label>
          )}
        </div>
        {!isSame && (
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <Field label="Name" value={v.name} onChange={set("name")} />
            <Field label="Title" value={v.title} onChange={set("title")} />
            <Field label="Email" type="email" placeholder="name@company.com" value={v.email} onChange={set("email")} />
            <Field label="Phone" type="tel" placeholder="(555) 555-5555" value={v.phone} onChange={set("phone")} />
          </div>
        )}
      </div>
    </div>
  );
}
/** The share of guaranteed deals that stall or walk away over the guarantee, as a percentage, with the count it means. */
export function WalkAwaySlider({ label, perYear, value, onChange, noun }: { label: string; perYear: string; value: string; onChange: (v: string) => void; noun: string }) {
  const pct = value === "" ? 0 : Number(value);
  const n = plainNumber(perYear);
  const lost = n > 0 && value !== "" ? Math.round((n * pct) / 100) : null;
  return (
    <div className="mt-5" data-testid="walk-away-slider">
      <span className={LABEL}>{label}</span>
      <div className="flex items-center gap-4">
        <input type="range" min={0} max={50} step={1} value={pct} aria-label={label} className="h-11 w-full accent-[#0B1F3A]"
          onChange={(e) => onChange(e.target.value)} />
        <span className="w-16 flex-none text-right text-xl font-bold text-[#0B1F3A]">{value === "" ? "—" : `${pct}%`}</span>
      </div>
      <div className="flex justify-between text-xs text-slate-500"><span>0%</span><span>25%</span><span>50% or more</span></div>
      <p className="mt-2 text-sm text-slate-600">
        {value === "" ? "Move the slider to your best guess." : lost !== null ? `About ${lost.toLocaleString("en-US")} of your ${n.toLocaleString("en-US")} ${noun} a year.` : "Add how many a year above to see the number of deals."}
      </p>
    </div>
  );
}

export default function PartnerIntake() {
  const [params] = useSearchParams();
  const t = params.get("t") ?? "";
  const [inst, setInst] = useState({ legal_name: "", website: "", type: "", regulator: "", regulator_id: "", head_office: "", regions: "", country: "" });
  const [lending, setLending] = useState({ products: [] as string[], loan_size: "", guaranteed_loans_per_year: "", guarantee_stalls: "" });
  const [contacts, setContacts] = useState<Record<string, Person>>({ you: P(), decision_maker: P(), compliance: P() });
  const [same, setSame] = useState<Record<string, boolean>>({});
  const [loanOfficers, setLoanOfficers] = useState("");
  const [existing, setExisting] = useState({ has_agreement: "", with: "", since: "" });
  const [setup, setSetup] = useState({ awareness: [] as string[], loan_system: "", connection: "", compliance_review: "", review_time: "" });
  const [attest, setAttest] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);

  useEffect(() => {
    if (!t) return;
    apiRequest<{ contact: { name?: string; title?: string; email?: string; phone?: string; company?: string; website?: string; country?: string } | null }>(
      `/api/v1/bi/public/partner-intake?t=${encodeURIComponent(t)}`,
      { cache: "no-store", redirect: "error", referrerPolicy: "no-referrer" },
    ).then((r) => {
      const c = r?.contact;
      if (!c) return;
      setContacts((x) => ({ ...x, you: { name: c.name ?? "", title: c.title ?? "", email: c.email ?? "", phone: c.phone ?? "" } }));
      setInst((x) => ({ ...x, legal_name: c.company ?? "", website: c.website ?? "", country: (c.country ?? "").toUpperCase().slice(0, 2) }));
    }).catch(() => undefined);
  }, [t]);

  const pick = (k: string) => (same[k] ? contacts.you : contacts[k] ?? P());
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || done) return;
    setBusy(true);
    setProblems([]);
    try {
      await apiRequest("/api/v1/bi/public/partner-intake", {
        method: "POST",
        body: JSON.stringify({ t: t || undefined, answers: {
          institution: inst,
          lending: { ...lending, guarantee_stalls: lending.guarantee_stalls === "" ? "" : `${lending.guarantee_stalls}%` },
          people: { decision_maker: pick("decision_maker"), compliance: pick("compliance"), loan_officers: loanOfficers },
          existing, setup, submitter: contacts.you, attest, consent,
        } }),
      });
      setDone(true);
      window.scrollTo(0, 0);
    } catch (err) {
      const detail = (err as { detail?: { problems?: string[] } })?.detail;
      setProblems(detail?.problems?.length ? detail.problems : ["We could not send the form. Please try again."]);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <main className="bi-light min-h-screen bg-white text-[#0B1F3A]" style={{ colorScheme: "light" }}><div className="mx-auto max-w-2xl px-4 py-16">
        <h1 className="text-3xl font-bold text-[#0B1F3A]">Thank you</h1>
        <p className="mt-4 text-bf-body">We have your details. Someone from Boreal Risk Management will contact you shortly about next steps.</p>
      </div></main>
    );
  }

  return (
    <main className="bi-light min-h-screen bg-white text-[#0B1F3A]" style={{ colorScheme: "light" }}><div className="mx-auto max-w-3xl px-5 py-10 sm:py-12">
      <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">For banks and lenders</p>
      <h1 className="mt-2 text-3xl font-bold text-[#0B1F3A]">Sign up as a partner</h1>
      <p className="mt-3 text-bf-body">
        It takes about a minute. Sign up so we can set you up to make your borrowers aware of Personal Guarantee Insurance; add more about your
        institution now or later. The program, its details and its conditions come from PGI, the licensed broker.
      </p>
      <p className="mt-3 text-sm"><Link to={t ? `/broker-intake?t=${encodeURIComponent(t)}` : "/broker-intake"} className="font-semibold text-[#1e3a8a] underline">Commercial loan broker? Use the broker intake.</Link></p>
      <form onSubmit={send} noValidate>
        {/* BI_WEBSITE_QUICK_PARTNER_SIGNUP_v1 (Todd 2026-12-01: make signing up as easy as possible) - only what is needed
            to register comes first; the rest of the intake is optional and folded away below. */}
        <h2 className={H2}>Sign up</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Your name" value={contacts.you.name} onChange={(v) => setContacts((x) => ({ ...x, you: { ...x.you, name: v } }))} />
          <Field label="Your email" type="email" placeholder="name@yourbank.com" value={contacts.you.email} onChange={(v) => setContacts((x) => ({ ...x, you: { ...x.you, email: v } }))} />
          <Field label="Institution (legal name)" value={inst.legal_name} onChange={(v) => setInst({ ...inst, legal_name: v })} />
          <label className="block">
            <span className={`${LABEL} truncate`}>Type of institution</span>
            <select className={INPUT} value={inst.type} onChange={(e) => setInst({ ...inst, type: e.target.value })}>
              <option value="">Choose one</option>
              {INSTITUTION_TYPES.map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
        </div>
        <span className={`${LABEL} mt-5`}>Do you currently have a signed agreement with anyone to offer or promote personal guarantee insurance?</span>
        <div className="flex gap-6 text-[#0B1F3A]">
          {["no", "yes"].map((v) => (
            <label key={v} className="flex min-h-[44px] items-center gap-3">
              <input type="radio" className="h-5 w-5 accent-[#0B1F3A]" name="has_agreement" checked={existing.has_agreement === v} onChange={() => setExisting({ ...existing, has_agreement: v })} />
              {v === "yes" ? "Yes" : "No"}
            </label>
          ))}
        </div>
        {existing.has_agreement === "yes" && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Who is the agreement with?" value={existing.with} onChange={(v) => setExisting({ ...existing, with: v })} />
            <Field label="Since when?" type="month" value={existing.since} onChange={(v) => setExisting({ ...existing, since: v })} />
          </div>
        )}
        <div className="mt-6 space-y-3 text-[#0B1F3A]">
          <label className="flex items-start gap-3"><input className="mt-0.5 h-5 w-5 flex-none accent-[#0B1F3A]" type="checkbox" checked={attest} onChange={(e) => setAttest(e.target.checked)} /> <span>{INTAKE_ATTEST}</span></label>
          <label className="flex items-start gap-3"><input className="mt-0.5 h-5 w-5 flex-none accent-[#0B1F3A]" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> <span>{INTAKE_CONSENT}</span></label>
        </div>
        {problems.length > 0 && (
          <div role="alert" className="mt-6 rounded-lg border border-red-300 bg-red-50 p-4 text-red-800">
            <p className="font-semibold">Please complete:</p>
            <ul className="mt-1 list-disc pl-5">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        )}
        <button type="submit" disabled={busy} className="bf-btn bf-btn--primary mt-6 w-full text-lg sm:w-auto">{busy ? "Sending…" : "Sign up"}</button>

        <details className="mt-10 rounded-xl border border-slate-200 p-4" data-testid="intake-more">
          <summary className="cursor-pointer text-lg font-semibold text-[#0B1F3A]">Tell us more (optional) - it helps us set you up faster</summary>
        <h2 className={H2}>Your institution</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Website" format="url" placeholder="yourbank.com" value={inst.website} onChange={(v) => setInst({ ...inst, website: v })} />
          <label className="block">
            <span className={LABEL}>Country</span>
            <select className={INPUT} value={inst.country} onChange={(e) => setInst({ ...inst, country: e.target.value })}>
              <option value="">Choose one</option>
              <option value="US">United States</option>
              <option value="CA">Canada</option>
            </select>
          </label>
          <Field label="Regulator" placeholder="OCC, FDIC, NCUA, state or OSFI" value={inst.regulator} onChange={(v) => setInst({ ...inst, regulator: v })} />
          <Field label="Regulator ID" placeholder="FDIC cert, NCUA charter or licence no." value={inst.regulator_id} onChange={(v) => setInst({ ...inst, regulator_id: v })} />
          <Field label="Head office address" value={inst.head_office} onChange={(v) => setInst({ ...inst, head_office: v })} />
          <Field label="States or provinces you lend in" format="regions" placeholder="TX, OK, NM" value={inst.regions} onChange={(v) => setInst({ ...inst, regions: v })} />
        </div>

        <h2 className={H2}>Your lending</h2>
        <span className={LABEL}>Business loan products</span>
        <Checks options={PRODUCTS} value={lending.products} onChange={(v) => setLending({ ...lending, products: v })} />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Typical loan size" format="money" placeholder="$750,000" value={lending.loan_size} onChange={(v) => setLending({ ...lending, loan_size: v })} />
          <Field label="Guaranteed loans a year" format="count" placeholder="120" hint="About how many business loans a year carry a personal guarantee." value={lending.guaranteed_loans_per_year} onChange={(v) => setLending({ ...lending, guaranteed_loans_per_year: v })} />
        </div>
        <WalkAwaySlider label="Of those, what share stall or the borrower walks away over the guarantee?" noun="guaranteed loans"
          perYear={lending.guaranteed_loans_per_year} value={lending.guarantee_stalls} onChange={(v) => setLending({ ...lending, guarantee_stalls: v })} />

        <h2 className={H2}>Setting up</h2>
        <span className={LABEL}>If you currently offer insurance, how do you let your borrowers know the option exists?</span>
        <p className="mb-2 text-sm text-slate-600">{NEW_TO_IT}</p>
        <Checks options={AWARENESS} value={setup.awareness} onChange={(v) => setSetup({ ...setup, awareness: v })} />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Loan origination system" placeholder="nCino, Abrigo, other" value={setup.loan_system} onChange={(v) => setSetup({ ...setup, loan_system: v })} />
          <label className="block">
            <span className={`${LABEL} truncate`}>How you would like to work</span>
            <select className={INPUT} value={setup.connection} onChange={(e) => setSetup({ ...setup, connection: e.target.value })}>
              <option value="">Choose one</option>
              <option value="portal">A web portal</option>
              <option value="api">A connection to our system</option>
              <option value="unsure">Not sure yet</option>
            </select>
          </label>
          <label className="block">
            <span className={`${LABEL} truncate`}>Compliance approves materials first?</span>
            <select className={INPUT} value={setup.compliance_review} onChange={(e) => setSetup({ ...setup, compliance_review: e.target.value })}>
              <option value="">Choose one</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
              <option value="unsure">Not sure</option>
            </select>
          </label>
          <label className="block">
            <span className={`${LABEL} truncate`}>If yes, how long does it take?</span>
            <select className={INPUT} value={setup.review_time} onChange={(e) => setSetup({ ...setup, review_time: e.target.value })}>
              <option value="">Choose one</option>
              {["Under 2 weeks", "2 to 4 weeks", "1 to 3 months", "Longer than 3 months"].map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
          <Field label="Loan officers who need access" format="count" placeholder="12" value={loanOfficers} onChange={setLoanOfficers} />
        </div>

        <h2 className={H2}>Contacts</h2>
        <ContactsSection
          roles={[{ key: "you", label: "You", required: true }, { key: "decision_maker", label: "Decision-maker", sameAs: "me" }, { key: "compliance", label: "Compliance contact", sameAs: "me" }]}
          values={contacts} onChange={(k, p) => setContacts((x) => ({ ...x, [k]: p }))}
          same={same} onSame={(k, v) => setSame((x) => ({ ...x, [k]: v }))} />

          <button type="submit" disabled={busy} className="bf-btn bf-btn--primary mt-8 w-full text-lg sm:w-auto">{busy ? "Sending…" : "Sign up"}</button>
        </details>
      </form>
    </div></main>
  );
}
