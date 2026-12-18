// BI_WEBSITE_BLOCK_v340_LENDER_API_DOCS_V2_v1
import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";

const src = fs.readFileSync(path.resolve(__dirname, "../LenderApiDocs.tsx"), "utf8");

describe("LenderApiDocs v340 — v2 carrier-aligned content", () => {
  // BI_WEBSITE_LENDER_QUICK_FORM_v1 - the API docs show the same questions as the online application.
  it("page heading says the API asks the same questions as the online application", () => {
    expect(src).toMatch(/Same questions as the online application/);
  });

  it("includes the eligibility rules at the top", () => {
    expect(src).toMatch(/Eligibility rules/);
    expect(src).toMatch(/\$50,000/);
    expect(src).toMatch(/\$5,000,000/);
    expect(src).toMatch(/\$1,000,000/);
    expect(src).toMatch(/80% of the personal guarantee/);
    expect(src).toMatch(/Quebec are not eligible/);
  });

  it("sample body is the quick form shape", () => {
    for (const k of ["form", "loan_amount", "guarantee_amount", "loan_type", "country", "company_name", "business_address", "naics_code", "revenue_start", "loan_purpose", "pg_signed", "other_guarantors", "rate_type", "guarantor_name", "guarantor_email", "guarantor_phone"]) {
      expect(src).toContain(`"${k}"`);
    }
    expect(src).toMatch(/"form": "pgi_quick_v1"/);
    expect(src).not.toMatch(/"declarations":\s*\{/);
  });

  it("doc upload sample uses the 5 required doc_types", () => {
    expect(src).toMatch(/loan_agreement/);
    expect(src).toMatch(/profit_loss/);
    expect(src).toMatch(/balance_sheet/);
    expect(src).toMatch(/ar_aging/);
    expect(src).toMatch(/ap_aging/);
  });

  it("doc upload section mentions size + MIME constraints", () => {
    expect(src).toMatch(/5 MB max per file/);
    expect(src).toMatch(/PDF\/DOCX\/XLS\/XLSX\/CSV\/MD/);
  });

  it("v1 stale fields are NOT in the sample body", () => {
    // The OLD v1 booleans must not appear as top-level keys.
    expect(src).not.toMatch(/"bankruptcy_history":\s*false/);
    expect(src).not.toMatch(/"insolvency_history":\s*false/);
    expect(src).not.toMatch(/"judgment_history":\s*false/);
    // The OLD flat top-level required fields must not appear at the top level.
    expect(src).not.toMatch(/^ {2}"annual_revenue":/m);
  });

  it("status enum uses canonical v351 stages", () => {
    expect(src).toMatch(/policy_issued/);
    expect(src).toMatch(/under_review/);
    expect(src).toMatch(/information_required/);
    expect(src).not.toMatch(/new_application/);
    expect(src).not.toMatch(/sent_to_pgi/);
  });

  it("explains how to move from the earlier nested shape", () => {
    expect(src).toMatch(/Moving from the earlier shape/);
    expect(src).toMatch(/guarantee_amount/);
  });

  it("offers all 3 language samples (curl, node, python)", () => {
    expect(src).toMatch(/cURL/);
    expect(src).toMatch(/Node\.js/);
    expect(src).toMatch(/Python/);
  });
});
