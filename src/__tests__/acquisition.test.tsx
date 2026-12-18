import { createRequire } from "node:module";
import { createHmac } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { CONSENT_KEY } from "../lib/consent";
import { bookingAttribution, forgetCampaign, observeCampaign, takeCampaignLink } from "../lib/acquisition";
import { requestInformation } from "../lib/leadRequest";
import { captureAttribution, shouldTrack } from "../utils/journey";
import PgiDemo from "../components/PgiDemo";
import PgiRegister, { toCsv } from "../pages/PgiRegister";

const visit = createRequire(import.meta.url)("../../api/pgi-visit/index.js");
const fake = vi.fn();
const origin = "https://www.boreal.insure";
const body = { page: origin + "/us-lenders", token: "a".repeat(43), consent: true, externalId: crypto.randomUUID() };
const headers = { origin, "content-type": "application/json" };

beforeEach(() => {
  fake.mockReset();
  vi.stubGlobal("fetch", fake);
  vi.stubEnv("VITE_PGI_TRACKING", "true");
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  forgetCampaign();
  history.replaceState(null, "", "/");
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("removes even invalid or declined tokens and excludes private workflows", () => {
  localStorage.setItem(CONSENT_KEY, "denied");
  history.replaceState(null, "", "/us-lenders?pgi=invalid&rep=tony");
  takeCampaignLink();
  expect(location.search).toBe("?rep=tony");
  observeCampaign("/us-lenders", "?utm_campaign=fall");
  expect(bookingAttribution("")).toEqual({ rep: undefined, campaign: undefined });
  expect(fake).not.toHaveBeenCalled();
  for (const path of ["/rep/tony", "/pgi-register", "/applications/new", "/partner-intake", "/broker-intake", "/consent/private"]) {
    expect(shouldTrack(path)).toBe(false);
  }
  expect(captureAttribution(origin + "/?utm_medium=email&utm_content=message&utm_source=brm&pgi=secret&utm_term=a@b.test",
    "https://example.org/path?k=private")).toEqual({ landing_page: "/", utm_source: "brm", utm_medium: "email", utm_content: "message", referrer: "https://example.org/" });
});

it("never promotes forwarded or scanner traffic to verified evidence, even on direct calls", async () => {
  const ctx = { res: { status: 0 } };
  const req = { method: "POST", headers: { ...headers, "user-agent": "previewbot", "sec-purpose": "prefetch" },
    body: { ...body, forwarded: false, identityVerified: true } };
  vi.stubEnv("PGI_VISITS_ENABLED", "false");
  await visit(ctx, req);
  expect(ctx.res.status).toBe(404);
  const key = "synthetic".repeat(5);
  vi.stubEnv("PGI_VISITS_ENABLED", "true");
  vi.stubEnv("PGI_WEBSITE_SECRET", key);
  vi.stubEnv("BI_SERVER_URL", "https://bi.test");
  for (const change of [{ consent: false }, { page: origin + "/pgi-register" }, { page: origin + "/?k=secret" }, { token: "invalid" }]) {
    await visit(ctx, { ...req, body: { ...body, ...change } });
    expect(ctx.res.status).toBe(400);
  }
  expect(fake).not.toHaveBeenCalled();
  fake.mockResolvedValue({ status: 204 });
  await visit(ctx, req);
  expect(ctx.res.status).toBe(204);
  const [url, init] = fake.mock.calls[0];
  expect(url).toBe("https://bi.test/api/v1/bi/internal/pgi/v1/visit");
  expect(JSON.parse(init.body)).toMatchObject({ ...body, forwarded: true, identityVerified: false, bot: true, prefetch: true });
  const [header, payload, sig] = init.headers.Authorization.slice(7).split(".");
  expect(createHmac("sha256", key).update(header + "." + payload).digest("base64url")).toBe(sig);
  expect(JSON.parse(Buffer.from(payload, "base64url").toString())).toMatchObject({ scope: "bi:pgi:visit", silo: "BI", iss: "bi-website" });
  expect(fake).toHaveBeenCalledTimes(1);
});

it("retains first rep across routes, and drops analytics on withdrawal", () => {
  localStorage.setItem(CONSENT_KEY, "granted");
  observeCampaign("/us-lenders", "?utm_campaign=fall&rep=tony");
  observeCampaign("/questions", "?rep=other");
  expect(bookingAttribution("")).toEqual({ rep: "tony", campaign: "fall" });
  localStorage.setItem(CONSENT_KEY, "denied");
  expect(bookingAttribution("")).toEqual({ rep: undefined, campaign: undefined });
});

it("books exactly once with BF and never mirrors the booking to a lead", async () => {
  localStorage.setItem(CONSENT_KEY, "granted");
  observeCampaign("/us-lenders", "?utm_campaign=fall");
  const startsAt = "2030-10-01T16:00:00Z";
  fake.mockResolvedValueOnce(Response.json({ slots: [{ startsAt }] }))
    .mockResolvedValueOnce(Response.json({ booking: { id: "example" } }, { status: 201 }));
  render(<PgiDemo rep="tony" />);
  fireEvent.click(screen.getByText("Book a PGI demo"));
  fireEvent.change(await screen.findByRole("combobox"), { target: { value: startsAt } });
  fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Pat Lee" } });
  fireEvent.change(screen.getByLabelText("Business email"), { target: { value: "pat@bank.test" } });
  const form = screen.getByRole("form");
  fireEvent.submit(form);
  fireEvent.submit(form);
  await screen.findByText(/demo is booked/);
  expect(fake.mock.calls.map(([url]) => url)).toEqual(["https://server.boreal.financial/api/booking/slots?team=pgi&kind=teams", "https://server.boreal.financial/api/booking"]);
  expect(JSON.parse(fake.mock.calls[1][1].body)).toEqual({ team: "pgi", kind: "teams", name: "Pat Lee", email: "pat@bank.test", startsAt, rep: "tony", campaign: "fall" });
});

it("coalesces repeated information requests without replacing credit", async () => {
  fake.mockResolvedValue(Response.json({ ok: true }));
  const lead = { email: "pat@example.test", source: "us_lenders_quick", rep: "tony" };
  await Promise.all([requestInformation(lead), requestInformation({ ...lead, email: "PAT@example.test", rep: "other" })]);
  expect(fake).toHaveBeenCalledTimes(1);
  expect(JSON.parse(fake.mock.calls[0][1].body)).toEqual(lead);
});

it("keeps report evidence and export within carrier scope", async () => {
  const row = { company: "=Example", city: null, region: null, country: "US", website: null, registered_at: "2026-12-01T01:00:00Z",
    registered_reason: "Email click", stage: "Demo", rep_name: "SECRET", people: [{ name: "Pat", title: null, email: "pat@bank.test", inbox: "SECRET" }] };
  fake.mockResolvedValue(Response.json({ rows: [row, { ...row, company: "Other", stage: "New" }], generated_at: row.registered_at }));
  render(<MemoryRouter initialEntries={["/pgi-register?k=private"]}><PgiRegister /></MemoryRouter>);
  await screen.findByText("Other");
  expect(fake.mock.calls[0][1]).toMatchObject({ cache: "no-store", referrerPolicy: "no-referrer", redirect: "error" });
  fireEvent.change(screen.getByLabelText("Stage"), { target: { value: "Demo" } });
  await waitFor(() => expect(screen.queryByText("Other")).toBeNull());
  expect(document.body.textContent).not.toContain("SECRET");
  expect(toCsv([row])).not.toContain("SECRET");
  expect(toCsv([row])).toContain("'=Example");
});

it("scrubs opaque links before consent and relays once without sharing the token with BF", () => {
  const dom = (globalThis as any).jsdom;
  const original = location.href;
  try {
    dom.reconfigure({ url: body.page + "?pgi=" + body.token + "#how" });
    fake.mockResolvedValue(new Response(null, { status: 204 }));
    takeCampaignLink();
    expect(location.href).toBe(body.page + "#how");
    observeCampaign("/us-lenders", "");
    expect(fake).not.toHaveBeenCalled();
    localStorage.setItem(CONSENT_KEY, "granted");
    observeCampaign("/us-lenders", "");
    observeCampaign("/us-lenders", "");
    expect(fake).toHaveBeenCalledTimes(1);
    expect(fake.mock.calls[0][0]).toBe("/api/pgi-visit");
    expect(JSON.parse(fake.mock.calls[0][1].body)).toMatchObject({ token: body.token, page: body.page + "#how", consent: true });
    expect(JSON.stringify(bookingAttribution(""))).not.toContain(body.token);
  } finally { dom.reconfigure({ url: original }); }
});

it("accepts BI's empty outreach success without attempting JSON decoding", async () => {
  const { apiRequest } = await import("../api/request");
  fake.mockResolvedValue(new Response(null, { status: 204 }));
  await expect(apiRequest("/api/v1/field/contacts/example/outreach", { method: "POST" })).resolves.toBeUndefined();
});

it("fails closed on a revoked carrier link", async () => {
  fake.mockResolvedValue(Response.json({ message: "SECRET" }, { status: 404 }));
  render(<MemoryRouter initialEntries={["/pgi-register?k=revoked"]}><PgiRegister /></MemoryRouter>);
  await screen.findByText(/not valid or has been switched off/);
  expect(screen.queryByRole("table")).toBeNull();
  expect(document.body.textContent).not.toContain("SECRET");
});

it("requires the rollout flag for consented resource events and drops queued data after refusal", async () => {
  const { startJourney, trackPageview, trackResource, stopJourney } = await import("../utils/journey");
  fake.mockResolvedValue(Response.json({ ok: true }));
  localStorage.setItem(CONSENT_KEY, "granted");
  startJourney();
  trackPageview("/us-lenders");
  vi.stubEnv("VITE_PGI_TRACKING", "false");
  trackResource("pgi_occ_letter");
  expect(fake).not.toHaveBeenCalled();
  vi.stubEnv("VITE_PGI_TRACKING", "true");
  trackResource("pgi_occ_letter");
  expect(JSON.parse(fake.mock.calls[0][1].body).events).toEqual([{ type: "pgi_occ_letter", path: "/us-lenders" }]);
  trackPageview("/questions");
  localStorage.setItem(CONSENT_KEY, "denied");
  stopJourney(true);
  window.dispatchEvent(new Event("pagehide"));
  expect(fake).toHaveBeenCalledTimes(1);
  expect(localStorage.getItem("bi_journey_session")).toBeNull();
});
