// BI_WEBSITE_LINKEDIN_INSIGHT_v1 - LinkedIn's tag loads only after Accept, and the security policy allows it.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { injectInsightTag } from "../lib/linkedinInsight";

describe("LinkedIn Insight Tag", () => {
  it("is loaded from applyConsent only when granted", () => {
    const c = readFileSync("src/lib/consent.ts", "utf8");
    expect(c).toMatch(/if \(granted\) void loadLinkedInInsight\(\)/);
  });
  it("adds LinkedIn's script with the partner ID", () => {
    injectInsightTag("1234567");
    expect((window as any)._linkedin_partner_id).toBe("1234567");
    expect(document.querySelector('script[src*="snap.licdn.com"]')).toBeTruthy();
  });
  it("the security policy lets it run and reach the ID", () => {
    const swa = readFileSync("public/staticwebapp.config.json", "utf8");
    expect(swa).toMatch(/script-src[^;]*https:\/\/snap\.licdn\.com/);
    expect(swa).toMatch(/connect-src[^;]*https:\/\/server\.boreal\.financial/);
  });
  it("the privacy policy names it", () => {
    expect(readFileSync("src/pages/Privacy.tsx", "utf8")).toMatch(/LinkedIn Insight Tag/);
  });
});
