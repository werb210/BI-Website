// BI_WEBSITE_SITE_GEO_v1 - who sees which side of boreal.insure.
import { describe, expect, it } from "vitest";
import { decide, deviceCountry, isBot, sideOfPath } from "../lib/geoGate";

const d = (o: Partial<Parameters<typeof decide>[0]>) => decide({ country: null, device: null, review: null, choice: null, bot: false, ...o });

describe("site geo", () => {
  it("pages belong to a side; legal pages to both", () => {
    expect(sideOfPath("/")).toBe("CA");
    expect(sideOfPath("/applications/new")).toBe("CA");
    expect(sideOfPath("/us")).toBe("US");
    expect(sideOfPath("/us-lender-signup")).toBe("US");
    expect(sideOfPath("/user")).toBe("CA");
    expect(sideOfPath("/privacy")).toBe("both");
  });
  it("Canada sees Canada, the US sees the US, elsewhere is told it is not available", () => {
    expect(d({ country: "CA", device: "CA" })).toEqual({ kind: "side", side: "CA" });
    expect(d({ country: "US" })).toEqual({ kind: "side", side: "US" });
    expect(d({ country: "GB" })).toEqual({ kind: "elsewhere" });
  });
  it("a likely VPN gets the choice, and the choice is kept", () => {
    expect(d({ country: "US", device: "CA" })).toEqual({ kind: "choose" });
    expect(d({ country: "NL", device: "US" })).toEqual({ kind: "choose" });
    expect(d({ country: "US", device: "CA", choice: "CA" })).toEqual({ kind: "side", side: "CA" });
    expect(d({ country: null })).toEqual({ kind: "choose" });
  });
  it("review links and search engines see both sides", () => {
    expect(d({ country: "CA", review: "US" })).toEqual({ kind: "all" });
    expect(d({ country: "US", bot: true })).toEqual({ kind: "all" });
    expect(isBot("Mozilla/5.0 (compatible; Googlebot/2.1)")).toBe(true);
    expect(isBot("Mozilla/5.0 (Macintosh) Safari/605.1.15")).toBe(false);
  });
  it("reads the device's country from its time zone or language", () => {
    expect(deviceCountry("America/Edmonton", ["en-US"])).toBe("CA");
    expect(deviceCountry("America/Chicago", ["en-US"])).toBe("US");
    expect(deviceCountry("Europe/London", ["en-GB"])).toBeNull();
  });
});
