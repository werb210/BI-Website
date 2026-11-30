// BI_WEBSITE_PARTNER_INTAKE_v1 (Todd 2026-11-29) - the intake for banks and lenders that want to make their borrowers
// aware of Personal Guarantee Insurance. Opened from the link in our emails (?t= says who it was sent to, so the form
// starts filled in) or directly. It asks who the institution is, how it lends, who we deal with, whether it already has
// an agreement for personal guarantee insurance (answered and confirmed), and how it would tell borrowers. Sending it
// registers the institution with PGI as introduced by Boreal Risk Management. No rates, fees or program terms here.
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest } from "../api/request";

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

export function Field({ label, value, onChange, type = "text", placeholder }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return (
    <label className="block">
      <span className={LABEL}>{label}</span>
      <input className={INPUT} type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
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
  return (
    <div className="space-y-4" data-testid="intake-contacts">
      {roles.map((r) => {
        const v = values[r.key] ?? P();
        const set = (k: keyof Person) => (x: string) => onChange(r.key, { ...v, [k]: x });
        const isSame = !!(r.sameAs && same[r.key]);
        return (
          <div key={r.key} className="rounded-lg border border-slate-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-[#0B1F3A]">{r.label}{r.required ? "" : <span className="font-normal text-slate-500"> (optional)</span>}</p>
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
                <Field label="Email" type="email" value={v.email} onChange={set("email")} />
                <Field label="Phone" type="tel" value={v.phone} onChange={set("phone")} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
/** The share of guaranteed deals that stall or walk away over the guarantee, as a percentage, with the count it means. */
export function WalkAwaySlider({ label, perYear, value, onChange, noun }: { label: string; perYear: string; value: string; onChange: (v: string) => void; noun: string }) {
  const pct = value === "" ? 0 : Number(value);
  const n = Number(String(perYear).replace(/[^0-9.]/g, ""));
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
        {value === "" ? "Move the slider to your best guess." : lost !== null ? `About ${lost} of your ${n} ${noun} a year.` : "Add how many a year above to see the number of deals."}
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
      <h1 className="mt-2 text-3xl font-bold text-[#0B1F3A]">Partner intake</h1>
      <p className="mt-3 text-bf-body">
        Tell us about your institution so we can set you up to make your borrowers aware of Personal Guarantee Insurance. It takes about five minutes.
        The program, its details and its conditions come from PGI, the licensed broker.
      </p>
      <p className="mt-3 text-sm"><Link to="/broker-intake" className="font-semibold text-[#1e3a8a] underline">Commercial loan broker? Use the broker intake.</Link></p>
      <form onSubmit={send} noValidate>
        <h2 className={H2}>Your institution</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Legal name" value={inst.legal_name} onChange={(v) => setInst({ ...inst, legal_name: v })} />
          <Field label="Website" value={inst.website} onChange={(v) => setInst({ ...inst, website: v })} />
          <label className="block">
            <span className={LABEL}>Type of institution</span>
            <select className={INPUT} value={inst.type} onChange={(e) => setInst({ ...inst, type: e.target.value })}>
              <option value="">Choose one</option>
              {INSTITUTION_TYPES.map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
          <label className="block">
            <span className={LABEL}>Country</span>
            <select className={INPUT} value={inst.country} onChange={(e) => setInst({ ...inst, country: e.target.value })}>
              <option value="">Choose one</option>
              <option value="US">United States</option>
              <option value="CA">Canada</option>
            </select>
          </label>
          <Field label="Regulator (e.g. OCC, FDIC, NCUA, state, OSFI)" value={inst.regulator} onChange={(v) => setInst({ ...inst, regulator: v })} />
          <Field label="Regulator ID (FDIC certificate, NCUA charter or licence number)" value={inst.regulator_id} onChange={(v) => setInst({ ...inst, regulator_id: v })} />
          <Field label="Head office address" value={inst.head_office} onChange={(v) => setInst({ ...inst, head_office: v })} />
          <Field label="States or provinces you lend in" value={inst.regions} onChange={(v) => setInst({ ...inst, regions: v })} />
        </div>

        <h2 className={H2}>Your lending</h2>
        <span className={LABEL}>Business loan products</span>
        <Checks options={PRODUCTS} value={lending.products} onChange={(v) => setLending({ ...lending, products: v })} />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Typical loan size" placeholder="e.g. $150,000 to $2 million" value={lending.loan_size} onChange={(v) => setLending({ ...lending, loan_size: v })} />
          <Field label="Business loans a year with a personal guarantee (about)" type="number" placeholder="e.g. 120" value={lending.guaranteed_loans_per_year} onChange={(v) => setLending({ ...lending, guaranteed_loans_per_year: v })} />
        </div>
        <WalkAwaySlider label="Of those, what share stall or the borrower walks away over the guarantee?" noun="guaranteed loans"
          perYear={lending.guaranteed_loans_per_year} value={lending.guarantee_stalls} onChange={(v) => setLending({ ...lending, guarantee_stalls: v })} />

        <h2 className={H2}>Existing arrangements</h2>
        <span className={LABEL}>Do you currently have a signed agreement with anyone to offer or promote personal guarantee insurance?</span>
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
            <Field label="Since when?" value={existing.since} onChange={(v) => setExisting({ ...existing, since: v })} />
          </div>
        )}

        <h2 className={H2}>Setting up</h2>
        <span className={LABEL}>If you currently offer insurance, how do you let your borrowers know the option exists?</span>
        <p className="mb-2 text-sm text-slate-600">{NEW_TO_IT}</p>
        <Checks options={AWARENESS} value={setup.awareness} onChange={(v) => setSetup({ ...setup, awareness: v })} />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Loan origination system (e.g. nCino, Abrigo)" value={setup.loan_system} onChange={(v) => setSetup({ ...setup, loan_system: v })} />
          <label className="block">
            <span className={LABEL}>How you would like to work</span>
            <select className={INPUT} value={setup.connection} onChange={(e) => setSetup({ ...setup, connection: e.target.value })}>
              <option value="">Choose one</option>
              <option value="portal">A web portal</option>
              <option value="api">A connection to our system</option>
              <option value="unsure">Not sure yet</option>
            </select>
          </label>
          <label className="block">
            <span className={LABEL}>Does compliance need to approve materials first?</span>
            <select className={INPUT} value={setup.compliance_review} onChange={(e) => setSetup({ ...setup, compliance_review: e.target.value })}>
              <option value="">Choose one</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
              <option value="unsure">Not sure</option>
            </select>
          </label>
          <Field label="If yes, about how long does that take?" value={setup.review_time} onChange={(v) => setSetup({ ...setup, review_time: v })} />
          <Field label="Loan officers who need access (about)" type="number" value={loanOfficers} onChange={setLoanOfficers} />
        </div>

        <h2 className={H2}>Contacts</h2>
        <ContactsSection
          roles={[{ key: "you", label: "You", required: true }, { key: "decision_maker", label: "Decision-maker for this program", sameAs: "me" }, { key: "compliance", label: "Compliance contact", sameAs: "me" }]}
          values={contacts} onChange={(k, p) => setContacts((x) => ({ ...x, [k]: p }))}
          same={same} onSame={(k, v) => setSame((x) => ({ ...x, [k]: v }))} />

        <div className="mt-8 space-y-3 text-[#0B1F3A]">
          <label className="flex items-start gap-3"><input className="mt-0.5 h-5 w-5 flex-none accent-[#0B1F3A]" type="checkbox" checked={attest} onChange={(e) => setAttest(e.target.checked)} /> <span>{INTAKE_ATTEST}</span></label>
          <label className="flex items-start gap-3"><input className="mt-0.5 h-5 w-5 flex-none accent-[#0B1F3A]" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> <span>{INTAKE_CONSENT}</span></label>
        </div>

        {problems.length > 0 && (
          <div role="alert" className="mt-6 rounded-lg border border-red-300 bg-red-50 p-4 text-red-800">
            <p className="font-semibold">Please complete:</p>
            <ul className="mt-1 list-disc pl-5">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        )}
        <button type="submit" disabled={busy} className="bf-btn bf-btn--primary mt-8 w-full text-lg sm:w-auto">{busy ? "Sending…" : "Send"}</button>
      </form>
    </div></main>
  );
}
