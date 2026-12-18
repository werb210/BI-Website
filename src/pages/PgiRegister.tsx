import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiRequest } from "../api/request";

type Person = { name: string | null; title: string | null; email: string | null };
type Row = {
  company: string; website: string | null; city: string | null; region: string | null; country: string | null;
  registered_at: string; registered_reason: string; stage: string; people: Person[];
};
type Report = { generated_at: string; rows: Row[] };

export const day = (v: string | null) => (v ? new Date(v).toLocaleDateString("en-CA", { timeZone: "America/Edmonton", year: "numeric", month: "short", day: "numeric" }) : "—");
const where = (r: Row) => [r.city, r.region, r.country].filter(Boolean).join(", ");
// BI_WEBSITE_REGISTER_S51_v1 (Todd 2026-12-15) - the page itself is Boreal's written registration under section 5.1.
export const REGISTRATION_TEXT = "Boreal Risk Management (2630108 Alberta Ltd.) registers each firm listed below with PGI America Ltd. as a prospect under section 5.1 of the Marketing and Distribution Agreement between them dated December 2026, effective on the registered date shown for that firm.";
const TH = "px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-500";
const TD = "px-3 py-2 align-top text-sm text-[#0B1F3A]";

// The carrier endpoint deliberately omits company IDs, raw events, inbox and rep details.
const columns = ["Firm", "Location", "Website", "Registered", "Qualifying evidence", "Stage", "Person", "Title", "Email"];
const firm = (r: Row) => [r.company, where(r), r.website, day(r.registered_at), r.registered_reason, r.stage];
const contact = (p: Person) => [p.name, p.title, p.email];

export function toCsv(rows: Row[]) {
  const quote = (value: string | null) => {
    const text = value ?? "";
    const safe = /^\s*[=+@-]/.test(text) ? "'" + text : text;
    return '"' + safe.replace(/"/g, '""') + '"';
  };
  const lines = [quote(REGISTRATION_TEXT), "", columns.join(",")];
  for (const row of rows) {
    for (const person of row.people.length ? row.people : [null]) {
      lines.push([...firm(row), ...(person ? contact(person) : ["", "", ""])].map(quote).join(","));
    }
  }
  return lines.join("\r\n");
}

export default function PgiRegister() {
  const [params] = useSearchParams();
  const k = params.get("k") ?? "";
  return <PrivateReport key={k} token={k} />;
}

function PrivateReport({ token }: { token: string }) {
  const [data, setData] = useState<Report | null>(null);
  const [err, setErr] = useState("");
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (!token) { setErr("This page needs its private link."); return; }
    if (window.location.pathname === "/pgi-register") history.replaceState(history.state, "", location.pathname);
    const abort = new AbortController();
    const clear = () => { abort.abort(); setData(null); setErr("Reopen the private link to view the register."); };
    window.addEventListener("pagehide", clear);
    apiRequest<Report>(`/api/v1/bi/public/pgi-register?k=${encodeURIComponent(token)}`, {
      cache: "no-store", referrerPolicy: "no-referrer", credentials: "omit", redirect: "error",
      headers: { Authorization: "" }, signal: abort.signal,
    }).then(report => {
      if (!abort.signal.aborted) setData(report);
    }).catch(() => {
      if (!abort.signal.aborted) setErr("This link is not valid or has been switched off.");
    });
    return () => { abort.abort(); window.removeEventListener("pagehide", clear); };
  }, [token]);

  const rows = (data?.rows ?? []).filter(r =>
    (!stage || r.stage === stage) && (!reason || r.registered_reason === reason) &&
    [...firm(r), ...r.people.flatMap(contact)].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + toCsv(rows)], { type: "text/csv;charset=utf-8" }));
    a.download = `boreal-pgi-register-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  return <main className="bi-light min-h-screen bg-white text-bf-ink" style={{ colorScheme: "light" }}>
    <div className="mx-auto max-w-7xl px-4 py-10">
      <p className="text-sm font-semibold uppercase tracking-wide">Boreal Risk Management · read only</p>
      <h1 className="mt-1 text-3xl font-bold">Prospects registered with PGI America</h1>
      {err || !data ? <p role="status">{err || "Loading…"}</p> : <>
        <p className="my-4 max-w-4xl rounded-lg border bg-slate-50 p-3 text-sm font-semibold" data-testid="registration-text">{REGISTRATION_TEXT}</p>
        <p>{rows.length} firms · as of {new Date(data.generated_at).toLocaleString("en-CA")} · registration dates in Alberta time</p>
        <div className="my-5 flex flex-wrap gap-3">
          <input type="search" className="rounded border p-2" aria-label="Search register" placeholder="Firm or contact" value={query} onChange={e => setQuery(e.target.value)} />
          <select aria-label="Stage" className="rounded border p-2" value={stage} onChange={e => setStage(e.target.value)}>
            <option value="">All stages</option>
            {[...new Set(data.rows.map(r => r.stage))].map(s => <option key={s} value={s}>Filter by {s}</option>)}
          </select>
          <select aria-label="Qualifying evidence" className="rounded border p-2" value={reason} onChange={e => setReason(e.target.value)}>
            <option value="">All evidence</option>
            {[...new Set(data.rows.map(r => r.registered_reason))].map(s => <option key={s} value={s}>Filter by {s}</option>)}
          </select>
          <button type="button" onClick={download} className="rounded-lg bg-bf-ink px-5 py-3 font-semibold text-white">Download (Excel / CSV)</button>
        </div>
        <div className="overflow-x-auto rounded-lg border">
          <table className="min-w-full divide-y">
            <thead className="bg-slate-50"><tr>{[...columns.slice(0, 6), "Business contacts"].map(h => <th key={h} className={TH}>{h}</th>)}</tr></thead>
            <tbody className="divide-y">
              {!rows.length && <tr><td className={TD} colSpan={7}>No matching firms.</td></tr>}
              {rows.map((r, i) => <tr key={i}>
                {firm(r).map((cell, j) => <td key={j} className={TD}>{cell || "—"}</td>)}
                <td className={TD}>{r.people.map((p, j) => <p key={j}>{contact(p).filter(Boolean).join(" · ")}</p>)}</td>
              </tr>)}
            </tbody>
          </table>
        </div>
      </>}
    </div>
  </main>;
}
