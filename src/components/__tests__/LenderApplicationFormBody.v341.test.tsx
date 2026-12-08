import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";

const bodySrc = fs.readFileSync(path.resolve(__dirname, "../LenderApplicationFormBody.tsx"), "utf8");
const demoSrc = fs.readFileSync(path.resolve(__dirname, "../../pages/LenderApplicationDemo.tsx"), "utf8");
const newSrc = fs.readFileSync(path.resolve(__dirname, "../../pages/LenderApplicationNew.tsx"), "utf8");

describe("v341 — single source of truth for the lender form body", () => {
  it("LenderApplicationFormBody exists and exports the shared body", () => {
    expect(bodySrc).toMatch(/export function LenderApplicationFormBody/);
  });
  it("LenderApplicationNew renders <LenderApplicationFormBody />", () => {
    expect(newSrc).toMatch(/<LenderApplicationFormBody\b/);
  });
  it("LenderApplicationDemo renders <LenderApplicationFormBody />", () => {
    expect(demoSrc).toMatch(/<LenderApplicationFormBody\b/);
  });
});

describe("v341 — LenderApplicationDemo's old OUT-OF-SCHEMA sections are gone", () => {
  it("no Risk section with the 10 boolean dropdowns", () => {
    expect(demoSrc).not.toMatch(/Bankruptcy history\?/);
    expect(demoSrc).not.toMatch(/Insolvency history\?/);
    expect(demoSrc).not.toMatch(/Judgment history\?/);
    expect(demoSrc).not.toMatch(/payables threatening collection/);
    expect(demoSrc).not.toMatch(/upcoming adverse events/);
    expect(demoSrc).not.toMatch(/Personal investigations/);
    expect(demoSrc).not.toMatch(/Business investigations/);
    expect(demoSrc).not.toMatch(/Property insurance in force/);
    expect(demoSrc).not.toMatch(/Personal judgments outstanding/);
    expect(demoSrc).not.toMatch(/Business judgments outstanding/);
  });
  it("no Financials section with the 6 currency inputs", () => {
    expect(demoSrc).not.toMatch(/Monthly debt service/);
    expect(demoSrc).not.toMatch(/Collateral value/);
    expect(demoSrc).not.toMatch(/Enterprise value/);
    expect(demoSrc).not.toMatch(/Annual revenue/);
  });
});

describe("v341 — LenderApplicationDemo demo session safety", () => {
  it("writes bi.real_token_backup on mount BEFORE demo session fetch", () => {
    const backupIdx = demoSrc.indexOf("bi.real_token_backup");
    const fetchIdx = demoSrc.indexOf("/api/v1/lender/demo/session");
    expect(backupIdx).toBeGreaterThan(-1);
    expect(fetchIdx).toBeGreaterThan(-1);
    expect(backupIdx).toBeLessThan(fetchIdx);
  });
  it("uses demoLenderForm as initial state", () => {
    expect(demoSrc).toMatch(/useState<LenderFormState>\(demoLenderForm\)/);
  });
  it("Reset button restores demoLenderForm", () => {
    expect(demoSrc).toMatch(/setF\(demoLenderForm\)/);
  });
});

describe("BI_WEBSITE_LENDER_QUICK_FORM_v1 — the shared body asks the Get Started questions, worded for the bank", () => {
  it("has the four Get Started steps in order", () => {
    const order = ["1. Amounts", "2. Business", "3. Guarantor", "4. Loan documents"].map((h) => bodySrc.indexOf(h));
    expect(order.every((i) => i > -1)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
  it("asks every Get Started question", () => {
    for (const q of ["Personal guarantee amount", "legal name of the business", "business operating address", "NAICS code", "start generating revenue", "purpose of the loan", "signed the personal guarantee", "other guarantors", "fixed or variable"]) {
      expect(bodySrc).toContain(q);
    }
  });
  it("never addresses the borrower as \"you\" and drops the old carrier declarations", () => {
    expect(bodySrc).not.toMatch(/Have you ever|Do you currently|Are you aware|What is your/);
    expect(bodySrc).not.toMatch(/section_1_a|Government ID|Guarantor DOB|Add co-guarantor/);
  });
});
