// BI_WEBSITE_PGI_REGISTER_v1 (Todd 2026-11-29) - the read-only register for PGI: every bank and lender Boreal Risk
// Management introduced, the date it went on the register (its first real engagement with us), and the evidence for
// each firm and each person. Opened only with a private link (?k=); not in the menus and not indexed.
import { Fragment, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiRequest } from "../api/request";

type Person = { name: string | null; title: string | null; email: string | null; emailed: string | null; opened: string | null; clicked: string | null;
  replied: string | null; call: string | null; demo: string | null; intake_opened: string | null; intake_sent: string | null };
type Row = { company_id: string; company: string; website: string | null; city: string | null; region: string | null; country: string | null;
  registered_at: string; registered_reason: string; listed_at: string; first_emailed: string | null; first_opened: string | null;
  first_clicked: string | null; first_replied: string | null; first_call: string | null; first_demo: string | null;
  intake_opened: string | null; intake_sent: string | null; existing_agreement: boolean | null; existing_agreement_with: string | null;
  stage: string; people: Person[] };
type Report = { label: string; generated_at: string; rows: Row[] };

export const day = (v: string | null) => (v ? new Date(v).toLocaleDateString("en-CA", { year: "numeric", month: "short", day: "numeric" }) : "—");
const where = (r: Row) => [r.city, r.region, r.country].filter(Boolean).join(", ");
// BI_WEBSITE_REGISTER_S51_v1 (Todd 2026-12-15) - the page itself is Boreal's written registration under section 5.1.
export const REGISTRATION_TEXT = "Boreal Risk Management (2630108 Alberta Ltd.) registers each firm listed below with PGI America Ltd. as a prospect under section 5.1 of the Marketing and Distribution Agreement between them dated December 2026, effective on the registered date shown for that firm.";
const TH = "px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-500";
const TD = "px-3 py-2 align-top text-sm text-[#0B1F3A]";

function toCsv(rows: Row[]): string {
  const head = ["Firm", "Location", "Website", "Registered", "Registered because", "First emailed", "First opened", "First clicked", "First replied", "First call",
    "Demo", "Intake opened", "Intake sent", "Existing agreement", "Stage", "Person", "Title", "Email"];
  const q = (v: unknown) => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const out = [head.join(",")];
  for (const r of rows) {
    const base = [r.company, where(r), r.website ?? "", day(r.registered_at), r.registered_reason, day(r.first_emailed), day(r.first_opened), day(r.first_clicked),
      day(r.first_replied), day(r.first_call), day(r.first_demo), day(r.intake_opened), day(r.intake_sent),
      r.existing_agreement === null ? "" : r.existing_agreement ? `Yes${r.existing_agreement_with ? ` (${r.existing_agreement_with})` : ""}` : "No", r.stage];
    const ps = r.people.length ? r.people : [null];
    for (const p of ps) out.push([...base, p?.name, p?.title, p?.email].map(q).join(","));
  }
  return [q(REGISTRATION_TEXT), "", ...out].join("\r\n");
}

export default function PgiRegister() {
  const [params] = useSearchParams();
  const k = params.get("k") ?? "";
  const [data, setData] = useState<Report | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots"; meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => { meta.remove(); };
  }, []);
  useEffect(() => {
    if (!k) { setErr("This page needs its private link."); return; }
    apiRequest<Report>(`/api/v1/bi/public/pgi-register?k=${encodeURIComponent(k)}`)
      .then(setData).catch(() => setErr("This link is not valid or has been switched off."));
  }, [k]);

  const download = () => {
    if (!data) return;
    const blob = new Blob(["﻿" + toCsv(data.rows)], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `boreal-pgi-register-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  if (err) return <main className="bi-light min-h-screen bg-white text-[#0B1F3A]" style={{ colorScheme: "light" }}><div className="mx-auto max-w-2xl px-4 py-16"><h1 className="text-2xl font-bold text-[#0B1F3A]">PGI register</h1><p className="mt-4 text-bf-body">{err}</p></div></main>;
  if (!data) return <main className="bi-light min-h-screen bg-white text-[#0B1F3A]" style={{ colorScheme: "light" }}><div className="mx-auto max-w-2xl px-4 py-16"><p className="text-bf-body">Loading…</p></div></main>;

  return (
    <main className="bi-light min-h-screen bg-white text-[#0B1F3A]" style={{ colorScheme: "light" }}><div className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Boreal Risk Management · read only</p>
          <h1 className="mt-1 text-3xl font-bold text-[#0B1F3A]">Prospects registered with PGI America</h1>
          <p className="mt-2 max-w-4xl rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm font-semibold text-[#0B1F3A]" data-testid="registration-text">{REGISTRATION_TEXT}</p>
          <p className="mt-2 text-bf-body">
            A firm is registered the first time one of its people engages with us: clicks a link in our email, replies, books a call, meets with us,
            or opens our partner intake, or a Boreal rep introduces it. Being emailed alone does not register a firm. The registered date does not change afterwards.
          </p>
          <p className="mt-1 text-sm text-slate-500">{data.rows.length} firms · as of {new Date(data.generated_at).toLocaleString("en-CA")}</p>
        </div>
        {/* BI_WEBSITE_REGISTER_DOWNLOAD_v1 - the old button was white on white. Opens in Excel. */}
        <button type="button" onClick={download} className="rounded-lg bg-[#0B1F3A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1e3a8a]">Download (Excel / CSV)</button>
      </div>
      <div className="mt-6 overflow-x-auto rounded-lg border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 bg-white">
          <thead className="bg-slate-50">
            <tr>
              <th className={TH}>Firm</th><th className={TH}>Registered</th><th className={TH}>Because</th><th className={TH}>First emailed</th>
              <th className={TH}>Clicked</th><th className={TH}>Replied</th><th className={TH}>Call</th><th className={TH}>Intake</th>
              <th className={TH}>Existing agreement</th><th className={TH}>Stage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.rows.length === 0 && <tr><td className={TD} colSpan={10}>No firms yet.</td></tr>}
            {data.rows.map((r) => (
              <Fragment key={r.company_id}>
                <tr className="cursor-pointer hover:bg-slate-50" onClick={() => setOpen(open === r.company_id ? null : r.company_id)}>
                  <td className={TD}><div className="font-semibold">{r.company}</div><div className="text-xs text-slate-500">{where(r)}</div>{r.website ? <div className="text-xs text-slate-500">{r.website.replace(/^https?:\/\//, "")}</div> : null}{r.people[0]?.name ? <div className="text-xs text-slate-500">Contact: {[r.people[0].name, r.people[0].title].filter(Boolean).join(", ")}</div> : null}</td>
                  <td className={TD}>{day(r.registered_at)}</td>
                  <td className={TD}>{r.registered_reason}</td>
                  <td className={TD}>{day(r.first_emailed)}</td>
                  <td className={TD}>{day(r.first_clicked)}</td>
                  <td className={TD}>{day(r.first_replied)}</td>
                  <td className={TD}>{day(r.first_call)}</td>
                  <td className={TD}>{r.intake_sent ? `Sent ${day(r.intake_sent)}` : r.intake_opened ? `Opened ${day(r.intake_opened)}` : "—"}</td>
                  <td className={TD}>{r.existing_agreement === null ? "—" : r.existing_agreement ? `Yes${r.existing_agreement_with ? ` (${r.existing_agreement_with})` : ""}` : "No"}</td>
                  <td className={TD}>{r.stage}</td>
                </tr>
                {open === r.company_id && (
                  <tr><td colSpan={10} className="bg-slate-50 px-3 py-3">
                    <table className="min-w-full text-sm">
                      <thead><tr><th className={TH}>Person</th><th className={TH}>Emailed</th><th className={TH}>Opened</th><th className={TH}>Clicked</th>
                        <th className={TH}>Replied</th><th className={TH}>Call</th><th className={TH}>Demo</th><th className={TH}>Intake</th></tr></thead>
                      <tbody>
                        {r.people.map((p, i) => (
                          <tr key={i}>
                            <td className={TD}><div>{p.name ?? "—"}</div><div className="text-xs text-slate-500">{[p.title, p.email].filter(Boolean).join(" · ")}</div></td>
                            <td className={TD}>{day(p.emailed)}</td><td className={TD}>{day(p.opened)}</td><td className={TD}>{day(p.clicked)}</td>
                            <td className={TD}>{day(p.replied)}</td><td className={TD}>{day(p.call)}</td><td className={TD}>{day(p.demo)}</td>
                            <td className={TD}>{p.intake_sent ? `Sent ${day(p.intake_sent)}` : p.intake_opened ? `Opened ${day(p.intake_opened)}` : "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </td></tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-slate-500">Opens are shown for completeness only: some mail systems open emails automatically. Clicks made by bank mail scanners are removed.</p>
    </div></main>
  );
}
