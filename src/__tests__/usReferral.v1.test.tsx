// BI_WEBSITE_US_REFERRAL_v1 - the US referral site: Canada and Quebec visitors are told where to go, owners apply with
// PGicover, and the lender page is the home page.
import { describe, expect, it, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { readFileSync } from "node:fs";
import CountryBanner, { whereFrom } from "../components/CountryBanner";
import ApplyWithPgicover from "../pages/ApplyWithPgicover";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("US referral site", () => {
  it("reads Canada and Quebec from the region answer", () => {
    expect(whereFrom({ region: "other", country: "CA" })).toBe("CA");
    expect(whereFrom({ region: "QC", country: "CA" })).toBe("QC");
    expect(whereFrom({ region: "other", country: "US" })).toBeNull();
    expect(whereFrom(null)).toBeNull();
  });

  it("sends Canadian visitors to the Canadian site", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ region: "other", country: "CA" }) })));
    render(<CountryBanner />);
    const link = await screen.findByRole("link", { name: /visit the Canadian site/ });
    expect(link.getAttribute("href")).toBe("https://pgicover.com");
    expect(screen.getByText(/We noticed you are in Canada/)).toBeTruthy();
  });

  it("tells Quebec visitors it is not available there, and shows nothing in the US", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ region: "QC", country: "CA" }) })));
    render(<CountryBanner />);
    expect(await screen.findByText(/not available in Quebec/)).toBeTruthy();
    cleanup();
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ region: "other", country: "US" }) })));
    render(<CountryBanner />);
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.queryByTestId("country-banner")).toBeNull();
  });

  it("sends business owners to PGicover's application with Boreal's link", () => {
    render(<ApplyWithPgicover />);
    expect(screen.getByTestId("apply-pgicover-link").getAttribute("href")).toBe("https://pgicover.com/boreal");
    expect(screen.getByText(/This offer is void where prohibited\./)).toBeTruthy();
  });

  it("the home page is the US lender page", () => {
    expect(readFileSync("src/App.tsx", "utf8")).toContain('<Route path="/" element={<USLenders />} />');
  });
});
