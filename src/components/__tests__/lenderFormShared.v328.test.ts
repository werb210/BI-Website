// BI_WEBSITE_LENDER_QUICK_FORM_v1 - the lender form asks what the "Get Started" application asks.
import { describe, it, expect } from "vitest";
import { blankLenderForm, buildLenderSubmitBody, demoLenderForm, DOC_SLOTS, lenderFormProblems, PROVINCES_NO_QC, toE164 } from "../lenderFormShared";
import { COVER_SHARE, GUARANTEE_MAX, LOAN_MAX, LOAN_MIN } from "../../pages/QuickApply";

describe("lender form = Get Started questions", () => {
  it("the demo file is complete and the blank form is not", () => {
    expect(lenderFormProblems(demoLenderForm)).toEqual([]);
    expect(lenderFormProblems(blankLenderForm).length).toBeGreaterThan(10);
  });
  it("uses Get Started's limits: guarantee capped at the loan and at the maximum", () => {
    expect(lenderFormProblems({ ...demoLenderForm, loan_amount: String(LOAN_MAX + 1) })).toContain(`loan amount between $${LOAN_MIN.toLocaleString("en-US")} and $${LOAN_MAX.toLocaleString("en-US")}`);
    expect(lenderFormProblems({ ...demoLenderForm, guarantee_amount: String(GUARANTEE_MAX + 10_000) }).some((p) => p.startsWith("personal guarantee between"))).toBe(true);
    expect(lenderFormProblems({ ...demoLenderForm, loan_amount: "100000", guarantee_amount: "200000" }).some((p) => p.startsWith("personal guarantee between"))).toBe(true);
    expect(COVER_SHARE).toBeGreaterThan(0);
  });
  it("refuses a Quebec business on a Canadian file", () => {
    expect(lenderFormProblems({ ...demoLenderForm, country: "CA", business_address: "1 Rue Peel, Montréal, QC H3C 0A1" })).toContain("a business outside Quebec");
  });
  it("sends the quick form shape with the guarantor's phone in E.164 and no lender name", () => {
    const body = buildLenderSubmitBody(demoLenderForm) as Record<string, unknown>;
    expect(body.form).toBe("pgi_quick_v1");
    expect(body).toMatchObject({ loan_amount: 2_000_000, guarantee_amount: 1_000_000, loan_type: "secured", country: "US", naics_code: "236220", revenue_start: "2019-03", pg_signed: false, other_guarantors: false, rate_type: "fixed", guarantor_phone: "+15125550142" });
    expect(body).not.toHaveProperty("declarations");
    expect(body).not.toHaveProperty("lender_name");
    expect(toE164("512-555-0142")).toBe("+15125550142");
  });
  it("keeps the five loan documents and leaves Quebec out of the province list", () => {
    expect(DOC_SLOTS.map((d) => d.key)).toEqual(["loan_agreement", "profit_loss", "balance_sheet", "ar_aging", "ap_aging"]);
    expect(PROVINCES_NO_QC.map((p) => p.value)).not.toContain("QC");
  });
});
