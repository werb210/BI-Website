import { useRef, useState } from "react";
import { bookingAttribution } from "../lib/acquisition";
import { track } from "../lib/analytics";

const endpoint = "https://server.boreal.financial/api/booking";
const requestOptions = { redirect: "error", credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store" } as const;

export default function PgiDemo({ rep }: { rep: string }) {
  const [slots, setSlots] = useState<string[]>([]);
  const [state, setState] = useState<"closed" | "loading" | "ready" | "sending" | "done" | "unknown">("closed");
  const [message, setMessage] = useState("");
  const locked = useRef(false);

  async function availability() {
    setState("loading");
    setMessage("");
    try {
      const res = await fetch(endpoint + "/slots?team=pgi&kind=teams", requestOptions);
      if (!res.ok) throw Error();
      const data: { slots: { startsAt: string }[] } = await res.json();
      const times = data.slots.map(s => s.startsAt).filter(t => Number.isFinite(Date.parse(t)));
      setSlots(times);
      if (!times.length) setMessage("No demo times are available right now.");
    } catch {
      setSlots([]);
      setMessage("We couldn’t load demo times. Try again later.");
    }
    setState("ready");
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current || state !== "ready") return;
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) || "").trim();
    if (!value("name") || !slots.includes(value("startsAt"))) return;
    locked.current = true;
    setState("sending");
    setMessage("");
    try {
      const res = await fetch(endpoint, {
        ...requestOptions, method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ team: "pgi", kind: "teams", startsAt: value("startsAt"),
          name: value("name"), email: value("email"), company: value("company") || undefined,
          ...bookingAttribution(rep) }),
      });
      if (res.status === 409 || res.status === 400) {
        if (res.status === 409) await availability();
        setMessage(res.status === 409 ? "That time is unavailable. Choose another time." : "Check your contact details.");
        locked.current = false;
        setState("ready");
        return;
      }
      if (res.status !== 201 || !(await res.json()).booking?.id) throw Error();
      setState("done");
      setMessage("Your Teams demo is booked. Check your confirmation email to manage the meeting.");
      track("pgi_demo_booked");
    } catch {
      setState("unknown");
      setMessage("We couldn’t confirm the booking. Check your email or contact us before booking again.");
    }
  }

  const field = "block w-full rounded-lg border p-3 text-bf-ink";
  return <div className="mx-auto mt-4 max-w-md">
    {state === "closed" && <button className="font-semibold underline" onClick={availability}>Book a PGI demo</button>}
    {state === "loading" && <p role="status">Checking demo times…</p>}
    {state === "ready" && !slots.length && <button className="underline" onClick={availability}>Refresh demo times</button>}
    {message && <p role="status">{message}</p>}
    {slots.length > 0 && (state === "ready" || state === "sending") &&
      <form aria-label="PGI demo" onSubmit={submit} className="space-y-3 rounded-xl bg-white p-5 text-left text-bf-ink">
        <h2 className="text-lg font-semibold">PGI demo on Microsoft Teams</h2>
        <label className="block">Time in {Intl.DateTimeFormat().resolvedOptions().timeZone}
          <select className={field} name="startsAt" required defaultValue="">
            <option value="">Choose a time</option>
            {slots.map(t => <option key={t} value={t}>{new Date(t).toLocaleString()}</option>)}
          </select>
        </label>
        <label className="block">Full name<input className={field} name="name" autoComplete="name" required /></label>
        <label className="block">Business email<input className={field} type="email" name="email" autoComplete="email" required /></label>
        <label className="block">Company (optional)<input className={field} name="company" autoComplete="organization" /></label>
        <button className="bf-btn bf-btn--primary" disabled={state === "sending"}>Confirm demo</button>
      </form>}
  </div>;
}
