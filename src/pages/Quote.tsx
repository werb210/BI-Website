// BI_WEBSITE_BLOCK_v95_LAUNCH_UX_v1 — 3-step centered quote wizard with live premium calc.
// BI_WEBSITE_BLOCK_v121_BRAND_RATE_AND_LEASE_v1 — secured-only, step 3 toggle removed.
// BI_WEBSITE_QUOTE_MONTHLY_2_6_v2 - rate 2.6%, MONTHLY figure only.
// Monthly is the annual premium divided by 12; the annual number is deliberately
// not shown. The carrier underwrites and can come in lower, so every surface
// states plainly that this is a non-binding estimate, not a quote.
import { money, useMarket } from "../lib/market";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const MIN_LOAN = 10_000;
const MONTHS_PER_YEAR = 12;

function StepLabel({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-action-600 text-sm font-bold text-white">
        {n}
      </span>
      <h2 className="text-lg font-semibold text-white md:text-xl">{children}</h2>
    </div>
  );
}

export default function Quote() {
  const nav = useNavigate();
  // BI_WEBSITE_US_FIRST_SITE_v1 - currency, rate, largest amount and largest covered share follow the visitor's market.
  const { terms } = useMarket();
  // The debt may be larger than the most cover available: the cover is capped, not the debt.
  const MAX_LOAN = Math.min(terms.loanMax, terms.limit), MAX_COVER = terms.limit, RATE = terms.rate, MAX_PCT = Math.round(terms.share * 100);
  const fmtCurrency = (n: number) => money(terms, n);
  const fmtMonthly = (n: number) => money(terms, n, true);
  const [loan, setLoan] = useState(terms.quoteDefaultLoan);
  const [coveragePct, setCoveragePct] = useState(0.5);

  const coverageAmount = useMemo(
    () => Math.min(MAX_COVER, Math.round(Math.min(Math.max(loan, 0), MAX_LOAN) * coveragePct)),
    [loan, coveragePct, MAX_LOAN, MAX_COVER]
  );
  const annualPremium = useMemo(
    () => Math.round(coverageAmount * RATE),
    [coverageAmount, RATE]
  );
  const monthlyPremium = useMemo(
    () => annualPremium / MONTHS_PER_YEAR,
    [annualPremium]
  );

  function applyNow() {
    sessionStorage.setItem(
      "bi.quote",
      // annualPremium stays in the payload: /applications/new and everything
      // downstream already reads that field. monthlyPremium is added, not swapped.
      JSON.stringify({ loan, coveragePct, type: "secured", coverageAmount, annualPremium, monthlyPremium })
    );
    nav("/applications/new");
  }

  // Switching country keeps the numbers inside that country's limits.
  useEffect(() => {
    setLoan((n) => Math.min(n, MAX_LOAN));
    setCoveragePct((p) => Math.min(p, MAX_PCT / 100));
  }, [MAX_LOAN, MAX_PCT]);

  const canApply = loan >= MIN_LOAN && coveragePct > 0;

  return (
    <main className="min-h-screen bg-bf-bg text-slate-200">
      <section className="mx-auto w-full max-w-2xl px-5 py-12 md:px-8 md:py-16">
        <header className="mb-10 text-center">
          <h1 className="text-3xl font-bold text-white md:text-4xl">Get your PGI quote</h1>
          <p className="mt-3 text-base text-slate-400 md:text-lg">
            Two quick questions. Estimated monthly cost in seconds.
          </p>
        </header>

        <div className="space-y-8 rounded-2xl border border-white/10 bg-bf-surface p-6 md:p-8">
          <div>
            <StepLabel n={1}>How much is your debt to cover with PGI?</StepLabel>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">$</span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={loan ? loan.toLocaleString("en-US") : ""}
                onChange={(e) =>
                  setLoan(Math.min(Number(e.target.value.replace(/[^0-9]/g, "") || 0), MAX_LOAN))
                }
                className="w-full rounded-lg border border-white/15 bg-bf-bg px-9 py-3 text-lg text-white outline-none transition focus:border-blue-500"
                placeholder="500,000"
                aria-label="Debt amount"
              />
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Minimum {fmtCurrency(MIN_LOAN)} · Maximum {fmtCurrency(MAX_LOAN)}
            </p>
          </div>

          <div>
            <StepLabel n={2}>Select the percentage of coverage</StepLabel>
            <div className="flex items-center justify-between text-sm text-slate-300">
              <span>Coverage</span>
              <span className="text-lg font-semibold text-white">{Math.round(coveragePct * 100)}%</span>
            </div>
            <input
              type="range"
              min={5}
              max={MAX_PCT}
              step={5}
              value={Math.round(coveragePct * 100)}
              onChange={(e) => setCoveragePct(Number(e.target.value) / 100)}
              className="mt-2 w-full accent-blue-600"
              aria-label="Coverage percentage"
            />
            <div className="mt-1 flex justify-between text-xs text-slate-400">
              <span>5%</span>
              <span>Max {MAX_PCT}%</span>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Estimate based on {+(RATE * 100).toFixed(2)}% of the covered amount per year.
              {coverageAmount >= MAX_COVER ? ` The most cover available is ${fmtCurrency(MAX_COVER)}, so this estimate is for ${fmtCurrency(MAX_COVER)} of cover.` : ""}
            </p>
          </div>

          <div className="rounded-xl border border-blue-500/30 bg-action-600/10 p-5 text-center">
            <p className="text-sm text-slate-300">
              To cover{" "}
              <span className="font-semibold text-white">{Math.round(coveragePct * 100)}%</span> of
              the debt amount{" "}
              <span className="font-semibold text-white">{fmtCurrency(loan)}</span> would have
              an estimated monthly cost of
            </p>
            <p className="mt-3 text-3xl font-bold text-white md:text-4xl">
              {fmtMonthly(monthlyPremium)}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              This is an estimate only and is not a binding quote. The final premium is
              set by the carrier after underwriting and may be lower.
            </p>
          </div>

          <button
            type="button"
            onClick={applyNow}
            disabled={!canApply}
            className="w-full rounded-full bg-action-600 px-6 py-4 text-base font-semibold text-white transition hover:bg-action-700 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
          >
            Get Started
          </button>
        </div>
      </section>
    </main>
  );
}
