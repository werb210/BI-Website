// BI_WEBSITE_CHROME_v99 - Boreal Risk Management header, built to the
// BF-Website Header template. Structurally identical: same 80px row, same
// 1120px container, same type scale, same md: breakpoint, same hover states.
// The brand name and the links are BI's own.
//
// If BF-Website's Header geometry changes, change it here too. The two are
// compared by src/__tests__/chromeParity.v99.test.tsx.
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { sideOfPath } from "../lib/geoGate";
import logoUrl from "../assets/logo-boreal-mountains-white.svg";

// BI_WEBSITE_OWN_APPLICATION_v1 - "Get Started" opens our own application form.
// BI_WEBSITE_US_PARTNERS_v1 (Todd 2026-11-29) - "Visit Boreal Financial" removed; US banks, lenders and brokers get
// their own link.
// BI_WEBSITE_SITE_GEO_v1 (Todd 2026-12-03) - each side has its own menu and never links to the other side. The US side
// offers the lender sign-up instead of the lender login and the Canadian application.
const CA_NAV = [{ to: "/lender/login", label: "Lender Login" }];
const US_NAV = [{ to: "/us-lenders", label: "Banks and lenders" }, { to: "/us-brokers", label: "Loan brokers" }];
import { APPLY_PATH } from "../lib/pgiPartner";

export default function Header() {
  const [open, setOpen] = useState(false);
  const us = sideOfPath(useLocation().pathname) === "US";
  const navItems = us ? US_NAV : CA_NAV;
  const cta = us ? { to: "/us-lender-signup", label: "Lender sign-up" } : { to: APPLY_PATH, label: "Get Started" };

  return (
    <header className="w-full border-b border-white/10 bg-[#0B1320]/95 backdrop-blur">
      {/* Mirrors .container in BF-Website global.css: 1120px, 24px padding.
          env() padding is kept so the iPhone notch does not overlap the
          wordmark on iOS Safari. */}
      <div
        className="mx-auto flex min-h-20 max-w-[1120px] items-center justify-between gap-4 px-6 py-3"
        style={{
          paddingTop: "calc(0.75rem + env(safe-area-inset-top))",
          paddingLeft: "calc(1.5rem + env(safe-area-inset-left))",
          paddingRight: "calc(1.5rem + env(safe-area-inset-right))",
        }}
      >
        <Link to={us ? "/us" : "/"} className="flex min-w-0 items-center gap-3 no-underline sm:gap-4" onClick={() => setOpen(false)}>
          <img src={logoUrl} alt="Boreal Risk Management" className="h-10 w-auto shrink-0 object-contain" />
          <span className="truncate text-base font-semibold tracking-wide text-white sm:text-xl">
            Boreal Risk Management
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm text-white md:flex">
          {navItems.map((item) => (
            <Link key={item.to} to={item.to} className="text-white/80 no-underline hover:text-white">
              {item.label}
            </Link>
          ))}
          {/* BI_WEBSITE_NO_REFERRER_LOGIN_v1 (Todd, 2026-11-19) - referrer login lives on boreal.financial only. */}
          <Link
            to={cta.to}
            className="rounded-full bg-blue-600 px-5 py-2 font-medium text-white no-underline hover:bg-blue-700"
          >
            {cta.label}
          </Link>
        </nav>

        <button
          type="button"
          className="rounded-md p-2 text-white md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "✕" : "☰"}
        </button>
      </div>

      {open ? (
        <div className="flex flex-col gap-3.5 border-t border-white/10 bg-[#0B1320] px-6 pb-5 pt-4 md:hidden">
          {navItems.map((item) => (
            <Link key={item.to} to={item.to} className="py-1.5 text-base text-white/90 no-underline" onClick={() => setOpen(false)}>
              {item.label}
            </Link>
          ))}
          <Link
            to={cta.to}
            className="rounded-full bg-blue-600 px-5 py-2 text-center font-medium text-white no-underline hover:bg-blue-700"
            onClick={() => setOpen(false)}
          >
            {cta.label}
          </Link>
        </div>
      ) : null}
    </header>
  );
}
