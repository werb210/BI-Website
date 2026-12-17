// BI_WEBSITE_PGI_KB_v1 - the questions page: answers grouped and searchable, similar answers while typing, asking.
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const h = vi.hoisted(() => ({ calls: [] as any[], owner: false }));
vi.mock("../../api/request", () => ({
  apiRequest: vi.fn(async (path: string, init?: any) => {
    h.calls.push([path, init]);
    if (path === "/api/v1/bi/public/kb") return { answers: [
      { id: "a1", question: "How are claims paid?", answer: "To the guarantor after the insolvency concludes.", category: "claims", answered_on: "2026-12-16T00:00:00Z" },
      { id: "a2", question: "Does it work with SBA 7(a) loans?", answer: "It is a separate contract.", category: "sba", answered_on: null },
    ] };
    return { ok: true, owner: h.owner };
  }),
}));
import Questions, { matching } from "../Questions";

beforeEach(() => { h.calls = []; h.owner = false; });
const page = () => render(<MemoryRouter><Questions /></MemoryRouter>);

describe("questions page", () => {
  it("groups answers by category and filters them by search", async () => {
    page();
    expect(await screen.findByText("Claims and payment")).toBeTruthy();
    expect(screen.getByText("SBA loans")).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText(/Search the answers/), { target: { value: "sba" } });
    expect(screen.queryByText("How are claims paid?")).toBeNull();
    expect(screen.getByText("Does it work with SBA 7(a) loans?")).toBeTruthy();
  });
  it("links the OCC letter and turns web addresses into links", async () => {
    page();
    await screen.findByText("Claims and payment");
    expect(screen.getByTestId("occ-letter").getAttribute("href")).toContain("occ.gov");
    const { linkify } = await import("../Questions");
    const out = linkify("Read it: https://www.occ.gov/x.pdf now");
    expect(out.length).toBe(3);
  });
  it("shows answers that may already cover a question being typed", () => {
    const list = [{ id: "a1", question: "How are claims paid?", answer: "To the guarantor.", category: "claims", answered_on: null }];
    expect(matching(list, "when are claims paid out to the guarantor").map((a) => a.id)).toEqual(["a1"]);
    expect(matching(list, "what about rates")).toEqual([]);
  });
  it("asks the question in a pop-up, then name and email, then sends it", async () => {
    page();
    await screen.findByText("Claims and payment");
    fireEvent.click(screen.getByRole("button", { name: "Do you have questions that are not answered above?" }));
    fireEvent.change(screen.getByLabelText("Your question"), { target: { value: "Can the lender be named on the policy?" } });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(screen.getByText("Where should we send the answer?")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    const alert = (await screen.findByRole("alert")).textContent ?? "";
    expect(alert).toContain("Please add your name.");
    expect(alert).toContain("Please add a valid email address.");
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Pat Lee" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "pat@example.com" } });
    fireEvent.change(screen.getByLabelText("I am"), { target: { value: "bank" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText(/Your question has been sent to PGicover/)).toBeTruthy();
    const sent = h.calls.find(([p]) => p === "/api/v1/bi/public/kb/questions");
    expect(JSON.parse(sent[1].body)).toMatchObject({ question: "Can the lender be named on the policy?", role: "bank", name: "Pat Lee", notify: true });
  });
  it("tells a business owner they can apply at PGicover", async () => {
    h.owner = true;
    page();
    await screen.findByText("Claims and payment");
    fireEvent.click(screen.getByRole("button", { name: "Do you have questions that are not answered above?" }));
    fireEvent.change(screen.getByLabelText("Your question"), { target: { value: "How much would my policy cost me?" } });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Sam Roe" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "sam@example.com" } });
    fireEvent.change(screen.getByLabelText("I am"), { target: { value: "business_owner" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => expect(screen.getByText(/apply directly at/)).toBeTruthy());
  });
});
