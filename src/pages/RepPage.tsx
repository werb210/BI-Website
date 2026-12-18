// BI_WEBSITE_FIELD_REPS_v1 - the page an outside rep keeps open at an event: a QR code to show people, a way to add
// the people they meet (photo of a business card, or typed), a button to book a call, and the list of who they have
// added and what has happened since. Signed in with the rep's PIN.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api/request";
import { OPERATOR_PHONE_DISPLAY } from "../lib/operator";
import { REP_TOKEN_KEY, bookUrlFor, qrPath, repCode, repQrUrl, shrinkPhoto, shownPhone, typedEmail, typedEmailOrPhone, typedPhone } from "../lib/fieldRep";
import { quickContact } from "./USLenders";

// BI_WEBSITE_REP_STAGES_v1 (Todd 2026-12-13) - the rep does the outreach and records the stage of each contact.
type Reply = { id: string; field_contact_id: string; updated_at: string };
const modes = { rep: "I’ll handle outreach", enroll: "Enroll this contact only", handoff: "Hand firm outreach to staff" };
type Mode = keyof typeof modes;
type Contact = { id: string; pgi_control?: Mode; on_register?: boolean; stage?: string | null; full_name: string | null; company_name: string | null; email: string | null; phone_e164: string | null; status: string; created_at: string; rep_stage?: string | null; rep_stage_label?: string | null; email_sent_at?: string | null; audience?: string | null };
type Stage = { key: string; label: string };
type Me = { rep: { code: string; full_name: string; company_name: string | null }; links: { share: string; share_lender?: string; share_broker?: string; book: string }; counts: { total: number; opened: number }; contacts: Contact[]; stages?: Stage[] };
type Form = { full_name: string; company_name: string; title: string; email: string; phone: string; notes: string; audience: string; stage: string; send_info: boolean };
const EMPTY: Form = { full_name: "", company_name: "", title: "", email: "", phone: "", notes: "", audience: "lender", stage: "contacted", send_info: false };
export const REP_STAGES: Stage[] = [
  { key: "contacted", label: "Contacted" }, { key: "following_up", label: "Following up" }, { key: "meeting_booked", label: "Meeting booked" },
  { key: "meeting_held", label: "Meeting held" }, { key: "intake_sent", label: "Partner intake sent" }, { key: "signed_up", label: "Partner signed up" },
  { key: "not_interested", label: "Not interested" },
];
const INPUT = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-base text-[#0B1F3A]";
const LABEL = "block text-sm font-semibold text-[#0B1F3A]";
export const REP_CONSENT_NOTE = "Boreal sends nothing to the people you add unless you tick \"Email them the PGI information\". Only tick it for people who are happy to hear from us.";

const readToken = (code: string) => { try { return localStorage.getItem(REP_TOKEN_KEY(code)) || ""; } catch { return ""; } };
const saveToken = (code: string, t: string) => { try { if (t) { localStorage.setItem(REP_TOKEN_KEY(code), t); localStorage.setItem(LAST_REP_KEY, code); } else localStorage.removeItem(REP_TOKEN_KEY(code)); } catch { /* private window */ } };
// BI_WEBSITE_REP_CODE_LOGIN_v1 (Todd 2026-12-13) - one easy address, www.boreal.insure/rep: mobile number or email, then a
// 6-digit code by text and email. No PIN.
const LAST_REP_KEY = "bi.rep.last";
const lastRep = () => { try { return localStorage.getItem(LAST_REP_KEY) || ""; } catch { return ""; } };

export function RepCodeSignIn({ onSignedIn }: { onSignedIn: (code: string, token: string) => void }) {
  const [who, setWho] = useState("");
  const [step, setStep] = useState<"who" | "code">("who");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");
  async function ask(ev?: React.FormEvent) {
    ev?.preventDefault();
    if (!who.trim()) { setErr("Enter your mobile number or email."); return; }
    setBusy(true); setErr(""); setInfo("");
    try {
      const r = await apiRequest<{ message?: string }>("/api/v1/field/code", { method: "POST", headers: { Authorization: "" }, body: JSON.stringify({ who: who.trim() }) });
      setInfo(r?.message || "A 6-digit code is on its way by text and email."); setStep("code");
    } catch { setErr(`We could not send a code just now. Try again, or call us at ${OPERATOR_PHONE_DISPLAY}.`); }
    finally { setBusy(false); }
  }
  async function verify(ev: React.FormEvent) {
    ev.preventDefault();
    setBusy(true); setErr("");
    try {
      const r = await apiRequest<{ token: string; rep: { code: string } }>("/api/v1/field/code/verify", { method: "POST", headers: { Authorization: "" }, body: JSON.stringify({ who: who.trim(), code }) });
      saveToken(r.rep.code, r.token);
      onSignedIn(r.rep.code, r.token);
    } catch (e) { setErr(message(e, "That code is not right.")); }
    finally { setBusy(false); }
  }
  return (
    <main className="min-h-screen bg-bf-bg px-5 py-12 text-white" data-testid="rep-page">
      {step === "who" ? (
        <form onSubmit={ask} className="mx-auto max-w-sm rounded-2xl bg-white p-6 text-[#0B1F3A]" aria-label="Sign in">
          <h1 className="text-2xl font-bold">Your Boreal contact page</h1>
          <p className="mt-2 text-sm text-slate-700">Enter your mobile number or email. We will text and email you a 6-digit code.</p>
          <label className={`${LABEL} mt-4`} htmlFor="rep-who">Mobile number or email</label>
          <input id="rep-who" className={INPUT} autoComplete="username" autoCapitalize="none" inputMode="email" placeholder="(512) 555-0142 or you@firm.com" value={who} onChange={(e) => setWho(e.target.value)} />
          {err ? <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{err}</p> : null}
          <button type="submit" disabled={busy} className="bf-btn bf-btn--primary mt-4 w-full">{busy ? "Sending..." : "Send me a code"}</button>
        </form>
      ) : (
        <form onSubmit={verify} className="mx-auto max-w-sm rounded-2xl bg-white p-6 text-[#0B1F3A]" aria-label="Enter your code">
          <h1 className="text-2xl font-bold">Enter your code</h1>
          {info ? <p role="status" className="mt-2 text-sm text-slate-700">{info}</p> : null}
          <label className={`${LABEL} mt-4`} htmlFor="rep-code">6-digit code</label>
          <input id="rep-code" className={`${INPUT} text-center text-2xl tracking-[0.4em]`} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
          {err ? <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{err}</p> : null}
          <button type="submit" disabled={busy || code.length !== 6} className="bf-btn bf-btn--primary mt-4 w-full">{busy ? "Checking..." : "Open my page"}</button>
          <button type="button" onClick={() => void ask()} disabled={busy} className="mt-4 block w-full text-center text-sm font-semibold text-[#1e3a8a] underline">Send a new code</button>
          <button type="button" onClick={() => { setStep("who"); setCode(""); setErr(""); }} className="mt-2 block w-full text-center text-xs text-slate-600 underline">Use a different number or email</button>
        </form>
      )}
    </main>
  );
}

/** www.boreal.insure/rep - straight to the rep's page if this phone is already signed in, otherwise the sign-in. */
export function RepStart() {
  const navigate = useNavigate();
  const last = lastRep();
  useEffect(() => { if (last && readToken(last)) navigate(`/rep/${last}`, { replace: true }); }, [last, navigate]);
  return <RepCodeSignIn onSignedIn={(c) => navigate(`/rep/${c}`, { replace: true })} />;
}
const message = (err: unknown, fallback: string) => { const d = (err as { detail?: { message?: string } })?.detail; return d?.message || fallback; };

// BI_WEBSITE_REP_AGREEMENT_v2 - the link in the agreement email (/rep/<code>?sign=<token>). A new rep signs the
// Introducer Agreement here before they have a page or a PIN; both are emailed to them once it is signed.
export function RepSign({ code, token }: { code: string; token: string }) {
  const [state, setState] = useState<"checking" | "ready" | "signed" | "expired">("checking");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);
  const ask = useCallback(() => apiRequest<{ signed: boolean; url: string | null }>("/api/v1/field/agreement-link", { headers }), [headers]);
  useEffect(() => {
    let live = true;
    ask().then((r) => { if (live) setState(r.signed ? "signed" : "ready"); })
      .catch((err) => { if (live) setState((err as { status?: number })?.status === 401 ? "expired" : "ready"); });
    return () => { live = false; };
  }, [ask]);
  async function open() {
    setBusy(true); setNote("");
    try {
      const r = await ask();
      if (r.signed) { setState("signed"); return; }
      if (r.url) { window.location.assign(r.url); return; }
      setNote(`The agreement could not be opened. Call us at ${OPERATOR_PHONE_DISPLAY}.`);
    } catch (err) {
      if ((err as { status?: number })?.status === 401) { setState("expired"); return; }
      setNote(message(err, `The agreement could not be opened just now. Try again, or call us at ${OPERATOR_PHONE_DISPLAY}.`));
    } finally { setBusy(false); }
  }
  async function check() {
    setBusy(true); setNote("");
    try { const r = await ask(); if (r.signed) setState("signed"); else setNote("We do not have your signature yet. If you just signed, give it a minute and try again."); }
    catch { setNote("We could not check just now. Try again in a minute."); }
    finally { setBusy(false); }
  }
  return (
    <main className="min-h-screen bg-bf-bg px-4 py-10 text-white" data-testid="rep-sign">
      <div className="mx-auto max-w-sm rounded-2xl bg-white p-6 text-[#0B1F3A]">
        {state === "signed" ? (
          <>
            <h1 className="text-2xl font-bold">Thank you. It is signed.</h1>
            <p className="mt-2 text-sm text-slate-700">We have emailed you your personal page and your PIN. It can take a couple of minutes to arrive.</p>
            <a href={`/rep/${code}`} className="bf-btn bf-btn--primary mt-4 block w-full text-center">Open my page</a>
          </>
        ) : state === "expired" ? (
          <>
            <h1 className="text-2xl font-bold">This link no longer works</h1>
            <p className="mt-2 text-sm text-slate-700">Ask us to send your agreement again, or call {OPERATOR_PHONE_DISPLAY}.</p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold">Your Introducer Agreement</h1>
            <p className="mt-2 text-sm text-slate-700">Please read and sign our Introducer Agreement. It sets out how the banks, lenders and brokers you introduce are credited to you.</p>
            <p className="mt-2 text-sm text-slate-700">It takes about two minutes. You make introductions only; you never sell or quote insurance. As soon as it is signed we email your personal page and your PIN.</p>
            <button type="button" onClick={open} disabled={busy || state === "checking"} className="bf-btn bf-btn--primary mt-4 w-full">{busy ? "Opening..." : "Read and sign the agreement"}</button>
            <button type="button" onClick={check} disabled={busy} className="mt-4 block w-full text-center text-sm font-semibold text-[#1e3a8a] underline">I have signed</button>
            {note ? <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{note}</p> : null}
          </>
        )}
      </div>
    </main>
  );
}

export default function RepPage() {
  const code = repCode(useParams().code);
  const sign = new URLSearchParams(useLocation().search).get("sign");
  return code && sign ? <RepSign code={code} token={sign} /> : <RepPageBody key={code} />;
}

function RepPageBody() {
  const code = repCode(useParams().code);
  // BI_WEBSITE_REP_VIEW_AS_v1 - staff open a rep's page from the portal with a two-hour link (#t=<token>). The token is
  // used for this tab only (not kept on the device) and taken out of the address bar.
  const [token, setToken] = useState(() => {
    if (typeof window !== "undefined") {
      const m = /[#&]t=([^&]+)/.exec(window.location.hash || "");
      if (m) { try { window.history.replaceState(null, "", window.location.pathname); } catch { /* ignore */ } return decodeURIComponent(m[1]!); }
    }
    return code ? readToken(code) : "";
  });
  const navigate = useNavigate();
  const [me, setMe] = useState<Me | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [fromCard, setFromCard] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState<"" | "scan" | "save">("");
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  // BI_WEBSITE_US_AUDIENCE_v2 - who the rep is talking to. It picks the page the QR code opens and the page the
  // information email links to.
  const [showQr, setShowQr] = useState(false);
  const [quick, setQuick] = useState("");
  const [quickSend, setQuickSend] = useState(false);
  const [firm, setFirm] = useState("");
  const [firmKind, setFirmKind] = useState("lender");
  const [replies, setReplies] = useState<Reply[]>([]);
  const [replyError, setReplyError] = useState(false);
  const [rowBusy, setRowBusy] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const auth = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);

  // BI_WEBSITE_REP_AGREEMENT_v1 - a new rep signs the Introducer Agreement before the page opens.
  const [locked, setLocked] = useState(false);
  const [agreeBusy, setAgreeBusy] = useState(false);
  const [agreeNote, setAgreeNote] = useState("");
  const signOut = useCallback(() => { saveToken(code, ""); setToken(""); setMe(null); setReplies([]); }, [code]);
  const load = useCallback(async () => {
    if (!token) return;
    try { setMe(await apiRequest<Me & { ok: boolean }>("/api/v1/field/me", { headers: auth, cache: "no-store" })); setLocked(false); }
    catch (err) {
      const e = err as { status?: number; message?: string };
      if (e?.status === 401) signOut();
      else if (e?.status === 403 && e?.message === "agreement_required") setLocked(true); // BI_WEBSITE_REP_AGREEMENT_v1
    }
  }, [token, auth, signOut]);
  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!me || locked || !token) return;
    const controller = new AbortController();
    apiRequest<{ rows: Reply[] }>("/api/v1/field/replies", { headers: auth, cache: "no-store", signal: controller.signal })
      .then(result => {
        if (controller.signal.aborted) return;
        setReplies(result.rows ?? []);
        setReplyError(false);
      }).catch(() => { if (!controller.signal.aborted) setReplyError(true); });
    return () => controller.abort();
  }, [auth, me, locked, token]);

  async function outreach(c: Contact, mode: Mode) {
    if (rowBusy || !Object.keys(modes).includes(mode)) return;
    if (mode === "handoff" && !window.confirm("Release outreach for this entire firm to Boreal staff?")) return;
    setRowBusy(c.id);
    try {
      await apiRequest("/api/v1/field/contacts/" + encodeURIComponent(c.id) + "/outreach", {
        method: "POST", headers: auth, body: JSON.stringify({ mode }),
      });
      setMe(current => current && ({ ...current, contacts: current.contacts.map(row => row.id === c.id ? { ...row, pgi_control: mode } : row) }));
      setNote({ ok: true, text: "Outreach preference saved. Boreal checks ownership and consent before sending." });
    } catch {
      setNote({ ok: false, text: "Outreach unchanged. Check firm ownership with Boreal." });
    } finally { setRowBusy(""); }
  }

  async function onPhoto(ev: React.ChangeEvent<HTMLInputElement>) {
    const file = ev.target.files?.[0];
    ev.target.value = "";
    if (!file) return;
    setBusy("scan"); setNote(null);
    try {
      const image = await shrinkPhoto(file);
      const r = await apiRequest<{ fields: Partial<Form>; found: boolean }>("/api/v1/field/scan", { method: "POST", headers: auth, body: JSON.stringify({ image }) });
      { const f = { ...EMPTY, ...r.fields }; const tidy = typedPhone(f.phone); setForm({ ...f, email: typedEmail(f.email), phone: tidy.length === 14 ? tidy : f.phone }); } setFromCard(true); setShowForm(true);
      setNote(r.found ? { ok: true, text: "Check the details, fix anything that is wrong, then save." } : { ok: false, text: "We could not read that card. Type the details in, or try the photo again." });
    } catch (err) {
      setForm(EMPTY); setFromCard(false); setShowForm(true);
      setNote({ ok: false, text: message(err, "We could not read that card. Type the details in instead.") });
    } finally { setBusy(""); }
  }

  async function save(ev: React.FormEvent) {
    ev.preventDefault();
    if (!form.email.trim() && !form.phone.trim() && !form.company_name.trim()) { setNote({ ok: false, text: "Enter an email address, a mobile number or the firm's name." }); return; }
    setBusy("save"); setNote(null);
    try {
      const r = await apiRequest<{ created: boolean; emailed: boolean }>("/api/v1/field/contacts", { method: "POST", headers: auth, body: JSON.stringify({ ...form, source: fromCard ? "card" : "manual" }) });
      const who = form.full_name.trim() || form.email.trim() || form.phone.trim();
      setNote({ ok: true, text: r.emailed ? `Saved. We emailed ${who} the information.` : r.created ? `Saved ${who}.` : `${who} was already on your list. Details updated.` });
      setForm(EMPTY); setFromCard(false); setShowForm(false);
      void load();
    } catch (err) { setNote({ ok: false, text: message(err, `We could not save that. Try again, or call us at ${OPERATOR_PHONE_DISPLAY}.`) }); }
    finally { setBusy(""); }
  }

  // BI_WEBSITE_REP_ADD_FIRM_v1 (Todd 2026-12-13) - Tony lists firms before he has a person: a firm on its own.
  async function saveFirm(ev: React.FormEvent) {
    ev.preventDefault();
    const name = firm.replace(/\s+/g, " ").trim();
    if (!name) { setNote({ ok: false, text: "Enter the firm's name." }); return; }
    setBusy("save"); setNote(null);
    try {
      const r = await apiRequest<{ created: boolean }>("/api/v1/field/contacts", { method: "POST", headers: auth, body: JSON.stringify({ company_name: name, audience: firmKind, stage: "contacted", source: "manual" }) });
      setNote({ ok: true, text: r.created ? `Saved ${name}.` : `${name} was already on your list.` });
      setFirm("");
      void load();
    } catch (err) { setNote({ ok: false, text: message(err, `We could not save that. Try again, or call us at ${OPERATOR_PHONE_DISPLAY}.`) }); }
    finally { setBusy(""); }
  }

  async function saveQuick(ev: React.FormEvent) {
    ev.preventDefault();
    const c = quickContact(quick);
    if (!c) { setNote({ ok: false, text: "Enter an email address or a mobile number." }); return; }
    setBusy("save"); setNote(null);
    try {
      const r = await apiRequest<{ created: boolean; emailed: boolean }>("/api/v1/field/contacts", { method: "POST", headers: auth, body: JSON.stringify({ ...c, source: "manual", send_info: quickSend }) });
      setNote({ ok: true, text: r.emailed ? `Saved. We emailed ${quick.trim()} the information.` : r.created ? `Saved ${quick.trim()}.` : `${quick.trim()} was already on your list.` });
      setQuick(""); setQuickSend(false);
      void load();
    } catch (err) { setNote({ ok: false, text: message(err, `We could not save that. Try again, or call us at ${OPERATOR_PHONE_DISPLAY}.`) }); }
    finally { setBusy(""); }
  }

  async function moveStage(c: Contact, stage: string) {
    setRowBusy(c.id); setNote(null);
    try {
      await apiRequest("/api/v1/field/contacts/" + c.id, { method: "PATCH", headers: auth, body: JSON.stringify({ stage }) });
      setMe((m) => (m ? { ...m, contacts: m.contacts.map((x) => (x.id === c.id ? { ...x, rep_stage: stage, rep_stage_label: (me?.stages ?? REP_STAGES).find((s) => s.key === stage)?.label ?? stage } : x)) } : m));
    } catch (err) { setNote({ ok: false, text: message(err, "That stage could not be saved. Try again.") }); }
    finally { setRowBusy(""); }
  }
  async function sendInfo(c: Contact) {
    setRowBusy(c.id); setNote(null);
    try {
      const r = await apiRequest<{ message?: string }>("/api/v1/field/contacts/" + c.id + "/send-info", { method: "POST", headers: auth, body: "{}" });
      setNote({ ok: true, text: `${c.full_name || c.email}: ${r?.message || "Sent."}` });
      void load();
    } catch (err) { setNote({ ok: false, text: message(err, "It could not be sent. Try again later.") }); }
    finally { setRowBusy(""); }
  }

  const shareUrl = code ? repQrUrl(typeof window === "undefined" ? "" : window.location.origin.replace("//boreal.insure", "//www.boreal.insure"), code) : "";
  const qr = useMemo(() => (shareUrl ? qrPath(shareUrl) : null), [shareUrl]);
  async function share() {
    const data = { title: "Personal Guarantee Insurance for lenders and brokers", url: shareUrl };
    try { if (navigator.share) { await navigator.share(data); return; } } catch { return; }
    try { await navigator.clipboard.writeText(shareUrl); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* nothing to do */ }
  }

  if (!code) return <main className="min-h-screen bg-bf-bg px-5 py-16 text-center text-white" data-testid="rep-page"><h1 className="text-2xl font-bold">This link is not right.</h1><p className="mt-3 text-bf-textMuted">Ask us for your link again, or call {OPERATOR_PHONE_DISPLAY}.</p></main>;

  if (!token) return <RepCodeSignIn onSignedIn={(c, t) => { if (c === code) setToken(t); else navigate(`/rep/${c}`, { replace: true }); }} />;

  async function openAgreement() {
    setAgreeBusy(true); setAgreeNote("");
    try {
      const r = await apiRequest<{ signed: boolean; url: string | null }>("/api/v1/field/agreement", { headers: auth });
      if (r.signed) { await load(); return; }
      if (r.url) { window.location.assign(r.url); return; }
      setAgreeNote(`The agreement could not be opened. Call us at ${OPERATOR_PHONE_DISPLAY}.`);
    } catch (err) {
      const d = (err as { detail?: { message?: string } })?.detail;
      setAgreeNote(d?.message || `The agreement could not be opened just now. Try again, or call us at ${OPERATOR_PHONE_DISPLAY}.`);
    } finally { setAgreeBusy(false); }
  }
  async function checkSigned() {
    setAgreeBusy(true); setAgreeNote("");
    try {
      const r = await apiRequest<{ signed: boolean }>("/api/v1/field/agreement", { headers: auth });
      if (r.signed) await load(); else setAgreeNote("We do not have your signature yet. If you just signed, give it a minute and try again.");
    } catch { setAgreeNote("We could not check just now. Try again in a minute."); }
    finally { setAgreeBusy(false); }
  }

  if (locked) return (
    <main className="min-h-screen bg-bf-bg px-4 py-10 text-white" data-testid="rep-agreement">
      <div className="mx-auto max-w-sm rounded-2xl bg-white p-6 text-[#0B1F3A]">
        <h1 className="text-2xl font-bold">One thing first</h1>
        <p className="mt-2 text-sm text-slate-700">Before your page opens, please sign our Introducer Agreement. It sets out how the banks, lenders and brokers you introduce are credited to you.</p>
        <p className="mt-2 text-sm text-slate-700">It takes about two minutes. You make introductions only; you never sell or quote insurance.</p>
        <button type="button" onClick={openAgreement} disabled={agreeBusy} className="bf-btn bf-btn--primary mt-4 w-full">{agreeBusy ? "Opening..." : "Read and sign the agreement"}</button>
        <button type="button" onClick={checkSigned} disabled={agreeBusy} className="mt-4 block w-full text-center text-sm font-semibold text-[#1e3a8a] underline">I have signed. Open my page</button>
        {agreeNote ? <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{agreeNote}</p> : null}
        <button type="button" onClick={signOut} className="mt-4 block w-full text-center text-xs text-slate-600 underline">Lock this page</button>
      </div>
    </main>
  );

  const set = <K extends Exclude<keyof Form, "send_info">>(k: K, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const stages = me?.stages ?? REP_STAGES;
  return (
    <main className="min-h-screen bg-bf-bg px-4 pb-16 pt-6 text-white" data-testid="rep-page">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="text-2xl font-bold">{me ? `Hi ${me.rep.full_name.split(" ")[0]}` : "Your contact page"}</h1>
          <button type="button" onClick={signOut} className="text-sm text-bf-textMuted underline">Lock</button>
        </div>
        <h2 className="mt-5 text-lg font-bold">Add a contact</h2>

        <form onSubmit={saveFirm} noValidate className="mt-2 rounded-2xl bg-white p-4 text-[#0B1F3A]" aria-label="Add a firm">
          <label className={LABEL} htmlFor="rep-firm">Add a firm (no person yet)</label>
          <div className="mt-1 grid gap-2 sm:grid-cols-[1fr_12rem_auto]">
            <input id="rep-firm" className={INPUT} autoComplete="off" placeholder="e.g. Celtic Bank" value={firm} onChange={(e) => setFirm(e.target.value)} />
            <select aria-label="Kind of firm" className={INPUT} value={firmKind} onChange={(e) => setFirmKind(e.target.value)}>
              <option value="lender">Bank or lender</option><option value="broker">Broker</option><option value="other">Other (law firm, adviser)</option>
            </select>
            <button type="submit" disabled={busy === "save"} className="bf-btn bf-btn--primary">Save firm</button>
          </div>
        </form>

        <form onSubmit={saveQuick} noValidate className="mt-2 rounded-2xl bg-white p-4 text-[#0B1F3A]" aria-label="Quick add">
          <label className={LABEL} htmlFor="rep-quick">Their email or mobile</label>
          <input id="rep-quick" className={INPUT} inputMode="email" autoComplete="off" autoCapitalize="none" placeholder="name@bank.com or (512) 555-0142" value={quick} onChange={(e) => setQuick(typedEmailOrPhone(e.target.value))} />
          <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={quickSend} onChange={(e) => setQuickSend(e.target.checked)} /> Email them the PGI information</label>
          <button type="submit" disabled={busy === "save"} className="bf-btn bf-btn--primary mt-3 w-full">Save</button>
          <p className="mt-2 text-xs text-slate-600">{REP_CONSENT_NOTE}</p>
        </form>

        <section className="mt-3 grid gap-3" aria-label="Add a contact">
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onPhoto} data-testid="rep-card-photo" />
          <button type="button" disabled={busy === "scan"} onClick={() => fileRef.current?.click()} className="bf-btn bf-btn--primary w-full">{busy === "scan" ? "Reading the card..." : "Scan a business card"}</button>
          <button type="button" onClick={() => { setForm(EMPTY); setFromCard(false); setShowForm(true); setNote(null); }} className="bf-btn bf-btn--secondary w-full">Add full details by hand</button>
        </section>

        {note ? <p role={note.ok ? "status" : "alert"} className={`mt-4 rounded-lg px-3 py-2 text-sm font-semibold ${note.ok ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>{note.text}</p> : null}

        {showForm ? (
          <form onSubmit={save} noValidate className="mt-4 rounded-2xl bg-white p-5 text-[#0B1F3A]" aria-label="Contact details">
            <h2 className="text-lg font-bold">{fromCard ? "From the card" : "New contact"}</h2>
            <label className={`${LABEL} mt-3`} htmlFor="rc-name">Name</label>
            <input id="rc-name" className={INPUT} autoComplete="off" value={form.full_name} onChange={(e) => set("full_name", e.target.value)} />
            <label className={`${LABEL} mt-3`} htmlFor="rc-audience">They are</label>
            <select id="rc-audience" className={INPUT} value={form.audience} onChange={(e) => set("audience", e.target.value)}>
              <option value="lender">A bank or lender</option><option value="broker">A broker</option><option value="other">Other (law firm, adviser)</option>
            </select>
            <label className={`${LABEL} mt-3`} htmlFor="rc-company">Bank, lender or brokerage</label>
            <input id="rc-company" className={INPUT} autoComplete="off" value={form.company_name} onChange={(e) => set("company_name", e.target.value)} />
            <label className={`${LABEL} mt-3`} htmlFor="rc-title">Title</label>
            <input id="rc-title" className={INPUT} autoComplete="off" value={form.title} onChange={(e) => set("title", e.target.value)} />
            <label className={`${LABEL} mt-3`} htmlFor="rc-email">Email</label>
            <input id="rc-email" className={INPUT} type="email" inputMode="email" autoComplete="off" autoCapitalize="none" value={form.email} onChange={(e) => set("email", typedEmail(e.target.value))} />
            <label className={`${LABEL} mt-3`} htmlFor="rc-phone">Mobile</label>
            <input id="rc-phone" className={INPUT} type="tel" inputMode="tel" autoComplete="off" placeholder="(512) 555-0142" maxLength={14} value={form.phone} onChange={(e) => set("phone", typedPhone(e.target.value))} />
            <label className={`${LABEL} mt-3`} htmlFor="rc-notes">Notes for us</label>
            <textarea id="rc-notes" className={INPUT} rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
            <label className={`${LABEL} mt-3`} htmlFor="rc-stage">Stage</label>
            <select id="rc-stage" className={INPUT} value={form.stage} onChange={(e) => set("stage", e.target.value)}>
              {(me?.stages ?? REP_STAGES).map((st) => <option key={st.key} value={st.key}>{st.label}</option>)}
            </select>
            <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={form.send_info} onChange={(e) => setForm((f) => ({ ...f, send_info: e.target.checked }))} /> Email them the PGI information</label>
            <p className="mt-3 text-xs text-slate-600">{REP_CONSENT_NOTE}</p>
            <div className="mt-4 flex gap-3">
              <button type="submit" disabled={busy === "save"} className="bf-btn bf-btn--primary flex-1">{busy === "save" ? "Saving..." : "Save contact"}</button>
              <button type="button" onClick={() => { setShowForm(false); setNote(null); }} className="bf-btn bf-btn--secondary !border-[#0B1F3A] !text-[#0B1F3A]">Cancel</button>
            </div>
          </form>
        ) : null}

        <button type="button" onClick={() => setShowQr((v) => !v)} aria-expanded={showQr} className="mt-6 text-sm text-bf-textMuted underline">{showQr ? "Hide my QR code" : "At an event? Show my QR code"}</button>
        {showQr ? (
        <section className="mt-3 rounded-2xl bg-white p-5 text-center text-[#0B1F3A]" aria-label="Your QR code">
          <h2 className="text-lg font-bold">Let them scan this</h2>
          <p className="mt-1 text-sm text-slate-700">It opens the information on their own phone.</p>
          {qr ? (
            <svg role="img" aria-label="QR code for your information page" viewBox={`-2 -2 ${qr.size + 4} ${qr.size + 4}`} className="mx-auto mt-4 h-auto w-full max-w-[18rem]" shapeRendering="crispEdges">
              <rect x={-2} y={-2} width={qr.size + 4} height={qr.size + 4} fill="white" /><path d={qr.d} fill="black" />
            </svg>
          ) : null}
          <p className="mt-3 break-all text-xs text-slate-600">{shareUrl}</p>
          <button type="button" onClick={share} className="bf-btn bf-btn--secondary mt-3 w-full !border-[#0B1F3A] !text-[#0B1F3A]">{copied ? "Link copied" : "Share the link"}</button>
          <a href={me?.links.book || bookUrlFor(code)} target="_blank" rel="noopener noreferrer" className="bf-btn bf-btn--primary mt-3 block w-full text-center">Book a call with Boreal</a>
        </section>
        ) : null}



      </div>
      {/* BI_WEBSITE_REP_PIPELINE_v1 (Todd 2026-12-13) - the rep's contacts as a pipeline, below the add boxes: a column per
          stage, drag a card to another column to move it (or pick the stage on the card on a phone). */}
      <section className="mx-auto mt-8 max-w-[96rem]" aria-label="Your contacts">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold">Your pipeline{me ? ` (${me.contacts.length})` : ""}</h2>
          <p className="text-xs text-bf-textMuted">Drag a card to another column to change its stage.</p>
        </div>
        {replyError && <p role="alert">Follow-up status is unavailable.</p>}
        {!me ? <p className="mt-2 text-sm text-bf-textMuted">Loading...</p> : me.contacts.length === 0 ? <p className="mt-2 text-sm text-bf-textMuted">Nobody yet. Add someone above.</p> : (
          <div className="mt-3 flex gap-3 overflow-x-auto pb-3">
            {[...(me.contacts.some((c) => !c.rep_stage) ? [{ key: "", label: "No stage" }] : []), ...stages].map((st) => {
              const cards = me.contacts.filter((c) => (c.rep_stage ?? "") === st.key);
              return (
                <div key={st.key || "none"} data-testid={`rep-col-${st.key || "none"}`}
                  onDragOver={(e) => { if (st.key) e.preventDefault(); }}
                  onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain"); const c = me.contacts.find((x) => x.id === id); if (c && st.key && c.rep_stage !== st.key) void moveStage(c, st.key); }}
                  className={`flex w-64 shrink-0 flex-col rounded-2xl p-2 ${st.key === "not_interested" ? "bg-white/5" : "bg-white/10"}`}>
                  <div className="flex items-baseline justify-between px-1 pb-2"><span className="text-sm font-semibold">{st.label}</span><span className="text-xs text-bf-textMuted">{cards.length}</span></div>
                  <div className="grid min-h-[3rem] gap-2">
                    {cards.map((c) => {
                      const firmOnly = !c.full_name && !c.email && !c.phone_e164;
                      return (
                        <div key={c.id} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)} data-testid="rep-card"
                          className={`cursor-grab rounded-xl bg-white p-3 text-[#0B1F3A] shadow-sm ${rowBusy === c.id ? "opacity-60" : ""}`}>
                          <p className="font-semibold leading-tight">{firmOnly ? c.company_name : c.full_name || c.email || shownPhone(c.phone_e164)}</p>
                          {firmOnly ? <p className="text-xs text-slate-600">Firm (no person yet)</p> : c.company_name ? <p className="text-xs text-slate-700">{c.company_name}</p> : null}
                          {!firmOnly && (c.email || c.phone_e164) ? <p className="truncate text-xs text-slate-600">{[c.full_name ? c.email : null, c.phone_e164 ? shownPhone(c.phone_e164) : null].filter(Boolean).join(" | ")}</p> : null}
                          {c.status && c.status !== "Not emailed by Boreal" ? <p className="mt-1 text-xs font-semibold text-[#1e3a8a]">{c.status}</p> : null}
                          {c.on_register && <p className="mt-1 text-xs font-semibold">Registered · credited to you</p>}
                          {c.stage && <p className="text-xs">Progress · {c.stage}</p>}
                          <label className="sr-only" htmlFor={`stage-${c.id}`}>Stage</label>
                          <select id={`stage-${c.id}`} data-testid="rep-stage" className="mt-2 w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs" disabled={rowBusy === c.id} value={c.rep_stage ?? ""} onChange={(e) => void moveStage(c, e.target.value)}>
                            {!c.rep_stage ? <option value="">Pick a stage</option> : null}
                            {stages.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
                          </select>
                          {replies.filter(r => r.field_contact_id === c.id).map(r =>
                            <p key={r.id} className="mt-2 text-sm font-semibold">Human follow-up needed · {new Date(r.updated_at).toLocaleDateString()}</p>)}
                          {!firmOnly && <label className="mt-2 block text-xs">Digital follow-up
                            <select className="mt-1 w-full rounded border bg-white p-1" disabled={!!rowBusy}
                              value={c.pgi_control || ""} onChange={e => void outreach(c, e.target.value as Mode)}>
                              <option value="" disabled>Choose outreach</option>
                              {Object.entries(modes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                            </select>
                          </label>}
                          {c.email && !c.email_sent_at && (!c.pgi_control || c.pgi_control === "rep") ? <button type="button" disabled={rowBusy === c.id} onClick={() => void sendInfo(c)} className="mt-1 text-xs font-semibold text-[#1e3a8a] underline">Email them the PGI information</button> : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
