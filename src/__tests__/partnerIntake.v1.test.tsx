// BI_WEBSITE_PARTNER_INTAKE_v1 / BI_WEBSITE_PGI_REGISTER_v1
import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PartnerIntake from "../pages/PartnerIntake";
import PgiRegister from "../pages/PgiRegister";

const fetchMock = vi.fn();
beforeEach(() => { fetchMock.mockReset(); (globalThis as any).fetch = fetchMock; });
const ok = (body: unknown) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body) });

describe("partner intake", () => {
  it("fills in the person from their link and shows what is missing", async () => {
    fetchMock.mockImplementationOnce(() => ok({ ok: true, contact: { name: "Sam Lee", email: "sam@prairie.test", company: "Prairie Lending" } }))
      .mockImplementationOnce(() => Promise.resolve({ ok: false, status: 400, json: () => Promise.resolve({ ok: false, error: "incomplete", problems: ["Type of institution"] }) }));
    render(<MemoryRouter initialEntries={["/partner-intake?t=abc.def"]}><PartnerIntake /></MemoryRouter>);
    await waitFor(() => expect(screen.getByDisplayValue("Prairie Lending")).toBeTruthy());
    expect(screen.getAllByDisplayValue("Sam Lee").length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole("button", { name: "Sign up" })[0]);
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Type of institution"));
    const body = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(body.t).toBe("abc.def");
    expect(body.answers.institution.legal_name).toBe("Prairie Lending");
  });
});

describe("PGI register page", () => {
  it("needs its private link", () => {
    render(<MemoryRouter initialEntries={["/pgi-register"]}><PgiRegister /></MemoryRouter>);
    expect(screen.getByText("This page needs its private link.")).toBeTruthy();
  });
  it("lists the firms with their register date and reason", async () => {
    fetchMock.mockImplementationOnce(() => ok({ ok: true, label: "PGI America", generated_at: "2026-11-29T18:00:00Z", rows: [{
      company_id: "1", company: "Prairie Lending", website: null, city: "Austin", region: "TX", country: "US", registered_at: "2026-11-25T18:00:00Z",
      registered_reason: "clicked a link", listed_at: "2026-11-29T18:00:00Z", first_emailed: "2026-11-24T18:00:00Z", first_opened: null,
      first_clicked: "2026-11-25T18:00:00Z", first_replied: null, first_call: null, first_demo: null, intake_opened: null, intake_sent: null,
      existing_agreement: null, existing_agreement_with: null, stage: "Clicked", people: [] }] }));
    render(<MemoryRouter initialEntries={["/pgi-register?k=abcdefghijklmnopqrstuvwxyz"]}><PgiRegister /></MemoryRouter>);
    await waitFor(() => expect(screen.getByText("Prairie Lending")).toBeTruthy());
    expect(screen.getByText("clicked a link")).toBeTruthy();
    expect(screen.getByText("1 firms · as of", { exact: false })).toBeTruthy();
    // BI_WEBSITE_REGISTER_S51_v1 - the page states Boreal's written registration under section 5.1.
    expect(screen.getByTestId("registration-text").textContent).toContain("registers each firm listed below with PGI America Ltd. as a prospect under section 5.1");
  });
});

describe("partner sign-up from the home page", () => {
  it("links lenders and brokers to the sign-up, passing on who the email was for", async () => {
    const { default: Home } = await import("../pages/Home");
    render(<MemoryRouter initialEntries={["/?t=abc.def"]}><Home /></MemoryRouter>);
    expect(screen.getByRole("link", { name: "Bank or lender? Sign up as a partner" }).getAttribute("href")).toBe("/partner-intake?t=abc.def");
    expect(screen.getByRole("link", { name: "Loan broker? Sign up here" }).getAttribute("href")).toBe("/broker-intake?t=abc.def");
  });
});
