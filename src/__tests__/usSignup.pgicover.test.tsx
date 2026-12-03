// BI_WEBSITE_PGICOVER_US_v1 - Craig's notes of 2026-12-03 and Todd's US sign-ups: lenders sign up on a short form,
// brokers join a list, PGicover by name, no income promise, US small print, PGicover's text consent unticked.
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const h = vi.hoisted(() => ({ apiRequest: vi.fn(async () => ({ ok: true })) }));
vi.mock("../api/request", () => ({ apiRequest: h.apiRequest }));
vi.mock("../lib/analytics", () => ({ track: vi.fn() }));

import { USLenderSignup, USBrokerList, US_SMS_CONSENT, US_SMALL_PRINT } from "../pages/USSignup";
import { US_COPY, US_TIMELINE } from "../pages/USLenders";
import { isUsPath } from "../components/Footer";

const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("US sign-ups", () => {
  beforeEach(() => { cleanup(); h.apiRequest.mockClear(); });

  it("the lender sign-up sends a short intake to the register, with text consent only when ticked", async () => {
    render(<MemoryRouter><USLenderSignup /></MemoryRouter>);
    const sms = screen.getByTestId("us-sms-consent").querySelector("input") as HTMLInputElement;
    expect(sms.checked).toBe(false);
    expect(screen.getByText(US_SMS_CONSENT)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Sign up" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(h.apiRequest).not.toHaveBeenCalled();
    fill("Your name", "Pat Lee"); fill("Institution", "First Sample Bank"); fill("Type of institution", "Bank");
    fill("Email", "pat@firstsample.example"); fill("State (head office)", "TX"); fill("Already have a PGI agreement?", "no");
    fireEvent.click(screen.getByText(/may record my institution/).previousSibling as HTMLElement);
    fireEvent.click(screen.getByRole("button", { name: "Sign up" }));
    await waitFor(() => expect(h.apiRequest).toHaveBeenCalledTimes(1));
    const [path, init] = h.apiRequest.mock.calls[0] as unknown as [string, { body: string }];
    expect(path).toBe("/api/v1/bi/public/partner-intake");
    const a = JSON.parse(init.body).answers;
    expect(a).toMatchObject({ kind: "lender", source: "us_lender_signup", institution: { legal_name: "First Sample Bank", type: "Bank", country: "US", regions: "TX" }, existing: { has_agreement: "no" }, consent: true, sms_consent: false });
  });

  it("the broker list only adds the broker to a list", async () => {
    render(<MemoryRouter><USBrokerList /></MemoryRouter>);
    fill("Your name", "Sam Ray"); fill("Email", "sam@firm.example"); fill("Mobile (optional)", "(512) 555-0142");
    fireEvent.click(screen.getByTestId("us-sms-consent").querySelector("input")!);
    fireEvent.click(screen.getByRole("button", { name: "Join the list" }));
    await waitFor(() => expect(h.apiRequest).toHaveBeenCalledTimes(1));
    const [path, init] = h.apiRequest.mock.calls[0] as unknown as [string, { body: string }];
    expect(path).toBe("/api/v1/crm/lead");
    expect(JSON.parse(init.body)).toMatchObject({ source: "us_broker_list", name: "Sam Ray", email: "sam@firm.example", sms_consent: true, sms_consent_text: US_SMS_CONSENT });
    expect(await screen.findByText("You are on the list")).toBeTruthy();
  });

  it("US copy: PGicover, no legal name, no income promise, no partner agreement, no insolvency wording", () => {
    const all = JSON.stringify(US_COPY) + JSON.stringify(US_TIMELINE);
    expect(all).toMatch(/PGicover/);
    expect(all).not.toMatch(/PGI America Ltd|PGI Canada Ltd/);
    expect(all).not.toMatch(/revenue|non-interest income|can earn|partner agreement|receive a fee/i);
    expect(all).not.toMatch(/insolvency event|insolvent/i);
    expect(US_SMALL_PRINT).toMatch(/Available in all 50 States/);
    expect(US_SMALL_PRINT).toMatch(/PGI America Ltd\./);
    expect(US_SMALL_PRINT).not.toMatch(/Canada|Quebec/);
  });

  it("the footer uses the US small print on US pages only", () => {
    for (const p of ["/us", "/us-lenders", "/us-brokers", "/us-lender-signup", "/us-broker-list"]) expect(isUsPath(p)).toBe(true);
    for (const p of ["/", "/applications/new", "/user"]) expect(isUsPath(p)).toBe(false);
  });
});
