// BI_WEBSITE_US_AUDIENCE_v2 - the two short United States pages: banks and lenders, and commercial loan brokers.
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { readFileSync } from "node:fs";

const h = vi.hoisted(() => ({ apiRequest: vi.fn(async () => ({ ok: true })) }));
vi.mock("../api/request", () => ({ apiRequest: h.apiRequest }));
vi.mock("../lib/analytics", () => ({ track: vi.fn() }));

import USLenders, { OCC_LETTER_URL, USBrokers, US_COPY, quickContact } from "../pages/USLenders";
import { ROUTES } from "../seo/routeMeta";

const lender = (path = "/us-lenders") => render(<MemoryRouter initialEntries={[path]}><USLenders /></MemoryRouter>);
const broker = (path = "/us-brokers") => render(<MemoryRouter initialEntries={[path]}><USBrokers /></MemoryRouter>);

describe("the United States lender and broker pages", () => {
  beforeEach(() => { cleanup(); h.apiRequest.mockClear(); });

  // BI_WEBSITE_US_REFERRAL_v1 - the OCC wording is PGI America Ltd.'s approved text.
  it("both say only what the OCC letter says, and link to it", () => {
    for (const open of [lender, broker]) {
      cleanup(); open();
      expect(screen.getByText(/In September 2026 the OCC issued Interpretive Letter 1194\. On the facts presented, it concluded that personal guarantee insurance is credit-related insurance/)).toBeTruthy();
      expect(document.body.textContent).not.toMatch(/never a condition|optional product|optional policy/i); // BI_WEBSITE_FOLLOW_OCC_v1
      expect(screen.getByText(/not an SBA product, and it is not endorsed by the SBA/)).toBeTruthy();
      expect(screen.getByRole("link", { name: /Read OCC Interpretive Letter 1194/ }).getAttribute("href")).toBe(OCC_LETTER_URL);
    }
    expect(OCC_LETTER_URL).toMatch(/^https:\/\/www\.occ\.gov\/.*int1194\.pdf$/);
  });

  // BI_WEBSITE_PGI_COMPLIANCE_v1 - introduction only: lenders only make borrowers aware; brokers never sell.
  it("the lender page asks lenders only to make borrowers aware; the broker page says brokers never sell", () => {
    lender();
    expect(screen.getByRole("heading", { name: "The lender's role" })).toBeTruthy();
    expect(screen.getByText(/Makes the option known to borrowers/)).toBeTruthy();
    expect(screen.getAllByText(/Quote, advise on or recommend cover, take applications or handle policies/).length).toBe(1);
    cleanup(); broker();
    expect(screen.getByRole("heading", { name: "Your role" })).toBeTruthy();
    expect(screen.getAllByText(/Directly with PGicover, which does its own underwriting/).length).toBe(1);
  });

  // BI_WEBSITE_US_LENDER_VIDEO_v1 - the lender story sits right under What PGI is, on the lender page only.
  it("shows the lender video under What PGI is, and not on the broker page", () => {
    lender();
    const what = screen.getByRole("heading", { name: "What Personal Guarantee Insurance is" });
    const video = screen.getByTestId("us-lender-video");
    expect(what.compareDocumentPosition(video) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(video.querySelector("source")?.getAttribute("src")).toBe("/video/pgi-lender-story.mp4");
    cleanup(); broker();
    expect(screen.queryByTestId("us-lender-video")).toBeNull();
  });

  // BI_WEBSITE_US_PARTNERS_v1 - partners sign up now: the first button opens the right intake, and the timeline is PGI America's.
  it("leads with Become a partner, opening the partner or broker intake, and shows the 2027 timeline", () => {
    lender();
    const first = screen.getAllByTestId("us-become-partner")[0]!;
    expect(first.getAttribute("href")).toBe("/partner-intake");
    expect(screen.getByText("January 1, 2027")).toBeTruthy();
    expect(screen.getByText("March 1, 2027")).toBeTruthy();
    cleanup(); broker();
    expect(screen.getAllByTestId("us-become-partner")[0]!.getAttribute("href")).toBe("/broker-intake");
  });

  it("each page links to the other and keeps the rep's code", () => {
    lender("/us-lenders?rep=ab12cd");
    expect(screen.getByRole("link", { name: "I am a loan broker" }).getAttribute("href")).toBe("/us-brokers?rep=ab12cd");
    cleanup(); broker();
    expect(screen.getByRole("link", { name: "I work at a bank or lender" }).getAttribute("href")).toBe("/us-lenders");
  });

  // BI_WEBSITE_US_REFERRAL_v1 - the key terms and partnership options are PGI America Ltd.'s own approved wording
  // (December 2026 lender materials); still no underwriter name, no commission and no income claims.
  it("names no underwriter, no commission and no income claims; shows PGI's approved key terms", () => {
    const src = readFileSync("src/pages/USLenders.tsx", "utf8");
    expect(src).not.toMatch(/Markel/);
    expect(src).not.toMatch(/commission|% of premium|referral fee|non-interest income|can earn/i);
    expect(src).toMatch(/PGI America Ltd\./);
    expect(src).not.toMatch(/EBITDA|stronger guarant/i);
    lender();
    expect(screen.getByTestId("us-key-terms").textContent).toMatch(/personal guarantees up to \$5m/);
    expect(JSON.stringify(US_COPY)).not.toMatch(/guarantee[sd]? approval|risk[- ]free/i);
  });

  it("still takes just an email or a mobile for anyone not ready to sign up", async () => {
    expect(quickContact("pat@firstsample.example")).toEqual({ email: "pat@firstsample.example" });
    expect(quickContact(" (512) 555-0142 ")).toEqual({ phone: "(512) 555-0142" });
    expect(quickContact("pat@")).toBeNull();
    expect(quickContact("12")).toBeNull();
    broker("/us-brokers?rep=ab12cd");
    const box = screen.getByLabelText(/email or mobile/);
    fireEvent.click(screen.getByRole("button", { name: "Send me the details" }));
    expect(h.apiRequest).not.toHaveBeenCalled();
    fireEvent.change(box, { target: { value: "pat@firstsample.example" } });
    fireEvent.click(screen.getByRole("button", { name: "Send me the details" }));
    await waitFor(() => expect(h.apiRequest).toHaveBeenCalledTimes(1));
    const [path, init] = h.apiRequest.mock.calls[0] as unknown as [string, { body: string }];
    expect(path).toBe("/api/v1/crm/lead");
    expect(JSON.parse(init.body)).toMatchObject({ source: "us_lenders_quick", audience: "broker", rep: "ab12cd", company: "US broker page (event)", email: "pat@firstsample.example" });
    expect(JSON.parse(init.body).phone).toBeUndefined();
    await screen.findByRole("status");
  });

  it("offers a contact card to save, a number to call and a time to book", () => {
    lender();
    expect(screen.getByRole("link", { name: "Save our contact" }).getAttribute("href")).toBe("/boreal-pgi.vcf");
    const card = readFileSync("public/boreal-pgi.vcf", "utf8");
    expect(card).toMatch(/^BEGIN:VCARD/);
    expect(card).toContain("TEL;TYPE=WORK,VOICE:+18447976700");
    expect(JSON.parse(readFileSync("public/staticwebapp.config.json", "utf8")).mimeTypes[".vcf"]).toBe("text/vcard");
    expect(screen.getByRole("link", { name: /^Call \(844\)/ }).getAttribute("href")).toBe("tel:+18447976700");
    expect(screen.getByRole("link", { name: "Book a call" }).getAttribute("href")).toBe("https://www.boreal.financial/book-pgi");
  });

  it("both pages are kept out of search results for now", () => {
    for (const p of ["/us-lenders", "/us-brokers"]) expect(ROUTES.find((r) => r.path === p)).toMatchObject({ noindex: true, sitemap: false });
  });
});
