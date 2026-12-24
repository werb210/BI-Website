// BI_WEBSITE_OFFICER_REF_LINK_v1
import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import OfficerReferralLink from "../OfficerReferralLink";

describe("officer referral link", () => {
  it("shows the link and draws the QR code on request", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ code: "loabcd2345", url: "https://www.boreal.insure/?ref=loabcd2345" }) })));
    render(<OfficerReferralLink token="t" />);
    expect(await screen.findByText("https://www.boreal.insure/?ref=loabcd2345")).toBeTruthy();
    fireEvent.click(screen.getByText("Show QR code"));
    expect(screen.getByLabelText("QR code for your referral link")).toBeTruthy();
  });
  it("shows nothing when the officer has no link", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, json: async () => ({}) })));
    const { container } = render(<OfficerReferralLink token="t" />);
    await new Promise((r) => setTimeout(r, 0));
    expect(container.innerHTML).toBe("");
  });
});
