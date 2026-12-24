// BI_WEBSITE_OFFICER_REF_LINK_v1 - the signed-in loan officer's own referral link and QR code (BI-Server
// GET /api/v1/lender/referral-link). Borrowers who apply through it show up in this pipeline, tagged to the officer.
import { useEffect, useState } from "react";
import { API_BASE } from "@/config";
import { qrPath } from "../lib/fieldRep";

export default function OfficerReferralLink({ token }: { token: string }) {
  const [link, setLink] = useState<{ code: string; url: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch(`${API_BASE}/api/v1/lender/referral-link`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null)).then((j) => { if (alive && j?.url) setLink(j); }).catch(() => undefined);
    return () => { alive = false; };
  }, [token]);
  if (!link) return null;
  const qr = showQr ? qrPath(link.url) : null;
  const copy = async () => { try { await navigator.clipboard.writeText(link.url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* copy blocked */ } };
  return (
    <div data-testid="officer-ref-link" style={{ background: "#0f1729", border: "1px solid #1c2538", borderRadius: 12, padding: 16, marginBottom: 16 }}>
      <div style={{ fontSize: 12, letterSpacing: 1, opacity: 0.7, textTransform: "uppercase", marginBottom: 6 }}>Your referral link</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <code style={{ background: "#0b1220", padding: "8px 10px", borderRadius: 6, fontSize: 14 }}>{link.url}</code>
        <button type="button" onClick={() => void copy()} style={{ padding: "8px 14px", borderRadius: 8, border: "none", background: "#2563eb", color: "white", cursor: "pointer", fontWeight: 600 }}>{copied ? "Copied" : "Copy link"}</button>
        <button type="button" onClick={() => setShowQr((v) => !v)} style={{ padding: "8px 14px", borderRadius: 8, border: "1px solid #2c3a52", background: "transparent", color: "#cbd5e1", cursor: "pointer" }}>{showQr ? "Hide QR code" : "Show QR code"}</button>
      </div>
      <div style={{ fontSize: 13, opacity: 0.7, marginTop: 8 }}>Send it to a borrower or put the QR code on your desk. When they apply through it, the application shows up here under your name.</div>
      {qr && (
        <svg role="img" aria-label="QR code for your referral link" viewBox={`-2 -2 ${qr.size + 4} ${qr.size + 4}`} width={180} height={180} style={{ background: "white", marginTop: 12, borderRadius: 8 }}>
          <path d={qr.d} fill="#000" />
        </svg>
      )}
    </div>
  );
}
