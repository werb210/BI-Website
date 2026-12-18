// BI_WEBSITE_PGI_KB_v1 (Todd 2026-12-17) - boreal.insure/questions: the US Personal Guarantee Insurance knowledge base.
// Every answer is written by PGI America Ltd. and approved by Boreal staff before it appears (agreement section 3.3).
// Visitors can search the answers and ask a new question; who they are is required, contact details are optional and
// never shown. As they type a question, matching answers appear so the same question is not asked twice.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { track } from "../lib/analytics";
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
export const OCC_LETTER_URL = "https://www.occ.gov/topics/charters-and-licensing/interpretations-and-decisions/2026/int1194.pdf";
/** Web addresses in an answer become links. */
export function linkify(text: string): React.ReactNode[] {
  return text.split(/(https?:\/\/[^\s)]+)/g).map((part, i) =>
    /^https?:\/\//.test(part)
      ? <a key={i} href={part.replace(/[.,]$/, "")} target="_blank" rel="noopener noreferrer" className="break-all text-blue-700">{part}</a>
      : part);
}
const day = (v: string | null) => (v ? new Date(v).toLocaleDateString("en-US", { year: "numeric", month: "long" }) : "");

// BI_WEBSITE_PGI_KB_ASK_POPUP_v1 (Todd 2026-12-17) - a button "Do you have questions that are not answered above?"
// opens a pop-up. Step 1: type the question, Submit. Step 2: name and email (and who they are, which routes business
// owners to PGicover), then Send. The email is used to tell them when it is answered.
const field = "w-full rounded-lg border border-slate-300 bg-white p-3 text-base font-normal text-slate-900 placeholder:text-slate-400";

function AskPopup({ answers, onClose }: { answers: Answer[]; onClose: () => void }) {
  const [f, setF] = useState({ question: "", role: "", name: "", email: "", website: "" });
  const [step, setStep] = useState<1 | 2>(1);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "owner">("idle");
  const [problems, setProblems] = useState<string[]>([]);
  const similar = useMemo(() => matching(answers, f.question), [answers, f.question]);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((x) => ({ ...x, [k]: e.target.value }));
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  function next(e: React.FormEvent) {
    e.preventDefault();
    if (f.question.trim().length < 10) { setProblems(["Please write your question in a full sentence."]); return; }
    setProblems([]);
    setStep(2);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (state !== "idle") return;
    const p: string[] = [];
    if (!f.name.trim()) p.push("Please add your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) p.push("Please add a valid email address.");
    if (!f.role) p.push("Please choose who you are.");
    setProblems(p);
    if (p.length) return;
    setState("sending");
    try {
      const r = await apiRequest<{ ok: boolean; owner?: boolean }>("/api/v1/bi/public/kb/questions", { method: "POST", body: JSON.stringify({ ...f, notify: true }) });
      setState(r.owner ? "owner" : "sent");
    } catch (err: any) {
      const detail = err?.detail as { problems?: string[] } | undefined;
      setProblems(detail?.problems?.length ? detail.problems : ["Your question could not be sent. Please try again in a minute."]);
      setState("idle");
    }
  }

  const done = state === "sent" || state === "owner";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Ask a question" className="w-full max-w-lg rounded-2xl bg-white p-6 text-slate-900 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="m-0 text-xl font-semibold text-[#0B1F3A]">{done ? "Thank you" : step === 1 ? "Ask your question" : "Where should we send the answer?"}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="text-2xl leading-none text-slate-500">×</button>
        </div>
        {state === "sent" ? (
          <p role="status" className="m-0">Your question has been sent to PGicover. We will email you when it is answered, and approved answers are added to this page.</p>
        ) : state === "owner" ? (
          <p role="status" className="m-0">Your question has been passed to PGicover. As a business owner you can also apply directly at{" "}
            <a href={PGICOVER_APPLY_URL} className="text-blue-700">pgicover.com</a>.</p>
        ) : step === 1 ? (
          <form onSubmit={next} className="grid gap-4" noValidate>
            <p className="m-0 text-sm text-slate-600">Please ask one question at a time.</p>
            <label className="grid gap-1 text-sm font-medium">Your question
              <textarea autoFocus value={f.question} onChange={set("question")} rows={5} maxLength={1500} className={field}
                placeholder="For example: does the policy work with SBA 504 loans?" />
            </label>
            {similar.length > 0 && (
              <div data-testid="kb-similar" className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                <p className="m-0 font-medium">These may already answer it:</p>
                <ul className="mb-0 mt-1 pl-5">{similar.map((a) => <li key={a.id}><a href={`#q-${a.id}`} onClick={onClose} className="text-blue-700">{a.question}</a></li>)}</ul>
              </div>
            )}
            {problems.length > 0 && <ul role="alert" className="m-0 pl-5 text-sm text-red-700">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
            <button type="submit" className="justify-self-start rounded-full bg-action-600 px-6 py-3 font-medium text-white">Submit</button>
          </form>
        ) : (
          <form onSubmit={send} className="grid gap-4" noValidate>
            <input aria-label="Your name" placeholder="Your name" autoFocus value={f.name} onChange={set("name")} className={field} />
            <input aria-label="Email" type="email" placeholder="Email" value={f.email} onChange={set("email")} className={field} />
            <select aria-label="I am" value={f.role} onChange={set("role")} className={field}>
              <option value="">I am…</option>
              {ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            {/* People never see this field; bots fill it in. */}
            <input type="text" name="website" value={f.website} onChange={set("website")} tabIndex={-1} autoComplete="off" aria-hidden="true"
              style={{ position: "absolute", left: "-10000px", width: 1, height: 1, opacity: 0 }} />
            {problems.length > 0 && <ul role="alert" className="m-0 pl-5 text-sm text-red-700">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => { setProblems([]); setStep(1); }} className="rounded-full border border-slate-300 px-5 py-3 text-slate-700">Back</button>
              <button type="submit" disabled={state === "sending"} className="rounded-full bg-action-600 px-6 py-3 font-medium text-white disabled:opacity-60">
                {state === "sending" ? "Sending…" : "Send"}
              </button>
            </div>
            <p className="m-0 text-xs text-slate-500">Your name and email are never shown on this page. By sending them you agree Boreal Risk Management may contact you about Personal Guarantee Insurance.</p>
          </form>
        )}
      </div>
    </div>
  );
}

function AskButton({ answers }: { answers: Answer[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="rounded-full bg-action-600 px-6 py-3 text-lg font-medium text-white">
        Do you have questions that are not answered above?
      </button>
      {open && <AskPopup answers={answers} onClose={() => setOpen(false)} />}
    </>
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
      <p className="m-0 text-sm font-semibold uppercase tracking-wide text-blue-300">United States</p>
      <h1 className="mb-3 mt-1 text-3xl font-bold text-white sm:text-4xl">Personal Guarantee Insurance: your questions answered</h1>
      <p className="mt-0 text-lg text-slate-200">
        Questions from US banks, lenders and brokers, answered by PGicover (PGI America Ltd.). Don't see yours? Ask it at the bottom of the page.
      </p>

      <a href={OCC_LETTER_URL} onClick={() => track("pgi_occ_letter")} target="_blank" rel="noopener noreferrer" data-testid="occ-letter"
        className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-blue-300/40 bg-action-950/40 p-4 text-white no-underline hover:border-blue-300">
        <span>
          <span className="block font-semibold">Can I read the Office of the Comptroller of the Currency letter?</span>
          <span className="block text-sm text-slate-300">Yes. OCC Interpretive Letter 1194 (September 3, 2026) on Personal Guarantee Insurance as credit-related insurance.</span>
        </span>
        <span className="shrink-0 rounded-full bg-action-600 px-4 py-2 text-sm font-medium">Read the letter (PDF)</span>
      </a>
      <label className="mt-6 block">
        <span className="sr-only">Search the answers</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the answers, for example: claims, SBA, cost"
          className="w-full rounded-full border border-slate-300 px-5 py-3 text-base" />
      </label>

      {answers === null ? (
        <p className="mt-8 text-slate-300">Loading answers…</p>
      ) : groups.length === 0 ? (
        <p className="mt-8 text-slate-200">{q ? "No answer matches that yet. Ask it at the bottom of the page." : "No answers yet. Ask the first question at the bottom of the page."}</p>
      ) : (
        groups.map(([cat, list]) => (
          <section key={cat} className="mt-8">
            <h2 className="mb-3 text-xl font-semibold text-white">{CATEGORY_LABEL[cat]}</h2>
            <div className="grid gap-2">
              {list.map((a) => (
                <details onToggle={e => { if (e.currentTarget.open) track("pgi_answer_open"); }} key={a.id} id={`q-${a.id}`} className="group rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-300">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-[#0B1F3A] [&::-webkit-details-marker]:hidden">
                    <span>{a.question}</span>
                    <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-action-50 text-lg text-blue-700 transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mb-1 mt-3 whitespace-pre-line text-slate-700">{linkify(a.answer)}</p>
                  {a.answered_on && <p className="m-0 text-xs text-slate-500">Answer from PGicover, {day(a.answered_on)}</p>}
                </details>
              ))}
            </div>
          </section>
        ))
      )}

      <section className="mt-12" id="ask">
        <AskButton answers={answers ?? []} />
      </section>

      <p className="mt-10 text-sm text-slate-300">
        Ready to talk? <Link reloadDocument to="/partner-intake" className="text-blue-300">Become a partner</Link> or <Link to="/contact" className="text-blue-300">contact us</Link>.
        In Canada, visit <a href={CANADA_SITE_URL} className="text-blue-300">pgicover.com</a>.
      </p>
      <p className="mt-6 text-xs text-slate-400">{PGI_DISCLAIMER} {VOID_LINE}</p>
    </main>
  );
}
