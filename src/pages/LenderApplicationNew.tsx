// BI_WEBSITE_LENDER_QUICK_FORM_v1 (Todd 2026-12-08) - the same questions as the "Get Started" application, worded for
// the bank: 1 Amounts, 2 Business, 3 Guarantor, 4 Loan documents (see components/LenderApplicationFormBody.tsx).
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LenderApplicationFormBody } from "../components/LenderApplicationFormBody";
import {
  API_BASE,
  blankLenderForm,
  buildLenderSubmitBody,
  DOC_SLOTS_BASE,
  getLenderToken,
  LenderFormState,
  lenderFormProblems,
  PARTNER_ALLOWED_MIME,
  PARTNER_MAX_BYTES,
  GuarantorConsentNote,
} from "../components/lenderFormShared";

export default function LenderApplicationNew() {
  const nav = useNavigate();
  const token = useMemo(() => getLenderToken(), []);
  const [f, setF] = useState<LenderFormState>(blankLenderForm);
  const [files, setFiles] = useState<Record<string, File | undefined>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof LenderFormState>(k: K, v: LenderFormState[K]) { setF((p) => ({ ...p, [k]: v })); }

  // BI_WEBSITE_BLOCK_v345_AUTOSAVE_v1
  // localStorage draft persistence. No server-side draft endpoint exists
  // for lender apps yet, so we shadow the form state to localStorage
  // every 1.5s. Cleared on successful submit.
  const DRAFT_KEY_v345 = "bi.lender_app_draft";
  const isDraftHydratedRef = useRef(false);
  // Hydrate from localStorage on mount (before first paint where possible).
  useEffect(() => {
    if (isDraftHydratedRef.current) return;
    try {
      const raw = localStorage.getItem(DRAFT_KEY_v345);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          setF((prev) => ({ ...prev, ...parsed }));
        }
      }
    } catch { /* private mode / parse error — ignore */ }
    isDraftHydratedRef.current = true;
  }, []);
  // Save on every change, debounced 1500ms.
  const [draftSavedAt, setDraftSavedAt] = useState<number | null>(null);
  useEffect(() => {
    if (!isDraftHydratedRef.current) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY_v345, JSON.stringify(f));
        setDraftSavedAt(Date.now());
      } catch { /* quota / private mode — silent */ }
    }, 1500);
    return () => clearTimeout(t);
  }, [f]);

  const docSlots = DOC_SLOTS_BASE;

  function pickFile(slot: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!PARTNER_ALLOWED_MIME.has(file.type)) { alert(`File type '${file.type}' is not allowed. Accepted: PDF, DOCX, XLS, XLSX, CSV, Markdown. No images.`); return; }
    if (file.size > PARTNER_MAX_BYTES) { alert(`File exceeds the 5 MB limit (${(file.size / 1024 / 1024).toFixed(1)} MB).`); return; }
    setFiles((p) => ({ ...p, [slot]: file }));
  }

  const problems = lenderFormProblems(f);
  const missingDocs = docSlots.filter((d) => d.required && !files[d.key]);
  const canSubmit = problems.length === 0 && missingDocs.length === 0 && !busy && !!token;

  async function onSubmit() {
    if (!canSubmit) return;
    setBusy(true); setError(null);
    try {
      const r = await fetch(`${API_BASE}/api/v1/lender/applications`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify(buildLenderSubmitBody(f)),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { setError(data?.error || data?.message || `HTTP ${r.status}`); return; }
      const code = data.application_code || data.code || data.id;
      const fd = new FormData();
      for (const slot of docSlots) {
        const file = files[slot.key];
        if (file) { fd.append("files", file); fd.append("doc_types", slot.key); }
      }
      await fetch(`${API_BASE}/api/v1/lender/applications/${code}/documents`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}` },
        body: fd,
      }).catch(() => {});
      // BI_WEBSITE_BLOCK_v345_AUTOSAVE_v1
      try { localStorage.removeItem("bi.lender_app_draft"); } catch { /* best effort */ }
      nav(`/lender/applications/${code}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-6xl text-white">
      <div className="flex justify-between items-center mb-3">
        <div>
          <h1 className="text-xl font-semibold">Lender — New Application</h1>
          <p className="text-xs text-sky-200/70">All fields marked * are required. {draftSavedAt && <span>Draft saved {new Date(draftSavedAt).toLocaleTimeString()}.</span>}</p>
        </div>
        <button onClick={() => { localStorage.removeItem(DRAFT_KEY_v345); setF(blankLenderForm); setFiles({}); }} className="text-xs text-sky-200 underline">Clear draft</button>
      </div>

      {/* BI_WEBSITE_BLOCK_v341_LENDER_DEMO_UNIFY_v1
          Form body extracted to a shared component so LenderApplicationDemo
          renders the identical layout. Any future schema/layout change
          happens in LenderApplicationFormBody.tsx, not here. */}
      <LenderApplicationFormBody f={f} set={set} files={files} onPickFile={pickFile} />

      {(problems.length > 0 || missingDocs.length > 0) && (
        <p className="text-xs text-sky-200/80 mb-2" data-testid="lender-missing">
          Still needed: {[...problems, ...missingDocs.map((d) => d.label)].join(", ")}.
        </p>
      )}
      {error && <div className="text-rose-300 mb-2">{error}</div>}

      {/* BI_WEBSITE_BLOCK_v338 — Buttons sit under the LEFT column (under Country)
          on desktop. Use a 3-column grid that matches the rest of the form so
          the buttons land in the first column. */}
      <GuarantorConsentNote />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
        <div className="flex gap-3 items-center">
          <button type="button" onClick={() => nav("/lender/applications")} className="px-4 py-2 border border-sky-300/50 rounded text-sky-100 hover:bg-sky-500/20">Cancel</button>
          <button type="button" onClick={onSubmit} disabled={!canSubmit} className="px-6 py-2 bg-sky-700 text-white rounded disabled:opacity-80 hover:bg-sky-800">{busy ? "Submitting…" : "Submit application"}</button>
          {draftSavedAt && <span className="text-xs text-sky-200/70">Draft saved {new Date(draftSavedAt).toLocaleTimeString()}</span>}
        </div>
      </div>
    </div>
  );
}
