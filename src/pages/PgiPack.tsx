// BI_WEBSITE_PGI_PACK_v1 (Todd 2026-12-29) - our own tracked PGI pack (in place of LinkedIn Smart Links). Opened from a
// personal link (?t=). Shows the pack's video and PDFs; while a file is open and the page is visible it tells BI-Server
// how long, every 15 seconds. Nothing about the person is shown or collected here.
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getApiBaseUrl } from "../api/request";

type Item = { id: string; title: string; kind: "video" | "pdf"; content_type: string };
const TICK_MS = 15_000;

function newSession(): string {
  const a = new Uint8Array(12);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
}

export default function PgiPack() {
  const [params] = useSearchParams();
  const t = params.get("t") ?? "";
  const [items, setItems] = useState<Item[] | null>(null);
  const [bad, setBad] = useState(false);
  const [current, setCurrent] = useState<string | null>(null);
  const session = useMemo(newSession, []);
  const lastTick = useRef(Date.now());
  const currentRef = useRef<string | null>(null);
  currentRef.current = current;
  const base = getApiBaseUrl();

  useEffect(() => {
    if (!t) { setBad(true); return; }
    fetch(`${base}/api/v1/bi/public/pack?t=${encodeURIComponent(t)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j) => { const list: Item[] = Array.isArray(j?.items) ? j.items : []; setItems(list); setCurrent(list[0]?.id ?? null); })
      .catch(() => setBad(true));
  }, [t, base]);

  // Viewing time: only while the tab is in front. The first ping says "opened".
  useEffect(() => {
    if (!t || bad) return;
    const send = (seconds: number) => {
      const body = JSON.stringify({ t, session, item_id: currentRef.current, seconds });
      try {
        if (seconds > 0 && navigator.sendBeacon) { navigator.sendBeacon(`${base}/api/v1/bi/public/pack/ping`, new Blob([body], { type: "application/json" })); return; }
      } catch { /* fall through */ }
      void fetch(`${base}/api/v1/bi/public/pack/ping`, { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => undefined);
    };
    send(0);
    lastTick.current = Date.now();
    const flush = () => {
      const now = Date.now();
      const secs = Math.min(30, Math.round((now - lastTick.current) / 1000));
      lastTick.current = now;
      if (document.visibilityState === "visible" && secs > 0) send(secs);
    };
    const timer = window.setInterval(flush, TICK_MS);
    const onVis = () => { if (document.visibilityState === "hidden") flush(); else lastTick.current = Date.now(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", onVis); flush(); };
  }, [t, bad, session, base]);

  const choose = (id: string) => {
    // Time so far goes to the file that was open.
    const now = Date.now();
    const secs = Math.min(30, Math.round((now - lastTick.current) / 1000));
    if (secs > 0 && document.visibilityState === "visible") {
      void fetch(`${base}/api/v1/bi/public/pack/ping`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t, session, item_id: currentRef.current, seconds: secs }), keepalive: true }).catch(() => undefined);
    }
    lastTick.current = now;
    setCurrent(id);
  };

  if (bad) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-20 text-center">
        <h1 className="text-2xl font-semibold text-[#0B1F3A]">This link isn't valid</h1>
        <p className="mt-3 text-slate-600">Please ask the person who sent it for a new one.</p>
      </div>
    );
  }
  if (!items) return <div className="mx-auto max-w-2xl px-6 py-20 text-center text-slate-500">Loading…</div>;
  const open = items.find((i) => i.id === current) ?? null;
  const fileUrl = (id: string) => `${base}/api/v1/bi/public/pack/file/${id}?t=${encodeURIComponent(t)}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      <h1 className="text-2xl md:text-3xl font-semibold text-[#0B1F3A]">Personal Guarantee Insurance - for lenders</h1>
      <p className="mt-2 text-slate-600">A short pack from Boreal Risk Management. Pick a file to view it.</p>
      <div className="mt-6 grid gap-6 md:grid-cols-[280px_1fr]">
        <ul className="space-y-2" aria-label="Files in this pack">
          {items.map((i) => (
            <li key={i.id}>
              <button type="button" onClick={() => choose(i.id)}
                className={`w-full rounded-lg border px-4 py-3 text-left min-h-[56px] ${i.id === current ? "border-[#0B1F3A] bg-[#0B1F3A] text-white" : "border-slate-200 bg-white text-[#0B1F3A] hover:border-slate-400"}`}>
                <div className="font-medium">{i.title}</div>
                <div className={`text-sm ${i.id === current ? "text-slate-200" : "text-slate-500"}`}>{i.kind === "video" ? "Video" : "PDF"}</div>
              </button>
            </li>
          ))}
          {!items.length && <li className="text-slate-500">This pack is empty right now.</li>}
        </ul>
        <div className="min-h-[60vh] rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
          {open?.kind === "video" && (
            <video key={open.id} src={fileUrl(open.id)} controls playsInline preload="metadata" className="h-full w-full bg-black" />
          )}
          {open?.kind === "pdf" && (
            <div className="flex h-full flex-col">
              <iframe key={open.id} title={open.title} src={fileUrl(open.id)} className="h-[70vh] w-full bg-white" />
              <a href={fileUrl(open.id)} target="_blank" rel="noreferrer" className="block px-4 py-3 text-sm text-[#0B1F3A] underline">Open the PDF in a new tab</a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
