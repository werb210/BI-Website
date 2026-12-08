// BI_WEBSITE_BLOCK_v340_LENDER_API_DOCS_V2_v1
// Lender Direct API docs page — v2 carrier-aligned.
// Source of truth: bi-server biLenderOpenApi.ts (v355 spec).
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

// BI_WEBSITE_BLOCK_v347_TEST1_RUN5_v1
import { API_BASE } from "@/config";

type Lang = "curl" | "node" | "python";

// BI_WEBSITE_LENDER_QUICK_FORM_v1 (Todd 2026-12-08) - the API takes the same questions as the "Get Started"
// application and the lender portal form. The lender comes from the API key.
const V2_BODY_JSON = `{
  "form": "pgi_quick_v1",
  "loan_amount": 2000000,
  "guarantee_amount": 1000000,
  "loan_type": "secured",
  "country": "US",
  "company_name": "Lone Star Commercial Builders LLC",
  "business_address": "789 Congress Avenue, Austin, TX 78701",
  "business_number": "12-3456789",
  "naics_code": "236220",
  "revenue_start": "2019-03",
  "loan_purpose": "Expansion",
  "pg_signed": false,
  "other_guarantors": false,
  "rate_type": "fixed",
  "guarantor_name": "Sarah Chen",
  "guarantor_email": "sarah.chen@example.com",
  "guarantor_phone": "+15125550142"
}`;

const SAMPLES: Record<Lang, { label: string; submit: string; list: string; docs: string }> = {
  curl: {
    label: "cURL",
    submit: `curl -X POST ${API_BASE}/api/v1/lender/applications \\
  -H "Authorization: Bearer bk_xxxxxxxx.yyyyyyyyyyyyyyyy" \\
  -H "Content-Type: application/json" \\
  -d '${V2_BODY_JSON.replace(/\n/g, "\n  ")}'`,
    list: `curl ${API_BASE}/api/v1/lender/applications \\
  -H "Authorization: Bearer bk_xxxxxxxx.yyyyyyyyyyyyyyyy"`,
    docs: `# Upload required documents. Take application_code from the POST response.
# Required documents:
#   loan_agreement, profit_loss, balance_sheet, ar_aging, ap_aging
# Constraints: 5 MB max per file. PDF/DOCX/XLS/XLSX/CSV/MD only (no images).

curl -X POST ${API_BASE}/api/v1/lender/applications/PGI-A1B2C3D4/documents \\
  -H "Authorization: Bearer bk_xxxxxxxx.yyyyyyyyyyyyyyyy" \\
  -F "files=@./term_sheet.pdf"           -F "doc_types=loan_agreement" \\
  -F "files=@./profit_loss_12mo.pdf"     -F "doc_types=profit_loss" \\
  -F "files=@./balance_sheet.pdf"        -F "doc_types=balance_sheet" \\
  -F "files=@./ar_aging.xlsx"            -F "doc_types=ar_aging" \\
  -F "files=@./ap_aging.xlsx"            -F "doc_types=ap_aging"`,
  },
  node: {
    label: "Node.js (fetch)",
    submit: `const res = await fetch("${API_BASE}/api/v1/lender/applications", {
  method: "POST",
  headers: {
    "Authorization": "Bearer bk_xxxxxxxx.yyyyyyyyyyyyyyyy",
    "Content-Type": "application/json",
  },
  body: JSON.stringify(${V2_BODY_JSON}),
});
const data = await res.json();
if (!res.ok) throw new Error(\`\${res.status}: \${JSON.stringify(data)}\`);
console.log("application_code:", data.application_code);`,
    list: `const res = await fetch("${API_BASE}/api/v1/lender/applications", {
  headers: { "Authorization": "Bearer bk_xxxxxxxx.yyyyyyyyyyyyyyyy" },
});
const data = await res.json();`,
    docs: `// Multipart upload with the 5 required loan documents.
import { createReadStream } from "node:fs";
import FormData from "form-data";

const fd = new FormData();
const docs = [
  ["./term_sheet.pdf",       "loan_agreement"],
  ["./profit_loss_12mo.pdf", "profit_loss"],
  ["./balance_sheet.pdf",    "balance_sheet"],
  ["./ar_aging.xlsx",        "ar_aging"],
  ["./ap_aging.xlsx",        "ap_aging"],
];
for (const [filepath, doc_type] of docs) {
  fd.append("files",     createReadStream(filepath));
  fd.append("doc_types", doc_type);
}
const res = await fetch(\`${API_BASE}/api/v1/lender/applications/\${code}/documents\`, {
  method: "POST",
  headers: { "Authorization": "Bearer bk_xxxxxxxx.yyyyyyyyyyyyyyyy" },
  body: fd,
});`,
  },
  python: {
    label: "Python (requests)",
    submit: `import requests, json

BODY = ${V2_BODY_JSON}

r = requests.post(
    "${API_BASE}/api/v1/lender/applications",
    headers={
        "Authorization": "Bearer bk_xxxxxxxx.yyyyyyyyyyyyyyyy",
        "Content-Type": "application/json",
    },
    data=json.dumps(BODY),
)
r.raise_for_status()
data = r.json()
print("application_code:", data["application_code"])`,
    list: `import requests
r = requests.get(
    "${API_BASE}/api/v1/lender/applications",
    headers={"Authorization": "Bearer bk_xxxxxxxx.yyyyyyyyyyyyyyyy"},
)
print(r.json())`,
    docs: `import requests

DOCS = [
    ("./term_sheet.pdf",       "loan_agreement"),
    ("./profit_loss_12mo.pdf", "profit_loss"),
    ("./balance_sheet.pdf",    "balance_sheet"),
    ("./ar_aging.xlsx",        "ar_aging"),
    ("./ap_aging.xlsx",        "ap_aging"),
]
files = [("files", open(p, "rb")) for p, _ in DOCS]
data = [("doc_types", t) for _, t in DOCS]
r = requests.post(
    f"${API_BASE}/api/v1/lender/applications/{code}/documents",
    headers={"Authorization": "Bearer bk_xxxxxxxx.yyyyyyyyyyyyyyyy"},
    files=files, data=data,
)
r.raise_for_status()`,
  },
};

type ApiKey = { id: string; prefix: string; environment: "test" | "live"; created_at: string };

export default function LenderApiDocs() {
  const navigate = useNavigate();
  const [lang, setLang] = useState<Lang>("curl");
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [keysLoading, setKeysLoading] = useState(true);

  useEffect(() => {
    const token = (() => { try { return localStorage.getItem("bi.lender_token") || ""; } catch { return ""; } })();
    if (!token) { setKeysLoading(false); return; }
    fetch(`${API_BASE}/api/v1/lender/api-keys`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.ok ? r.json() : { keys: [] })
      .then((d) => setKeys(Array.isArray(d?.keys) ? d.keys : []))
      .catch(() => setKeys([]))
      .finally(() => setKeysLoading(false));
  }, []);

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl text-white">
      <div className="flex justify-between items-start mb-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-sky-300/60">Lender</div>
          <h1 className="text-2xl font-semibold">API Documentation</h1>
          <p className="text-sm text-sky-200/70 mt-1">Same questions as the online application · <a href={`${API_BASE}/api/v1/lender/openapi.json`} download="boreal-lender-openapi.json" className="underline text-sky-200">OpenAPI 3.1 spec</a></p>
        </div>
        <button onClick={() => navigate("/lender/portal")} className="text-sm text-sky-200 underline">Back to portal</button>
      </div>

      {/* BI_WEBSITE_LENDER_QUICK_FORM_v1 - the rules the API checks, the same as the online application. */}
      <div className="mb-6 p-4 rounded border border-amber-300/40 bg-amber-500/10">
        <div className="text-xs uppercase tracking-wider text-amber-100/80 mb-2">Eligibility rules</div>
        <ul className="text-sm text-amber-50 space-y-1 list-disc pl-5">
          <li><strong>Amounts:</strong> <code>loan_amount</code> from <code>$50,000</code> to <code>$5,000,000</code>; <code>guarantee_amount</code> from <code>$50,000</code> to <code>$1,000,000</code> and no more than the loan. Coverage is up to 80% of the personal guarantee.</li>
          <li><strong>Country:</strong> <code>"US"</code> or <code>"CA"</code>. Canadian businesses in Quebec are not eligible.</li>
          <li><strong>Industry:</strong> <code>naics_code</code> must be an approved 6-digit NAICS code.</li>
          <li><strong>Loan:</strong> <code>loan_type</code> is <code>"secured"</code> or <code>"unsecured"</code>; <code>rate_type</code> is <code>"fixed"</code> or <code>"variable"</code>; <code>loan_purpose</code> is one of Working Capital, Acquisition, Expansion, Equipment Purchase, Real Estate, Refinance, Other.</li>
          <li><strong>Guarantor:</strong> full legal name, email and mobile number (E.164). We contact the guarantor to confirm the application before it goes further.</li>
        </ul>
      </div>

      <div className="mb-6 p-3 rounded border border-sky-300/30 bg-sky-500/5">
        <p className="text-sm">
          JSON over HTTPS with Bearer-key auth. Send <code>"form": "pgi_quick_v1"</code> with the fields below, then upload the
          loan documents. Integrations built on the earlier nested shape (<code>guarantor</code>, <code>business</code>,
          <code>loan</code>, <code>declarations</code>) are still accepted.
        </p>
      </div>

      <h2 className="text-lg font-semibold text-sky-100 mb-2 border-b border-sky-300/30 pb-1">Your API keys</h2>
      <div className="mb-6">
        {keysLoading && <div className="text-sm text-sky-200/70">Loading…</div>}
        {!keysLoading && keys.length === 0 && (
          <div className="text-sm text-sky-200/70">
            No API keys yet. <button onClick={() => navigate("/lender/sandbox")} className="underline text-sky-200">Generate one in the Sandbox</button>.
          </div>
        )}
        {!keysLoading && keys.length > 0 && (
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-sky-300/70 border-b border-sky-300/20">
              <tr><th className="py-2 pr-4">Prefix</th><th className="py-2 pr-4">Environment</th><th className="py-2 pr-4">Created</th></tr>
            </thead>
            <tbody>
              {keys.map((k) => (
                <tr key={k.id} className="border-b border-sky-300/10">
                  <td className="py-2 pr-4"><code>{k.prefix}...</code></td>
                  <td className="py-2 pr-4">{k.environment}</td>
                  <td className="py-2 pr-4 text-sky-200/70">{new Date(k.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Language picker */}
      <div className="flex gap-2 mb-3">
        {(Object.keys(SAMPLES) as Lang[]).map((l) => (
          <button
            key={l}
            onClick={() => setLang(l)}
            className={`px-3 py-1.5 rounded text-sm border ${lang === l ? "bg-sky-700 text-white border-sky-400" : "bg-sky-500/10 text-sky-100 border-sky-300/40 hover:bg-sky-500/20"}`}
          >
            {SAMPLES[l].label}
          </button>
        ))}
      </div>

      <h2 className="text-lg font-semibold text-sky-100 mb-2 border-b border-sky-300/30 pb-1">Submit an application</h2>
      <p className="text-sm text-sky-200/70 mb-2"><code>POST /api/v1/lender/applications</code></p>
      <pre className="bg-slate-900/70 border border-sky-300/20 rounded p-3 text-xs text-sky-100 overflow-x-auto mb-6"><code>{SAMPLES[lang].submit}</code></pre>

      <h2 className="text-lg font-semibold text-sky-100 mb-2 border-b border-sky-300/30 pb-1">Upload documents</h2>
      <p className="text-sm text-sky-200/70 mb-1"><code>POST /api/v1/lender/applications/&lt;code&gt;/documents</code></p>
      <p className="text-xs text-sky-200/70 mb-2">
        Required <code>doc_types</code>: <code>loan_agreement</code>, <code>profit_loss</code>, <code>balance_sheet</code>, <code>ar_aging</code>, <code>ap_aging</code>.
        5 MB max per file. PDF/DOCX/XLS/XLSX/CSV/MD only.
      </p>
      <pre className="bg-slate-900/70 border border-sky-300/20 rounded p-3 text-xs text-sky-100 overflow-x-auto mb-6"><code>{SAMPLES[lang].docs}</code></pre>

      <h2 className="text-lg font-semibold text-sky-100 mb-2 border-b border-sky-300/30 pb-1">List applications</h2>
      <p className="text-sm text-sky-200/70 mb-2"><code>GET /api/v1/lender/applications</code></p>
      <pre className="bg-slate-900/70 border border-sky-300/20 rounded p-3 text-xs text-sky-100 overflow-x-auto mb-6"><code>{SAMPLES[lang].list}</code></pre>

      <h2 className="text-lg font-semibold text-sky-100 mb-2 border-b border-sky-300/30 pb-1">Status values</h2>
      <p className="text-sm text-sky-200/70 mb-2">The <code>status</code> field on every application uses these canonical values:</p>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mb-6 text-sm">
        {[
          ["created", "Application exists, not yet submitted by lender"],
          ["in_progress", "Draft being edited"],
          ["ready_for_submission", "Documents in, ready for underwriting"],
          ["submitted", "In underwriting"],
          ["under_review", "Quote issued"],
          ["information_required", "More information requested"],
          ["approved", "Approved"],
          ["declined", "Declined"],
          ["policy_issued", "Policy issued"],
          ["cancelled", "Cancelled"],
        ].map(([k, desc]) => (
          <div key={k} className="p-2 rounded bg-sky-500/5 border border-sky-300/20">
            <code className="text-sky-100">{k}</code>
            <div className="text-xs text-sky-200/70 mt-1">{desc}</div>
          </div>
        ))}
      </div>

      <h2 className="text-lg font-semibold text-sky-100 mb-2 border-b border-sky-300/30 pb-1">Moving from the earlier shape</h2>
      <ul className="text-sm text-sky-200/70 space-y-1 list-disc pl-5 mb-6">
        <li>Add <code>"form": "pgi_quick_v1"</code> and send the fields flat, as in the example.</li>
        <li><code>loan.pgi_limit</code> becomes <code>guarantee_amount</code> (the personal guarantee); coverage is worked out from it.</li>
        <li><code>business.start_date</code> becomes <code>revenue_start</code> (the month the business started generating revenue, <code>YYYY-MM</code>).</li>
        <li>Birth date, home address, government ID, the 11 declarations and co-guarantor rows are no longer asked for. Answer <code>other_guarantors</code> instead.</li>
      </ul>
    </div>
  );
}
