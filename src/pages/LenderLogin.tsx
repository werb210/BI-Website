import palette from "../styles/palette.json";
// BI_WEBSITE_BLOCK_v123_LENDER_FORM_AND_PORTAL_v1
// 2-stage OTP login (phone -> code). Both stages auto-forward without a button click.
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
// BI_WEBSITE_BLOCK_v347_TEST1_RUN5_v1
import { API_BASE } from "@/config";
import { isPhoneReady, isCodeReady, canonicalPhoneDigits } from "../lib/otpAutoForward";

type Stage = "phone" | "code";

export default function LenderLogin() {
  const navigate = useNavigate();
  const [stage, setStage] = useState<Stage>("phone");
  // BI_WEBSITE_BLOCK_65_LENDER_EMAIL_OTP_v1
  const [method, setMethod] = useState<"sms" | "email">("sms");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const codeInputRef = useRef<HTMLInputElement | null>(null);
  const startedRef = useRef(false);
  const verifiedRef = useRef(false);
  // BI_WEBSITE_BLOCK_v325_OTP_AUTOSEND_LOOP_FIX_v1 — see NewApplication.tsx.
  const sentForDigitsRef = useRef<string | null>(null);

  async function start() {
    if (startedRef.current || busy) return;
    startedRef.current = true;
    // BI_WEBSITE_BLOCK_v399 — mark sent BEFORE the await (sms only).
    if (method === "sms") sentForDigitsRef.current = canonicalPhoneDigits(phone);
    setErr(null); setBusy(true);
    try {
      const r = await fetch(`${API_BASE}/api/v1/lender/otp/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(method === "email" ? { email: email.trim().toLowerCase(), channel: "email" } : { phone: phone.trim() }),
      });
      if (r.status === 404) {
        setErr(method === "email" ? "This email is not registered as a lender. Contact your Boreal Risk Management rep." : "This phone number is not registered as a lender. Contact your Boreal Risk Management rep.");
        startedRef.current = false;
        sentForDigitsRef.current = null;
        return;
      }
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        setErr(j?.error || `Could not send code (${r.status}).`);
        startedRef.current = false;
        sentForDigitsRef.current = null;
        return;
      }
      setStage("code");
      setTimeout(() => codeInputRef.current?.focus(), 0);
    } catch (e: any) {
      startedRef.current = false;
      sentForDigitsRef.current = null;
      setErr(e?.message || "Network error");
    } finally { setBusy(false); }
  }

  async function verify() {
    if (verifiedRef.current || busy) return;
    verifiedRef.current = true;
    setErr(null); setBusy(true);
    try {
      const r = await fetch(`${API_BASE}/api/v1/lender/otp/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(method === "email" ? { email: email.trim().toLowerCase(), code: code.trim(), channel: "email" } : { phone: phone.trim(), code: code.trim() }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data?.token) {
        verifiedRef.current = false;
        setCode("");
        setErr(data?.error || "Invalid code.");
        return;
      }
      try {
        localStorage.setItem("bi.lender_token", data.token);
        localStorage.setItem("bi.lender_phone", phone.trim());
        if (data.lender?.id) localStorage.setItem("bi.lender_id", String(data.lender.id));
      } catch { /* best effort */ }
      navigate("/lender/portal", { replace: true });
    } catch (e: any) {
      verifiedRef.current = false;
      setErr(e?.message || "Network error");
    } finally { setBusy(false); }
  }

  // Auto-forward phone -> start OTP
  useEffect(() => {
    if (stage === "phone" && method === "sms" && isPhoneReady(phone)) {
      // BI_WEBSITE_BLOCK_v399 — dedupe on the canonical number, not raw digits.
      if (sentForDigitsRef.current === canonicalPhoneDigits(phone)) return;
      void start();
    }
  }, [phone, stage, method]);

  // Auto-forward code -> verify
  useEffect(() => {
    if (stage === "code" && isCodeReady(code)) {
      void verify();
    }
  }, [code, stage]);

  // WebOTP API — programmatic SMS read on Android Chrome
  useEffect(() => {
    if (stage !== "code") return;
    if (typeof window === "undefined" || !("OTPCredential" in window)) return;
    const ctrl = new AbortController();
    // @ts-expect-error WebOTP not in standard lib.dom
    navigator.credentials.get({ otp: { transport: ["sms"] }, signal: ctrl.signal })
      .then((cred: any) => { if (cred?.code && /^\d{6}$/.test(cred.code)) setCode(cred.code); })
      .catch(() => { /* dismissed */ });
    return () => ctrl.abort();
  }, [stage]);

  return (
    <div style={{ maxWidth: 420, margin: "48px auto", padding: "24px" }}>
      <div style={{ fontSize: 12, letterSpacing: 1, opacity: 0.7 }}>LENDER PORTAL</div>
      <h1 style={{ fontSize: 28, margin: "4px 0 8px" }}>Sign in</h1>
      <p style={{ opacity: 0.7, marginBottom: 24 }}>
        We send a 6-digit code by SMS. Only pre-provisioned lender accounts can sign in.
      </p>
      {err && <div style={{ background: palette.errorSurface, color: palette.red200, padding: 12, borderRadius: 8, marginBottom: 16 }}>{err}</div>}

      {stage === "phone" && (
        // BI_WEBSITE_BLOCK_v171_OTP_CONSISTENCY_v1 — white OTP card, BF-Client parity
        <div
          style={{
            background: palette.white,
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: 24,
            boxShadow: "0 4px 12px rgba(15,23,42,0.06)",
          }}
        >
          {/* BI_WEBSITE_BLOCK_65_LENDER_EMAIL_OTP_v1 */}
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            <button
              type="button"
              onClick={() => setMethod("sms")}
              style={{ flex: 1, padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: 8, background: method === "sms" ? palette.slate900 : palette.white, color: method === "sms" ? palette.white : palette.slate900, cursor: "pointer", fontWeight: 600 }}
            >
              SMS
            </button>
            <button
              type="button"
              onClick={() => setMethod("email")}
              style={{ flex: 1, padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: 8, background: method === "email" ? palette.slate900 : palette.white, color: method === "email" ? palette.white : palette.slate900, cursor: "pointer", fontWeight: 600 }}
            >
              Email
            </button>
          </div>

          {method === "email" ? (
            <>
              <label style={{ display: "block", fontSize: 14, color: palette.slate700, marginBottom: 6 }}>
                Email address
              </label>
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@lender.com"
                style={{
                  width: "100%", padding: "12px 14px", fontSize: 16,
                  border: "1px solid #cbd5e1", borderRadius: 8, marginBottom: 12,
                  boxSizing: "border-box", color: palette.slate900, background: palette.white,
                }}
              />
              <button
                type="button"
                disabled={busy || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())}
                onClick={start}
                style={{
                  width: "100%", padding: "14px 20px", fontSize: 17, fontWeight: 700,
                  background: palette.gold, color: palette.ink, border: 0, borderRadius: 8,
                  cursor: busy || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? "not-allowed" : "pointer",
                  opacity: busy || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? 0.8 : 1,
                }}
              >
                {busy ? "Sending..." : "Send code"}
              </button>
              <p style={{ fontSize: 12, color: palette.slate500, marginTop: 10, marginBottom: 0, textAlign: "center" }}>
                We will email you a one-time code to verify.
              </p>
            </>
          ) : (
            <>
          <label style={{ display: "block", fontSize: 14, color: palette.slate700, marginBottom: 6 }}>
            Mobile phone number
          </label>
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            autoFocus
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="(555) 000-0000"
            style={{
              width: "100%", padding: "12px 14px", fontSize: 16,
              border: "1px solid #cbd5e1", borderRadius: 8, marginBottom: 12,
              boxSizing: "border-box", color: palette.slate900, background: palette.white,
            }}
          />
          <button
            type="button"
            disabled={busy || !isPhoneReady(phone)}
            onClick={start}
            style={{
              width: "100%", padding: "14px 20px", fontSize: 17, fontWeight: 700,
              background: palette.gold, color: palette.ink, border: 0, borderRadius: 8,
              cursor: busy || !isPhoneReady(phone) ? "not-allowed" : "pointer",
              opacity: busy || !isPhoneReady(phone) ? 0.8 : 1,
            }}
          >
            {busy ? "Sending…" : "Send code →"}
          </button>
          <p style={{ fontSize: 12, color: palette.slate500, marginTop: 10, marginBottom: 0, textAlign: "center" }}>
            We{"'"}ll text you a one-time code to verify.
          </p>
            </>
          )}
        </div>
      )}

      {stage === "code" && (
        <div>
          <div style={{ fontSize: 13, opacity: 0.7, marginBottom: 12 }}>
            Code sent to <strong>{method === "email" ? email : phone}</strong>.{" "}
            <button
              type="button"
              onClick={() => { setStage("phone"); setCode(""); startedRef.current = false; verifiedRef.current = false; }}
              style={{ background: "none", border: "none", color: palette.blue400, padding: 0, cursor: "pointer", textDecoration: "underline" }}
            >Change number</button>
          </div>
          <label style={{ display: "block" }}>
            <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 6 }}>6-digit code</div>
            <input
              ref={codeInputRef}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="123456"
              style={{ background: palette.footer, border: "1px solid #2c3a52", color: palette.gray200, padding: "10px 12px", borderRadius: 8, width: "100%", fontSize: 18, letterSpacing: 6, textAlign: "center" }}
            />
          </label>
          <button
            type="button"
            disabled={busy || !isCodeReady(code)}
            onClick={verify}
            style={{
              marginTop: 16, width: "100%", padding: "12px 24px", borderRadius: 8,
              background: busy || !isCodeReady(code) ? palette.gray800 : palette.blue500,
              color: busy || !isCodeReady(code) ? palette.gray500 : "white",
              border: "none", fontWeight: 600,
              cursor: busy || !isCodeReady(code) ? "not-allowed" : "pointer",
            }}
          >
            {busy ? "Verifying\u2026" : "Verify"}
          </button>
        </div>
      )}
    </div>
  );
}
