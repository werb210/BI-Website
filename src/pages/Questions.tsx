// BI_WEBSITE_PGI_KB_v1 (Todd 2026-12-17) - boreal.insure/questions: the US Personal Guarantee Insurance knowledge base.
// Every answer is written by PGI America Ltd. and approved by Boreal staff before it appears (agreement section 3.3).
// Visitors can search the answers and ask a new question; who they are is required, contact details are optional and
// never shown. As they type a question, matching answers appear so the same question is not asked twice.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/request";
import { CANADA_SITE_URL, PGI_DISCLAIMER, PGICOVER_APPLY_URL, VOID_LINE } from "../lib/pgiPartner";

export type Answer = { id: string; question: string; answer: string; category: string; answered_on: string | null };
export const CATEGORY_LABEL: Record<string, string> = {
  claims: "Claims and payment", cost: "Cost and cancellation", sba: "SBA loans", underwriting: "Underwriting",
  lenders: "The lender's role", other: "Other questions",
};
const ORDER = ["claims", "cost", "sba", "underwriting", "lenders", "other"];
export const ROLES: Array<[string, string]> = [["lender", "A lender"], ["bank", "A bank"], ["broker", "A loan broker"], ["business_owner", "A business owner"], ["other", "Other"]];

const STOP = new Set("a an the is are do does can i we you it of to for on in and or what how when if with be by my our this that will".split(" "));
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
/** Answers that share words with the text, best first. */
export function matching(list: Answer[], text: string, max = 3): Answer[] {
  const want = new Set(words(text));
  if (want.size === 0) return [];
  return list
    .map((a) => ({ a, n: words(`${a.question} ${a.answer}`).filter((w) => want.has(w)).length }))
    .filter((x) => x.n >= Math.min(2, want.size))
    .sort((x, y) => y.n - x.n)
    .slice(0, max)
    .map((x) => x.a);
}
const day = (v: string | null) => (v ? new Date(v).toLocaleDateString("en-US", { year: "numeric", month: "long" }) : "");

function AskForm({ answers }: { answers: Answer[] }) {
  const [f, setF] = useState({ question: "", role: "", name: "", email: "", firm: "", notify: false, website: "" });
  const [state, setState] = useState<"idle" | "sending" | "sent" | "owner">("idle");
  const [problems, setProblems] = useState<string[]>([]);
  const similar = useMemo(() => matching(answers, f.question), [answers, f.question]);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((x) => ({ ...x, [k]: k === "notify" ? (e.target as HTMLInputElement).checked : e.target.value }));

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const p: string[] = [];
    if (f.question.trim().length < 10) p.push("Please write your question in a full sentence.");
    if (!f.role) p.push("Please choose who you are.");
    if (f.notify && !f.email.trim()) p.push("Add your email address so we can tell you when it is answered.");
    setProblems(p);
    if (p.length) return;
    setState("sending");
    try {
      const r = await apiRequest<{ ok: boolean; owner?: boolean }>("/api/v1/bi/public/kb/questions", { method: "POST", body: JSON.stringify(f) });
      setState(r.owner ? "owner" : "sent");
    } catch (err: any) {
      const detail = err?.detail as { problems?: string[] } | undefined;
      setProblems(detail?.problems?.length ? detail.problems : ["Your question could not be sent. Please try again in a minute."]);
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-[#0B1F3A]">
        <p className="m-0 font-semibold">Thank you. Your question has been sent to PGicover.</p>
        <p className="mb-0 mt-2 text-sm">Approved answers are added to this page{f.notify ? ", and we will email you when yours is answered" : ""}.</p>
      </div>
    );
  }
  if (state === "owner") {
    return (
      <div role="status" className="rounded-2xl border border-blue-200 bg-blue-50 p-6 text-[#0B1F3A]">
        <p className="m-0 font-semibold">Thank you. Your question has been passed to PGicover.</p>
        <p className="mb-0 mt-2 text-sm">
          Boreal works with lenders and brokers, so PGicover answers business owners directly. You can also learn more and apply at{" "}
          <a href={PGICOVER_APPLY_URL} className="text-blue-700">pgicover.com</a>.
        </p>
      </div>
    );
  }
  return (
    <form onSubmit={send} className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" noValidate>
      <label className="grid gap-1 text-sm font-medium text-[#0B1F3A]">
        Your question
        <textarea value={f.question} onChange={set("question")} rows={3} maxLength={1500} required
          className="rounded-lg border border-slate-300 p-3 text-base font-normal" placeholder="For example: does the policy work with SBA 504 loans?" />
      </label>
      {similar.length > 0 && (
        <div data-testid="kb-similar" className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
          <p className="m-0 font-medium">These may already answer it:</p>
          <ul className="mb-0 mt-1 pl-5">{similar.map((a) => <li key={a.id}><a href={`#q-${a.id}`} className="text-blue-700">{a.question}</a></li>)}</ul>
        </div>
      )}
      <label className="grid gap-1 text-sm font-medium text-[#0B1F3A]">
        I am
        <select value={f.role} onChange={set("role")} required className="rounded-lg border border-slate-300 p-3 text-base font-normal">
          <option value="">Choose one</option>
          {ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>
      <fieldset className="grid gap-3 rounded-lg border border-slate-200 p-4">
        <legend className="px-1 text-sm text-slate-600">Optional: so we can reply to you (never shown on this page)</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          <input aria-label="Your name" placeholder="Your name" value={f.name} onChange={set("name")} className="rounded-lg border border-slate-300 p-3" />
          <input aria-label="Email" type="email" placeholder="Email" value={f.email} onChange={set("email")} className="rounded-lg border border-slate-300 p-3" />
          <input aria-label="Firm" placeholder="Bank or firm" value={f.firm} onChange={set("firm")} className="rounded-lg border border-slate-300 p-3" />
        </div>
        <label className="flex items-center gap-2 text-sm text-[#0B1F3A]">
          <input type="checkbox" checked={f.notify} onChange={set("notify")} /> Email me when my question is answered
        </label>
      </fieldset>
      {/* People never see this field; bots fill it in. */}
      <input type="text" name="website" value={f.website} onChange={set("website")} tabIndex={-1} autoComplete="off" aria-hidden="true"
        style={{ position: "absolute", left: "-10000px", width: 1, height: 1, opacity: 0 }} />
      {problems.length > 0 && <ul role="alert" className="m-0 pl-5 text-sm text-red-700">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={state === "sending"} className="rounded-full bg-blue-600 px-6 py-3 font-medium text-white disabled:opacity-60">
          {state === "sending" ? "Sending…" : "Send question"}
        </button>
        <span className="text-xs text-slate-500">By sending your details you agree Boreal Risk Management may contact you about Personal Guarantee Insurance.</span>
      </div>
    </form>
  );
}

export default function Questions() {
  const [answers, setAnswers] = useState<Answer[] | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    apiRequest<{ answers: Answer[] }>("/api/v1/bi/public/kb").then((r) => setAnswers(r.answers ?? [])).catch(() => setAnswers([]));
  }, []);
  useEffect(() => {
    // Open the answer a link points to (boreal.insure/questions#q-...).
    if (!answers?.length || !window.location.hash) return;
    document.getElementById(window.location.hash.slice(1))?.setAttribute("open", "");
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: "start" });
  }, [answers]);
  const shown = useMemo(() => {
    const list = answers ?? [];
    const t = q.trim().toLowerCase();
    return t ? list.filter((a) => `${a.question} ${a.answer}`.toLowerCase().includes(t)) : list;
  }, [answers, q]);
  const groups = ORDER.map((c) => [c, shown.filter((a) => (ORDER.includes(a.category) ? a.category : "other") === c)] as const).filter(([, l]) => l.length);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="m-0 text-sm font-semibold uppercase tracking-wide text-blue-700">United States</p>
      <h1 className="mb-3 mt-1 text-3xl font-bold text-[#0B1F3A] sm:text-4xl">Personal Guarantee Insurance: your questions answered</h1>
      <p className="mt-0 text-lg text-slate-700">
        Questions from US banks, lenders and brokers, answered by PGicover (PGI America Ltd.). Don't see yours? Ask it below.
      </p>

      <label className="mt-6 block">
        <span className="sr-only">Search the answers</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the answers, for example: claims, SBA, cost"
          className="w-full rounded-full border border-slate-300 px-5 py-3 text-base" />
      </label>

      {answers === null ? (
        <p className="mt-8 text-slate-500">Loading answers…</p>
      ) : groups.length === 0 ? (
        <p className="mt-8 text-slate-600">{q ? "No answer matches that yet. Ask it below." : "No answers yet. Ask the first question below."}</p>
      ) : (
        groups.map(([cat, list]) => (
          <section key={cat} className="mt-8">
            <h2 className="mb-3 text-xl font-semibold text-[#0B1F3A]">{CATEGORY_LABEL[cat]}</h2>
            <div className="grid gap-2">
              {list.map((a) => (
                <details key={a.id} id={`q-${a.id}`} className="group rounded-xl border border-slate-200 bg-white p-4">
                  <summary className="cursor-pointer list-none font-medium text-[#0B1F3A]">{a.question}</summary>
                  <p className="mb-1 mt-3 whitespace-pre-line text-slate-700">{a.answer}</p>
                  {a.answered_on && <p className="m-0 text-xs text-slate-500">Answer from PGicover, {day(a.answered_on)}</p>}
                </details>
              ))}
            </div>
          </section>
        ))
      )}

      <section className="mt-12" id="ask">
        <h2 className="mb-3 text-xl font-semibold text-[#0B1F3A]">Ask a question</h2>
        <AskForm answers={answers ?? []} />
      </section>

      <p className="mt-10 text-sm text-slate-600">
        Ready to talk? <Link to="/partner-intake" className="text-blue-700">Become a partner</Link> or <Link to="/contact" className="text-blue-700">contact us</Link>.
        In Canada, visit <a href={CANADA_SITE_URL} className="text-blue-700">pgicover.com</a>.
      </p>
      <p className="mt-6 text-xs text-slate-500">{PGI_DISCLAIMER} {VOID_LINE}</p>
    </main>
  );
}
