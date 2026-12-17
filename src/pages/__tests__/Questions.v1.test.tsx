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
  it("shows answers that may already cover a question being typed", () => {
    const list = [{ id: "a1", question: "How are claims paid?", answer: "To the guarantor.", category: "claims", answered_on: null }];
    expect(matching(list, "when are claims paid out to the guarantor").map((a) => a.id)).toEqual(["a1"]);
    expect(matching(list, "what about rates")).toEqual([]);
  });
  it("needs who is asking, then sends the question", async () => {
    page();
    await screen.findByText("Claims and payment");
    fireEvent.change(screen.getByLabelText("Your question"), { target: { value: "Can the lender be named on the policy?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send question" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Please choose who you are.");
    fireEvent.change(screen.getByLabelText("I am"), { target: { value: "bank" } });
    fireEvent.click(screen.getByRole("button", { name: "Send question" }));
    expect(await screen.findByText("Thank you. Your question has been sent to PGicover.")).toBeTruthy();
    const sent = h.calls.find(([p]) => p === "/api/v1/bi/public/kb/questions");
    expect(JSON.parse(sent[1].body)).toMatchObject({ question: "Can the lender be named on the policy?", role: "bank", notify: false });
  });
  it("tells a business owner PGicover answers them directly", async () => {
    h.owner = true;
    page();
    await screen.findByText("Claims and payment");
    fireEvent.change(screen.getByLabelText("Your question"), { target: { value: "How much would my policy cost me?" } });
    fireEvent.change(screen.getByLabelText("I am"), { target: { value: "business_owner" } });
    fireEvent.click(screen.getByRole("button", { name: "Send question" }));
    await waitFor(() => expect(screen.getByText(/PGicover answers business owners directly/)).toBeTruthy());
  });
});
