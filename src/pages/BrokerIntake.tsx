// BI_WEBSITE_BROKER_INTAKE_v1 (Todd 2026-11-29) - the intake for commercial loan brokers who want to offer Personal
// Guarantee Insurance to their clients. Same shape as the partner intake for banks and lenders, with the questions
// that matter for a broker: where the firm works, whether it holds an insurance producer licence, the deals it places
// and with which lenders. Opened from our email link (?t= starts it filled in) or directly. Brokers are recorded but
// not put on the PGI register until the broker arrangement with PGI America Ltd. is settled.
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest } from "../api/request";
import { Checks, ContactsSection, Field, H2, INPUT, LABEL, NEW_TO_IT, PRODUCTS, WalkAwaySlider, INTAKE_ATTEST, INTAKE_CONSENT } from "./PartnerIntake";

type Person = { name: string; title: string; email: string; phone: string };
const P = (): Person => ({ name: "", title: "", email: "", phone: "" });
export const BROKER_TELL = ["In conversation", "A link we share", "A handout", "In our proposals"];
const BOX = "h-5 w-5 flex-none accent-[#0B1F3A]";

export default function BrokerIntake() {
  const [params] = useSearchParams();
  const t = params.get("t") ?? "";
  const [firm, setFirm] = useState({ legal_name: "", website: "", country: "", head_office: "", regions: "" });
  const [broker, setBroker] = useState({ licensed: "", deals_per_year: "", lenders_used: "" });
  const [deals, setDeals] = useState({ products: [] as string[], loan_size: "", guaranteed_loans_per_year: "", guarantee_stalls: "" });
  const [contacts, setContacts] = useState<Record<string, Person>>({ you: P(), decision_maker: P(), compliance: P() });
  const [same, setSame] = useState<Record<string, boolean>>({});
  const [existing, setExisting] = useState({ has_agreement: "", with: "", since: "" });
  const [tell, setTell] = useState<string[]>([]);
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
      setFirm((x) => ({ ...x, legal_name: c.company ?? "", website: c.website ?? "", country: (c.country ?? "").toUpperCase().slice(0, 2) }));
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
        body: JSON.stringify({
          t: t || undefined,
          answers: {
            kind: "broker",
            institution: { ...firm, type: "Commercial loan broker" },
            lending: { ...deals, guarantee_stalls: deals.guarantee_stalls === "" ? "" : `${deals.guarantee_stalls}%` }, broker,
            people: { decision_maker: pick("decision_maker"), compliance: pick("compliance") },
            existing, setup: { awareness: tell }, submitter: contacts.you, attest, consent,
          },
        }),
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
      <main className="bi-light min-h-screen bg-white text-[#0B1F3A]" style={{ colorScheme: "light" }}><div className="mx-auto max-w-2xl px-5 py-16">
        <h1 className="text-3xl font-bold text-[#0B1F3A]">Thank you</h1>
        <p className="mt-4 text-bf-body">We have your details. Someone from Boreal Risk Management will contact you shortly about next steps.</p>
      </div></main>
    );
  }

  return (
    <main className="bi-light min-h-screen bg-white text-[#0B1F3A]" style={{ colorScheme: "light" }} data-testid="broker-intake"><div className="mx-auto max-w-3xl px-5 py-10 sm:py-12">
      <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">For commercial loan brokers</p>
      <h1 className="mt-2 text-3xl font-bold text-[#0B1F3A]">Broker intake</h1>
      <p className="mt-3 text-bf-body">
        Tell us about your firm so we can set you up to let your clients know a personal guarantee can be insured. It takes about five minutes.
        The program, its details and its conditions come from PGI, the licensed broker.
      </p>
      <p className="mt-3 text-sm"><Link to={t ? `/partner-intake?t=${encodeURIComponent(t)}` : "/partner-intake"} className="font-semibold text-[#1e3a8a] underline">Bank or lender? Use the partner intake.</Link></p>
      <form onSubmit={send} noValidate>
        <h2 className={H2}>Your firm</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Legal name of the firm" value={firm.legal_name} onChange={(v) => setFirm({ ...firm, legal_name: v })} />
          <Field label="Website" format="url" placeholder="yourfirm.com" value={firm.website} onChange={(v) => setFirm({ ...firm, website: v })} />
          <label className="block">
            <span className={`${LABEL} truncate`}>Country</span>
            <select className={INPUT} value={firm.country} onChange={(e) => setFirm({ ...firm, country: e.target.value })}>
              <option value="">Choose one</option>
              <option value="US">United States</option>
              <option value="CA">Canada</option>
            </select>
          </label>
          <Field label="States or provinces you work in" format="regions" placeholder="TX, OK, NM" value={firm.regions} onChange={(v) => setFirm({ ...firm, regions: v })} />
          <Field label="Office address" value={firm.head_office} onChange={(v) => setFirm({ ...firm, head_office: v })} />
          <label className="block">
            <span className={`${LABEL} truncate`}>Insurance producer licence?</span>
            <select className={INPUT} value={broker.licensed} onChange={(e) => setBroker({ ...broker, licensed: e.target.value })}>
              <option value="">Choose one</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
              <option value="unsure">Not sure</option>
            </select>
          </label>
        </div>

        <h2 className={H2}>The deals you place</h2>
        <span className={LABEL}>Loan types</span>
        <Checks options={PRODUCTS} value={deals.products} onChange={(v) => setDeals({ ...deals, products: v })} />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Deals you place a year" format="count" placeholder="60" value={broker.deals_per_year} onChange={(v) => setBroker({ ...broker, deals_per_year: v })} />
          <Field label="Typical loan size" format="money" placeholder="$1,000,000" value={deals.loan_size} onChange={(v) => setDeals({ ...deals, loan_size: v })} />
          <Field label="Of those, with a personal guarantee" format="count" placeholder="40" value={deals.guaranteed_loans_per_year} onChange={(v) => setDeals({ ...deals, guaranteed_loans_per_year: v })} />
        </div>
        <WalkAwaySlider label="Of those, what share stall or the client walks away over the guarantee?" noun="guaranteed deals"
          perYear={deals.guaranteed_loans_per_year} value={deals.guarantee_stalls} onChange={(v) => setDeals({ ...deals, guarantee_stalls: v })} />
        <div className="mt-3">
          <Field label="Lenders you place with most" placeholder="Live Oak, Huntington, local banks" value={broker.lenders_used} onChange={(v) => setBroker({ ...broker, lenders_used: v })} />
        </div>

        <h2 className={H2}>Existing arrangements</h2>
        <span className={LABEL}>Do you currently have a signed agreement with anyone to offer or promote personal guarantee insurance?</span>
        <div className="flex gap-6 text-[#0B1F3A]">
          {["no", "yes"].map((v) => (
            <label key={v} className="flex min-h-[44px] items-center gap-3">
              <input type="radio" className={BOX} name="has_agreement" checked={existing.has_agreement === v} onChange={() => setExisting({ ...existing, has_agreement: v })} />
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

        <h2 className={H2}>Telling clients</h2>
        <span className={LABEL}>If you currently offer insurance, how do you let your clients know the option exists?</span>
        <p className="mb-2 text-sm text-slate-600">{NEW_TO_IT}</p>
        <Checks options={BROKER_TELL} value={tell} onChange={setTell} />

        <h2 className={H2}>Contacts</h2>
        <ContactsSection
          roles={[{ key: "you", label: "You", required: true }, { key: "decision_maker", label: "Principal or owner", sameAs: "me" }, { key: "compliance", label: "Compliance contact", sameAs: "me" }]}
          values={contacts} onChange={(k, p) => setContacts((x) => ({ ...x, [k]: p }))}
          same={same} onSame={(k, v) => setSame((x) => ({ ...x, [k]: v }))} />

        <div className="mt-8 space-y-3 text-[#0B1F3A]">
          <label className="flex items-start gap-3"><input className={`mt-0.5 ${BOX}`} type="checkbox" checked={attest} onChange={(e) => setAttest(e.target.checked)} /> <span>{INTAKE_ATTEST}</span></label>
          <label className="flex items-start gap-3"><input className={`mt-0.5 ${BOX}`} type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> <span>{INTAKE_CONSENT.replace("my institution", "my firm")}</span></label>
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
