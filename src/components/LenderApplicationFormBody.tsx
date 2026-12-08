// BI_WEBSITE_LENDER_QUICK_FORM_v1 (Todd 2026-12-08) - the lender form (and /lender/demo, which renders this same body)
// asks the same questions as the "Get Started" application, in the same order, worded for a bank applying for its
// borrower: 1 Amounts, 2 Business, 3 Guarantor, 4 Documents. The lender itself comes from the sign-in.
import React, { useMemo, useState } from "react";
import { NAICS_TOP } from "../data/naicsTop";
import {
  ACCEPT_PARTNER_DOCS,
  COVER_SHARE,
  coveredAmount,
  DOC_SLOTS_BASE,
  Field,
  guaranteeCap,
  INPUT,
  LBL,
  LenderFormState,
  LOAN_MAX,
  LOAN_MIN,
  PURPOSES,
  SECTION_H,
  TextIn,
  YesNoRadio,
} from "./lenderFormShared";

export type LenderApplicationFormBodyProps = {
  f: LenderFormState;
  set: <K extends keyof LenderFormState>(k: K, v: LenderFormState[K]) => void;
  files: Record<string, File | { name: string; size: number } | undefined>;
  onPickFile: (slot: string, e: React.ChangeEvent<HTMLInputElement>) => void;
  isDemoMode?: boolean;
};

const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

function Hint({ children }: { children: React.ReactNode }) {
  return <p className="text-[11px] text-sky-200/70 mt-1">{children}</p>;
}

export function LenderApplicationFormBody({ f, set, files, onPickFile, isDemoMode }: LenderApplicationFormBodyProps) {
  const [naicsQuery, setNaicsQuery] = useState("");
  const naicsResults = useMemo(() => {
    const q = naicsQuery.trim().toLowerCase();
    return q ? NAICS_TOP.filter((e) => e.code.includes(q) || e.title.toLowerCase().includes(q)).slice(0, 12) : [];
  }, [naicsQuery]);
  const us = f.country !== "CA";
  const cap = guaranteeCap(f);

  return (
    <>
      <h2 className={SECTION_H}>1. Amounts</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-2">
        <Field label="Loan amount *">
          <TextIn value={f.loan_amount} onChange={(v) => set("loan_amount", v)} placeholder="500,000" />
          <Hint>{money(LOAN_MIN)} to {money(LOAN_MAX)}.</Hint>
        </Field>
        <Field label="Personal guarantee amount *">
          <TextIn value={f.guarantee_amount} onChange={(v) => set("guarantee_amount", v)} placeholder="400,000" />
          <Hint>{money(LOAN_MIN)} to {money(cap)}. Covered up to {Math.round(COVER_SHARE * 100)}%{coveredAmount(f) > 0 && <>: <strong data-testid="lender-covered">{money(coveredAmount(f))}</strong></>}.</Hint>
        </Field>
        <Field label="Is the loan secured or unsecured? *">
          <select className={INPUT} value={f.loan_type} onChange={(e) => set("loan_type", e.target.value as LenderFormState["loan_type"])} data-testid="lender-loan-type">
            <option value="" className="text-slate-900">Select…</option>
            <option value="secured" className="text-slate-900">Secured</option>
            <option value="unsecured" className="text-slate-900">Unsecured</option>
          </select>
          <Hint>Whether you hold security (collateral) for the loan.</Hint>
        </Field>
      </div>

      <h2 className={SECTION_H}>2. Business</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-2">
        <Field label="Which country is the loan agreement based in? *">
          <select className={INPUT} value={f.country} onChange={(e) => set("country", e.target.value as LenderFormState["country"])}>
            <option value="US" className="text-slate-900">United States</option>
            <option value="CA" className="text-slate-900">Canada</option>
          </select>
        </Field>
        <Field label="What is the legal name of the business? *">
          <TextIn value={f.company_name} onChange={(v) => set("company_name", v)} />
          <Hint>Must match the loan documents exactly.</Hint>
        </Field>
        <Field label="What is the business operating address? *">
          <TextIn value={f.business_address} onChange={(v) => set("business_address", v)} placeholder={us ? "Street, city, state, ZIP code" : "Street, city, province, postal code"} />
        </Field>
        <Field label={us ? "What is the business's Employer Identification Number (EIN)?" : "What is the business number (BN)?"}>
          <TextIn value={f.business_number} onChange={(v) => set("business_number", v)} />
          <Hint>Optional, but highly recommended. It helps verify the business.</Hint>
        </Field>
        <Field label="What is the NAICS code for the business? *">
          {f.naics_code ? (
            <div className="flex items-center gap-2">
              <div className={`${INPUT} truncate`} data-testid="lender-naics">{f.naics_code} — {f.naics_label}</div>
              {!isDemoMode && <button type="button" className="text-xs text-sky-200 underline" onClick={() => { set("naics_code", ""); set("naics_label", ""); }}>Change</button>}
            </div>
          ) : (
            <div className="relative">
              <input className={INPUT} value={naicsQuery} onChange={(e) => setNaicsQuery(e.target.value)} placeholder="Find the business's industry" data-testid="lender-naics-search" />
              {naicsResults.length > 0 && (
                <ul className="absolute z-10 left-0 right-0 mt-1 max-h-60 overflow-auto rounded border border-sky-300/40 bg-[#0b1424] text-sm">
                  {naicsResults.map((n) => (
                    <li key={n.code}>
                      <button type="button" className="w-full text-left px-2 py-1.5 hover:bg-sky-500/20 text-sky-100" onClick={() => { set("naics_code", n.code); set("naics_label", n.title); setNaicsQuery(""); }}>
                        <strong>{n.code}</strong> — {n.title}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <Hint>Only approved industries are listed. If the industry is not listed, coverage cannot be offered.</Hint>
        </Field>
        <Field label="What month and year did the business start generating revenue? *">
          <TextIn type="month" value={f.revenue_start} onChange={(v) => set("revenue_start", v)} />
        </Field>
        <Field label="What is the purpose of the loan? *">
          <select className={INPUT} value={f.loan_purpose} onChange={(e) => set("loan_purpose", e.target.value)}>
            <option value="" className="text-slate-900">Select…</option>
            {PURPOSES.map((p) => <option key={p} value={p} className="text-slate-900">{p}</option>)}
          </select>
        </Field>
        <Field label="Has the guarantor signed the personal guarantee yet? *">
          <YesNoRadio name="pg_signed" value={f.pg_signed} onChange={(v) => set("pg_signed", v)} />
        </Field>
        <Field label="Are there other guarantors on this loan? *">
          <YesNoRadio name="other_guarantors" value={f.other_guarantors} onChange={(v) => set("other_guarantors", v)} />
          <Hint>Other guarantors may share the liability.</Hint>
        </Field>
        <Field label="Is the interest rate fixed or variable? *">
          <select className={INPUT} value={f.rate_type} onChange={(e) => set("rate_type", e.target.value as LenderFormState["rate_type"])}>
            <option value="" className="text-slate-900">Select…</option>
            <option value="fixed" className="text-slate-900">Fixed</option>
            <option value="variable" className="text-slate-900">Variable</option>
          </select>
        </Field>
      </div>

      <h2 className={SECTION_H}>3. Guarantor</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-2">
        <Field label="Guarantor's full legal name *"><TextIn value={f.guarantor_name} onChange={(v) => set("guarantor_name", v)} /></Field>
        <Field label="Guarantor's email address *"><TextIn type="email" value={f.guarantor_email} onChange={(v) => set("guarantor_email", v)} /></Field>
        <Field label="Guarantor's mobile phone number *">
          <TextIn type="tel" value={f.guarantor_phone} onChange={(v) => set("guarantor_phone", v)} placeholder="(555) 000-0000" />
          <Hint>We contact the guarantor here to confirm the application.</Hint>
        </Field>
      </div>

      <h2 className={SECTION_H}>4. Loan documents{isDemoMode && <span className="text-xs font-normal text-sky-200/70 ml-2">(demo — all documents pre-loaded)</span>}</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
        {DOC_SLOTS_BASE.map((slot) => {
          const picked = files[slot.key];
          return (
            <div key={slot.key} className="p-2 rounded border border-sky-300/30 bg-sky-500/5">
              <label className={LBL}>{slot.label}{slot.required && " *"}</label>
              {!isDemoMode && (
                <input type="file" accept={ACCEPT_PARTNER_DOCS} onChange={(e) => onPickFile(slot.key, e)} className="text-xs text-sky-100" />
              )}
              {picked && (
                <p className="text-[11px] text-emerald-300 mt-1">
                  ✓ {picked.name}{"size" in picked && picked.size ? ` (${(picked.size / 1024 / 1024).toFixed(1)} MB)` : ""}{isDemoMode && " (pre-loaded)"}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
