// BI_WEBSITE_BLOCK_v335_LENDER_RESTRUCTURE_v1
// - Financials fields dropped from LenderFormState + REQUIRED_KEYS + buildLenderSubmitBody.
// - q_ca_id_type/q_ca_id_number stay in the type (they're carrier-required) but move position in the JSX (see LenderApplicationNew.tsx).
// - DOC_SLOTS shrunk to the 5 carrier-required defaults; founder_cv + financial_forecast are appended dynamically when business_start_date < 3 years (resolved in LenderApplicationNew.tsx via a computed list).
import React from "react";
import { COVER_SHARE, GUARANTEE_MAX, LOAN_MAX, LOAN_MIN, PURPOSES } from "../pages/QuickApply";

export type YN = "" | "yes" | "no";

export const INPUT = "w-full bg-sky-500/15 border border-sky-300/40 text-white placeholder:text-sky-100/50 rounded px-2 py-1.5 text-sm focus:outline-none focus:border-sky-300 focus:bg-sky-500/25";
export const LBL = "block text-[11px] font-medium text-sky-100 mb-0.5";
export const SECTION_H = "text-base font-semibold text-sky-100 mt-5 mb-2 border-b border-sky-300/30 pb-1";

export function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className={LBL}>{label}</label>
      {children}
    </div>
  );
}

export function TextIn({ value, onChange, placeholder, type = "text" }: { value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return <input type={type} className={INPUT} placeholder={placeholder} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
}

// BI_WEBSITE_BLOCK_v335 — Radio-pair Yes/No (replaces YesNoSelect dropdown).
export function YesNoRadio({ name, value, onChange }: { name: string; value: YN; onChange: (v: YN) => void }) {
  return (
    <div className="flex gap-3">
      <label className="flex items-center gap-1.5 text-sm text-sky-100 cursor-pointer">
        <input type="radio" name={name} value="no" checked={value === "no"} onChange={() => onChange("no")} className="accent-sky-400" />
        No
      </label>
      <label className="flex items-center gap-1.5 text-sm text-sky-100 cursor-pointer">
        <input type="radio" name={name} value="yes" checked={value === "yes"} onChange={() => onChange("yes")} className="accent-sky-400" />
        Yes
      </label>
    </div>
  );
}

// Agree/Disagree radio (section_3_c uses this).
export function AgreeRadio({ name, value, onChange }: { name: string; value: "" | "Agree" | "Disagree"; onChange: (v: "Agree" | "Disagree") => void }) {
  return (
    <div className="flex gap-3">
      <label className="flex items-center gap-1.5 text-sm text-sky-100 cursor-pointer">
        <input type="radio" name={name} value="Agree" checked={value === "Agree"} onChange={() => onChange("Agree")} className="accent-sky-400" />
        Agree
      </label>
      <label className="flex items-center gap-1.5 text-sm text-sky-100 cursor-pointer">
        <input type="radio" name={name} value="Disagree" checked={value === "Disagree"} onChange={() => onChange("Disagree")} className="accent-sky-400" />
        Disagree
      </label>
    </div>
  );
}

export const num = (s: string | number | null | undefined): number | null => {
  if (s == null || s === "") return null;
  const n = Number(String(s).replace(/[,$\s]/g, ""));
  return Number.isFinite(n) ? n : null;
};
export const yn = (v: YN): boolean | null => (v === "yes" ? true : v === "no" ? false : null);

export const PROVINCES_NO_QC = [
  { value: "AB", label: "Alberta" }, { value: "BC", label: "British Columbia" },
  { value: "MB", label: "Manitoba" }, { value: "NB", label: "New Brunswick" },
  { value: "NL", label: "Newfoundland and Labrador" }, { value: "NS", label: "Nova Scotia" },
  { value: "NT", label: "Northwest Territories" }, { value: "NU", label: "Nunavut" },
  { value: "ON", label: "Ontario" }, { value: "PE", label: "Prince Edward Island" },
  { value: "SK", label: "Saskatchewan" }, { value: "YT", label: "Yukon" },
] as const;

// BI_WEBSITE_LENDER_QUICK_FORM_v1 (Todd 2026-12-08) - the lender application asks exactly what the "Get Started"
// application (pages/QuickApply.tsx) asks, worded for a bank applying on the borrower's behalf: amounts, the business,
// the guarantor, then the loan documents. The old carrier form (ID, birth date, home address, 11 declarations,
// co-guarantor rows) is gone. Limits and choices come from QuickApply so the two forms cannot drift apart.
export { COVER_SHARE, GUARANTEE_MAX, LOAN_MAX, LOAN_MIN, PURPOSES };

export const LENDER_FORM_ID = "pgi_quick_v1";

export type LenderFormState = {
  loan_amount: string; guarantee_amount: string; loan_type: "" | "secured" | "unsecured";
  country: "" | "US" | "CA"; company_name: string; business_address: string; business_number: string;
  naics_code: string; naics_label: string; revenue_start: string; loan_purpose: string;
  pg_signed: YN; other_guarantors: YN; rate_type: "" | "fixed" | "variable";
  guarantor_name: string; guarantor_email: string; guarantor_phone: string;
};

export const blankLenderForm: LenderFormState = {
  loan_amount: "", guarantee_amount: "", loan_type: "", country: "US", company_name: "", business_address: "",
  business_number: "", naics_code: "", naics_label: "", revenue_start: "", loan_purpose: "",
  pg_signed: "", other_guarantors: "", rate_type: "", guarantor_name: "", guarantor_email: "", guarantor_phone: "",
};

// The demo file a lender sees on /lender/demo: a US borrower, every question answered.
export const demoLenderForm: LenderFormState = {
  loan_amount: "2,000,000", guarantee_amount: "1,000,000", loan_type: "secured", country: "US",
  company_name: "Lone Star Commercial Builders LLC", business_address: "789 Congress Avenue, Austin, TX 78701",
  business_number: "12-3456789", naics_code: "236220", naics_label: "Commercial Building Construction",
  revenue_start: "2019-03", loan_purpose: "Expansion", pg_signed: "no", other_guarantors: "no", rate_type: "fixed",
  guarantor_name: "Sarah Chen", guarantor_email: "sarah.chen@example.com", guarantor_phone: "(512) 555-0142",
};

export function toE164(raw: string): string | null {
  const d = String(raw ?? "").replace(/\D/g, "");
  if (d.length === 10) return `+1${d}`;
  if (d.length === 11 && d.startsWith("1")) return `+${d}`;
  return null;
}

/** Dollars typed with or without commas and a $ sign. */
export function amountOf(v: string): number { return num(v) ?? 0; }
export function guaranteeCap(f: LenderFormState): number { return Math.min(GUARANTEE_MAX, amountOf(f.loan_amount) || GUARANTEE_MAX); }
export function coveredAmount(f: LenderFormState): number { return Math.round(amountOf(f.guarantee_amount) * COVER_SHARE); }

/** What is still missing or out of range, in the words shown under the form (empty = ready). */
export function lenderFormProblems(f: LenderFormState): string[] {
  const m: string[] = [];
  const loan = amountOf(f.loan_amount), g = amountOf(f.guarantee_amount);
  if (!loan) m.push("loan amount");
  else if (loan < LOAN_MIN || loan > LOAN_MAX) m.push(`loan amount between $${LOAN_MIN.toLocaleString("en-US")} and $${LOAN_MAX.toLocaleString("en-US")}`);
  if (!g) m.push("personal guarantee amount");
  else if (g < LOAN_MIN || g > guaranteeCap(f)) m.push(`personal guarantee between $${LOAN_MIN.toLocaleString("en-US")} and $${guaranteeCap(f).toLocaleString("en-US")}`);
  if (!f.loan_type) m.push("secured or unsecured");
  if (!f.country) m.push("country");
  if (!f.company_name.trim()) m.push("legal name");
  if (!f.business_address.trim()) m.push("operating address");
  if (!/^\d{6}$/.test(f.naics_code)) m.push("NAICS code");
  if (!/^\d{4}-\d{2}$/.test(f.revenue_start)) m.push("month revenue started");
  if (!f.loan_purpose) m.push("loan purpose");
  if (!f.pg_signed) m.push("guarantee signed");
  if (!f.other_guarantors) m.push("other guarantors");
  if (!f.rate_type) m.push("fixed or variable rate");
  if (!f.guarantor_name.trim()) m.push("guarantor's name");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.guarantor_email.trim())) m.push("guarantor's email");
  if (!toE164(f.guarantor_phone)) m.push("guarantor's mobile number");
  if (f.country === "CA" && /(^|[\s,])(QC|Qu[eé]bec)([\s,]|$)/i.test(f.business_address)) m.push("a business outside Quebec");
  return m;
}

// BI_WEBSITE_BLOCK_v335 — DOC_SLOTS now exactly the 5 carrier-required types.
// founder_cv + financial_forecast are computed dynamically based on business age.
export type DocSlot = { key: string; label: string; required: boolean };
export const DOC_SLOTS_BASE: DocSlot[] = [
  { key: "loan_agreement", label: "Lender Agreement / Term Sheet",                                required: true },
  { key: "profit_loss",    label: "Profit & Loss Statement (12 months, monthly)",                  required: true },
  { key: "balance_sheet",  label: "Balance Sheet (most recent month-end)",                         required: true },
  { key: "ar_aging",       label: "Accounts Receivable Aging Summary",                             required: true },
  { key: "ap_aging",       label: "Accounts Payable Aging Summary",                                required: true },
];
export const DOC_SLOTS_STARTUP: DocSlot[] = [
  { key: "founder_cv",         label: "Founder CV (resume or bio for principal guarantor)",            required: true },
  { key: "financial_forecast", label: "Financial Forecast (12-24 month projections)",                  required: true },
];
export function docSlotsFor(businessStartDate: string): DocSlot[] {
  if (!businessStartDate) return DOC_SLOTS_BASE;
  const dt = new Date(businessStartDate);
  if (isNaN(dt.getTime())) return DOC_SLOTS_BASE;
  const ageYears = (Date.now() - dt.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
  return ageYears < 3 ? [...DOC_SLOTS_BASE, ...DOC_SLOTS_STARTUP] : DOC_SLOTS_BASE;
}
// Kept for back-compat with anything that still imports DOC_SLOTS literally.
export const DOC_SLOTS = DOC_SLOTS_BASE;

export const PARTNER_ALLOWED_MIME = new Set<string>([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  "text/markdown",
]);
export const PARTNER_MAX_BYTES = 5 * 1024 * 1024;
export const ACCEPT_PARTNER_DOCS = "application/pdf,.pdf,.docx,.xlsx,.xls,.csv,.md,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/markdown";

// BI_WEBSITE_BLOCK_v347_TEST1_RUN5_v1 — re-export the canonical
// API_BASE so existing import paths continue to work.
export { API_BASE } from "@/config";

export function getLenderToken(): string {
  try { return localStorage.getItem("bi.lender_token") || ""; } catch { return ""; }
}

/** The body for POST /api/v1/lender/applications (form "pgi_quick_v1"). The lender comes from the sign-in. */
export function buildLenderSubmitBody(f: LenderFormState) {
  return {
    form: LENDER_FORM_ID,
    source: "lender",
    loan_amount: amountOf(f.loan_amount),
    guarantee_amount: amountOf(f.guarantee_amount),
    loan_type: f.loan_type,
    country: f.country,
    company_name: f.company_name.trim(),
    business_address: f.business_address.trim(),
    business_number: f.business_number.trim() || null,
    naics_code: f.naics_code,
    naics_label: f.naics_label || null,
    revenue_start: f.revenue_start,
    loan_purpose: f.loan_purpose,
    pg_signed: yn(f.pg_signed),
    other_guarantors: yn(f.other_guarantors),
    rate_type: f.rate_type,
    guarantor_name: f.guarantor_name.trim(),
    guarantor_email: f.guarantor_email.trim(),
    guarantor_phone: toE164(f.guarantor_phone),
  };
}

// Backward-compat exports for legacy demo page.
export function YesNoSelect({ value, onChange }: { value: YN; onChange: (v: YN) => void }) {
  return (
    <select className={INPUT} value={value} onChange={(e) => onChange(e.target.value as YN)}>
      <option value="">Select…</option>
      <option value="no" className="text-slate-900">No</option>
      <option value="yes" className="text-slate-900">Yes</option>
    </select>
  );
}

export const SECTION: React.CSSProperties = { border: "1px solid #2c3a52", borderRadius: 10, padding: 14, marginBottom: 14, background: "#0b1424" };
export const SECTION_TITLE: React.CSSProperties = { margin: "0 0 10px", fontSize: 16, color: "#dbeafe" };

// BI_WEBSITE_LENDER_QUICK_FORM_v1 - the guarantor confirms the application themselves before it goes further.
export const GUARANTOR_CONSENT_NOTE = "After you submit, we contact the guarantor to confirm their details and agree to the application. Nothing goes further until they confirm. Personal Guarantee Insurance is the borrower's choice and is never a condition of the loan.";
export function GuarantorConsentNote() {
  return (
    <div className="bg-sky-900/40 border border-sky-300/40 text-sky-100 p-3 rounded mt-4 text-sm" data-testid="guarantor-consent-note">
      {GUARANTOR_CONSENT_NOTE}
    </div>
  );
}
