// BI_WEBSITE_FIELD_REPS_v1
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const h = vi.hoisted(() => ({ apiRequest: vi.fn() }));
vi.mock("../api/request", () => ({ apiRequest: h.apiRequest }));
vi.mock("../lib/analytics", () => ({ track: vi.fn() }));
vi.mock("../lib/fieldRep", async (orig) => ({ ...(await orig<typeof import("../lib/fieldRep")>()), shrinkPhoto: vi.fn(async () => "data:image/jpeg;base64,AAAA") }));

import RepPage, { RepStart } from "../pages/RepPage";
import USLenders, { USChooser } from "../pages/USLenders";
import { bookUrlFor, contactToken, qrPath, repCode } from "../lib/fieldRep";

const ME = {
  ok: true, rep: { code: "ab12cd", full_name: "Sam Rep", company_name: null },
  links: { share: "https://www.boreal.insure/us-lenders?rep=ab12cd", share_lender: "https://www.boreal.insure/us-lenders?rep=ab12cd", share_broker: "https://www.boreal.insure/us-brokers?rep=ab12cd", book: "https://www.boreal.financial/book-pgi?rep=ab12cd" },
  counts: { total: 1, opened: 0 },
  contacts: [{ id: "1", full_name: "Pat Example", company_name: "First Bank", email: "pat@example.com", phone_e164: null, status: "Emailed", created_at: "2026-11-14" }],
};
const page = (path = "/rep/ab12cd") => render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/rep/:code" element={<RepPage />} /><Route path="/us-lenders" element={<USLenders />} /></Routes></MemoryRouter>);
const calls = (path: string) => h.apiRequest.mock.calls.filter((c) => c[0] === path);
async function signIn() {
  fireEvent.change(screen.getByLabelText("Mobile number or email"), { target: { value: "tony@example.com" } });
  fireEvent.click(screen.getByRole("button", { name: "Send me a code" }));
  fireEvent.change(await screen.findByLabelText("6-digit code"), { target: { value: "123456" } });
  fireEvent.click(screen.getByRole("button", { name: "Open my page" }));
}

describe("rep links", () => {
  it("only accepts tidy codes and tokens", () => {
    expect(repCode("AB12cd")).toBe("ab12cd");
    expect(repCode("a b")).toBe("");
    expect(contactToken("abcDEF123456_-abcd")).toBe("abcDEF123456_-abcd");
    expect(contactToken("<script>")).toBe("");
    expect(bookUrlFor("ab12cd")).toBe("https://www.boreal.financial/book-pgi?rep=ab12cd");
  });
  it("draws a QR code as a square grid", () => {
    const q = qrPath("https://www.boreal.insure/us-lenders?rep=ab12cd");
    expect(q.size).toBeGreaterThan(20);
    expect(q.d.startsWith("M")).toBe(true);
  });
});

describe("the rep's page", () => {
  beforeEach(() => {
    localStorage.clear();
    h.apiRequest.mockReset();
    h.apiRequest.mockImplementation(async (path: string) => {
      if (path === "/api/v1/field/code/verify") return { ok: true, token: "tok", rep: { code: "ab12cd" } };
      if (path === "/api/v1/field/me") return ME;
      if (path === "/api/v1/field/scan") return { ok: true, found: true, fields: { full_name: "Card Person", company_name: "Card Bank", title: "VP", email: "card@example.com", phone: "2125550142" } };
      if (path === "/api/v1/field/contacts") return { ok: true, created: true, emailed: true };
      return { ok: true };
    });
  });

  // BI_WEBSITE_REP_CODE_LOGIN_v1 (Todd 2026-12-13) - mobile number or email, then a 6-digit code; no PIN.
  it("asks for a mobile number or email first and shows nothing else", () => {
    page();
    expect(screen.getByLabelText("Mobile number or email")).toBeTruthy();
    expect(screen.queryByLabelText("PIN")).toBeNull();
    expect(screen.queryByText("Scan a business card")).toBeNull();
    expect(calls("/api/v1/field/me")).toHaveLength(0);
  });

  it("www.boreal.insure/rep signs a rep in and opens their own page; a signed-in phone goes straight there", async () => {
    const start = () => render(<MemoryRouter initialEntries={["/rep"]}><Routes><Route path="/rep" element={<RepStart />} /><Route path="/rep/:code" element={<RepPage />} /></Routes></MemoryRouter>);
    const first = start();
    await signIn();
    expect(await screen.findByText("Hi Sam")).toBeTruthy();
    expect(localStorage.getItem("bi.rep.last")).toBe("ab12cd");
    first.unmount();
    start();
    expect(await screen.findByText("Hi Sam")).toBeTruthy();
  });

  it("a staff view link opens the rep's page without a sign-in and keeps nothing on the device", async () => {
    window.history.replaceState(null, "", "/rep/ab12cd#t=staffview");
    page();
    expect(await screen.findByText("Hi Sam")).toBeTruthy();
    expect(calls("/api/v1/field/me")[0]![1].headers.Authorization).toBe("Bearer staffview");
    expect(localStorage.getItem("bi.rep.ab12cd")).toBeNull();
    expect(window.location.hash).toBe("");
  });

  it("says so when the code is wrong", async () => {
    h.apiRequest.mockImplementation(async (path: string) => { if (path === "/api/v1/field/code/verify") throw Object.assign(new Error("x"), { status: 401, detail: { message: "That code is not right." } }); return { ok: true }; });
    page();
    fireEvent.change(screen.getByLabelText("Mobile number or email"), { target: { value: "(512) 555-0142" } });
    fireEvent.click(screen.getByRole("button", { name: "Send me a code" }));
    fireEvent.change(await screen.findByLabelText("6-digit code"), { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Open my page" }));
    expect((await screen.findByRole("alert")).textContent).toBe("That code is not right.");
    expect(JSON.parse(calls("/api/v1/field/code")[0]![1].body)).toEqual({ who: "(512) 555-0142" });
  });

  // BI_WEBSITE_REP_AGREEMENT_v1
  it("a rep who has not signed the agreement sees only that; once signed, the page opens", async () => {
    let signed = false;
    h.apiRequest.mockImplementation(async (path: string) => {
      if (path === "/api/v1/field/code/verify") return { ok: true, token: "tok", rep: { code: "ab12cd" } };
      if (path === "/api/v1/field/me") { if (signed) return ME; throw Object.assign(new Error("agreement_required"), { status: 403 }); }
      if (path === "/api/v1/field/agreement") return { ok: true, signed, url: signed ? null : "https://sign.example/fresh" };
      return { ok: true };
    });
    page();
    await signIn();
    expect(await screen.findByTestId("rep-agreement")).toBeTruthy();
    expect(calls("/api/v1/field/replies")).toHaveLength(0);
    expect(screen.queryByText(/commission/)).toBeNull(); // PGI notice point 7: no commission wording on rep pages
    expect(screen.queryByTestId("rep-page")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "I have signed. Open my page" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/do not have your signature yet/);
    signed = true;
    fireEvent.click(screen.getByRole("button", { name: "I have signed. Open my page" }));
    expect(await screen.findByText("Hi Sam")).toBeTruthy();
  });

  it("after the code: the rep's list with stages comes first; the QR code, share link and booking are one tap away", async () => {
    page();
    await signIn();
    expect(await screen.findByText("Hi Sam")).toBeTruthy();
    expect(screen.queryByText(/credited to you/)).toBeNull();
    expect(JSON.parse(calls("/api/v1/field/code/verify")[0]![1].body)).toEqual({ who: "tony@example.com", code: "123456" });
    // BI_WEBSITE_REP_LIST_FIRST_v1 - the list is always shown, with a stage for each.
    expect(screen.getByText("Pat Example")).toBeTruthy();
    expect(screen.getByText("Emailed")).toBeTruthy();
    expect(screen.getAllByTestId("rep-stage")).toHaveLength(1);
    expect(screen.queryByRole("img", { name: /QR code/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "At an event? Show my QR code" }));
    expect(screen.getByRole("img", { name: /QR code/ })).toBeTruthy();
    expect(screen.getByText(/\/us\?rep=ab12cd$/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Book a call with Boreal" }).getAttribute("href")).toBe("https://www.boreal.financial/book-pgi?rep=ab12cd");
    expect(screen.queryByLabelText("PIN")).toBeNull();
    expect(localStorage.getItem("bi.rep.ab12cd")).toBe("tok");
  });

  it("a card photo fills the form for checking, and saving sends it as a card contact", async () => {
    localStorage.setItem("bi.rep.ab12cd", "tok");
    page();
    await screen.findByText("Hi Sam");
    fireEvent.change(screen.getByTestId("rep-card-photo"), { target: { files: [new File(["x"], "card.jpg", { type: "image/jpeg" })] } });
    expect(((await screen.findByLabelText("Name")) as HTMLInputElement).value).toBe("Card Person");
    expect((screen.getByLabelText("Email") as HTMLInputElement).value).toBe("card@example.com");
    expect(calls("/api/v1/field/scan")[0]![1].headers.Authorization).toBe("Bearer tok");
    fireEvent.click(screen.getByRole("button", { name: "Save contact" }));
    await waitFor(() => expect(calls("/api/v1/field/contacts")).toHaveLength(1));
    expect(JSON.parse(calls("/api/v1/field/contacts")[0]![1].body)).toMatchObject({ full_name: "Card Person", email: "card@example.com", source: "card", audience: "lender", stage: "contacted", send_info: false });
    expect((await screen.findByRole("status")).textContent).toBe("Saved. We emailed Card Person the information.");
  });

  it("adding by hand needs an email, a mobile or the firm", async () => {
    localStorage.setItem("bi.rep.ab12cd", "tok");
    page();
    await screen.findByText("Hi Sam");
    fireEvent.click(screen.getByRole("button", { name: "Add full details by hand" }));
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "No Details" } });
    fireEvent.click(screen.getByRole("button", { name: "Save contact" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Enter an email address, a mobile number or the firm's name.");
    expect(calls("/api/v1/field/contacts")).toHaveLength(0);
    fireEvent.change(screen.getByLabelText("Mobile"), { target: { value: "2125550150" } });
    fireEvent.click(screen.getByRole("button", { name: "Save contact" }));
    await waitFor(() => expect(calls("/api/v1/field/contacts")).toHaveLength(1));
    expect(JSON.parse(calls("/api/v1/field/contacts")[0]![1].body).source).toBe("manual");
  });

  it("one box saves an email or a mobile, and nothing asks the rep to pick lender or broker", async () => {
    localStorage.setItem("bi.rep.ab12cd", "tok");
    page();
    await screen.findByText("Hi Sam");
    expect(screen.queryByRole("button", { name: "Loan broker" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Enter an email address or a mobile number.");
    fireEvent.change(screen.getByLabelText("Their email or mobile"), { target: { value: "bo@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(calls("/api/v1/field/contacts")).toHaveLength(1));
    expect(JSON.parse(calls("/api/v1/field/contacts")[0]![1].body)).toEqual({ email: "bo@example.com", source: "manual", send_info: false });
    expect((await screen.findByRole("status")).textContent).toBe("Saved. We emailed bo@example.com the information.");
  });

  it("the QR code opens a page where the visitor says lender or broker, and the rep's code and email token carry through", () => {
    render(<MemoryRouter initialEntries={["/us?rep=AB12cd&c=abcDEF123456_-abcd"]}><USChooser /></MemoryRouter>);
    expect(screen.getByRole("link", { name: "I work at a bank or lender" }).getAttribute("href")).toBe("/us-lenders?rep=ab12cd&c=abcDEF123456_-abcd");
    expect(screen.getByRole("link", { name: "I am a loan broker" }).getAttribute("href")).toBe("/us-brokers?rep=ab12cd&c=abcDEF123456_-abcd");
  });

  // BI_WEBSITE_REP_STAGES_v1
  it("the rep moves a contact to a new stage from the list, and can email the information later", async () => {
    localStorage.setItem("bi.rep.ab12cd", "tok");
    page();
    await screen.findByText("Hi Sam");
    const sel = (await screen.findAllByTestId("rep-stage"))[0] as HTMLSelectElement;
    fireEvent.change(sel, { target: { value: "meeting_booked" } });
    await waitFor(() => expect(calls("/api/v1/field/contacts/1")).toHaveLength(1));
    expect(calls("/api/v1/field/contacts/1")[0]![1].method).toBe("PATCH");
    expect(JSON.parse(calls("/api/v1/field/contacts/1")[0]![1].body)).toEqual({ stage: "meeting_booked" });
    fireEvent.click(screen.getByRole("button", { name: "Email them the PGI information" }));
    await waitFor(() => expect(calls("/api/v1/field/contacts/1/send-info")).toHaveLength(1));
  });

  it("a firm logged without a person shows as the firm, with its stage", async () => {
    localStorage.setItem("bi.rep.ab12cd", "tok");
    h.apiRequest.mockImplementation(async (path: string) => (path === "/api/v1/field/me"
      ? { ...ME, contacts: [{ id: "f1", full_name: null, company_name: "Newtek", email: null, phone_e164: null, status: "Not emailed by Boreal", rep_stage: "contacted", created_at: "2026-12-13" }] } : { ok: true }));
    page();
    expect(await screen.findByText("Newtek")).toBeTruthy();
    expect(screen.getByText("Firm (no person yet)")).toBeTruthy();
    expect(screen.queryByText("Not emailed by Boreal")).toBeNull();
    expect((screen.getByTestId("rep-stage") as HTMLSelectElement).value).toBe("contacted");
  });

  it("a firm can be added on its own, with its kind", async () => {
    localStorage.setItem("bi.rep.ab12cd", "tok");
    page();
    await screen.findByText("Hi Sam");
    fireEvent.change(screen.getByLabelText("Add a firm (no person yet)"), { target: { value: "  Celtic   Bank " } });
    fireEvent.click(screen.getByRole("button", { name: "Save firm" }));
    await waitFor(() => expect(calls("/api/v1/field/contacts")).toHaveLength(1));
    expect(JSON.parse(calls("/api/v1/field/contacts")[0]![1].body)).toEqual({ company_name: "Celtic Bank", audience: "lender", stage: "contacted", source: "manual" });
  });

  // BI_WEBSITE_REP_PIPELINE_v1
  it("the contacts are a pipeline: a column per stage, and dropping a card on a column moves it", async () => {
    localStorage.setItem("bi.rep.ab12cd", "tok");
    h.apiRequest.mockImplementation(async (path: string) => (path === "/api/v1/field/me"
      ? { ...ME, contacts: [{ id: "f1", full_name: null, company_name: "Newtek", email: null, phone_e164: null, status: "Not emailed by Boreal", rep_stage: "contacted", created_at: "2026-12-13" }] } : { ok: true }));
    page();
    expect(await screen.findByText("Newtek")).toBeTruthy();
    const contacted = screen.getByTestId("rep-col-contacted");
    expect(contacted.textContent).toContain("Newtek");
    const booked = screen.getByTestId("rep-col-meeting_booked");
    const data = { getData: () => "f1", setData: () => undefined };
    fireEvent.drop(booked, { dataTransfer: data });
    await waitFor(() => expect(calls("/api/v1/field/contacts/f1")).toHaveLength(1));
    expect(JSON.parse(calls("/api/v1/field/contacts/f1")[0]![1].body)).toEqual({ stage: "meeting_booked" });
    // The add boxes come before the pipeline.
    const html = document.body.innerHTML;
    expect(html.indexOf("Add a contact")).toBeLessThan(html.indexOf("Your pipeline"));
  });

  it("goes back to the sign-in when it has run out", async () => {
    localStorage.setItem("bi.rep.ab12cd", "old");
    h.apiRequest.mockImplementation(async () => { throw Object.assign(new Error("x"), { status: 401 }); });
    page();
    expect(await screen.findByLabelText("Mobile number or email")).toBeTruthy();
    expect(localStorage.getItem("bi.rep.ab12cd")).toBeNull();
  });
});

describe("the information page opened from a rep's QR code or email", () => {
  beforeEach(() => { h.apiRequest.mockReset(); h.apiRequest.mockResolvedValue({ ok: true }); });

  it("credits the rep on a lead, books through the rep's link, without tracking an email open before consent", async () => {
    page("/us-lenders?rep=AB12cd&c=abcDEF123456_-abcd");
    expect(calls("/api/v1/field/visit")).toHaveLength(0);
    expect(screen.getByRole("link", { name: "Book a call" }).getAttribute("href")).toBe("https://www.boreal.financial/book-pgi?rep=ab12cd");
    fireEvent.change(screen.getByLabelText(/email or mobile/), { target: { value: "pat@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send me the details" }));
    await waitFor(() => expect(calls("/api/v1/crm/lead")).toHaveLength(1));
    expect(JSON.parse(calls("/api/v1/crm/lead")[0]![1].body)).toMatchObject({ rep: "ab12cd", audience: "lender", email: "pat@example.com" });
  });

  it("without a rep link nothing extra is sent", async () => {
    page("/us-lenders");
    expect(screen.getByRole("link", { name: "Book a call" }).getAttribute("href")).toBe("https://www.boreal.financial/book-pgi");
    fireEvent.change(screen.getByLabelText(/email or mobile/), { target: { value: "direct@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send me the details" }));
    await waitFor(() => expect(calls("/api/v1/crm/lead")).toHaveLength(1));
    expect(JSON.parse(calls("/api/v1/crm/lead")[0]![1].body).rep).toBeUndefined();
    expect(calls("/api/v1/field/visit")).toHaveLength(0);
  });
});

it("shows only signed rep follow-ups and submits a single outreach choice", async () => {
  localStorage.setItem("bi.rep.ab12cd", "signed");
  h.apiRequest.mockReset().mockImplementation(async path => {
    if (path === "/api/v1/field/me") return { ...ME, contacts: [{ ...ME.contacts[0], on_register: true, pgi_control: "handoff" }] };
    if (path === "/api/v1/field/replies") return { rows: [{ id: "r", field_contact_id: "1", updated_at: "2026-12-01" }] };
  });
  page();
  await screen.findByText(/Human follow-up needed/);
  expect(screen.getByText(/credited to you/)).toBeTruthy();
  expect(screen.getByLabelText(/Digital follow-up/)).toHaveValue("handoff");
  expect(screen.queryByRole("button", { name: "Email them the PGI information" })).toBeNull();
  fireEvent.change(screen.getByLabelText(/Digital follow-up/), { target: { value: "enroll" } });
  await waitFor(() => expect(calls("/api/v1/field/contacts/1/outreach")).toHaveLength(1));
  expect(calls("/api/v1/field/contacts/1/outreach")[0][1]).toMatchObject({
    headers: { Authorization: "Bearer signed" }, method: "POST", body: JSON.stringify({ mode: "enroll" }),
  });
  expect(calls("/api/v1/field/contacts/1/send-info")).toHaveLength(0);
});

it("records one consented legacy email open without a lead or registration", async () => {
  vi.stubEnv("VITE_PGI_TRACKING", "true");
  localStorage.setItem("boreal_consent_v1", "granted");
  h.apiRequest.mockReset().mockResolvedValue({ ok: true });
  try {
    page("/us-lenders?rep=tony&c=abcDEF123456_-abcd");
    window.dispatchEvent(new Event("boreal:consent"));
    expect(h.apiRequest).toHaveBeenCalledTimes(1);
    expect(JSON.parse(calls("/api/v1/field/visit")[0][1].body)).toEqual({ c: "abcDEF123456_-abcd" });
  } finally { vi.unstubAllEnvs(); localStorage.clear(); }
});
