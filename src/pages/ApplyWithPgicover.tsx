// BI_WEBSITE_US_REFERRAL_v1 - business owners apply directly with PGicover (sections 2.3 and 9.11 of the agreement:
// the Boreal Platform does not take applications until Boreal US Agency is licensed in the state). Every "Apply"
// link on the site lands here and goes on to PGicover's application with Boreal's link.
import { CANADA_SITE_URL, PGI_DISCLAIMER, PGICOVER_APPLY_URL, VOID_LINE } from "../lib/pgiPartner";
import { track } from "../lib/analytics";

export default function ApplyWithPgicover() {
  return (
    <main className="min-h-screen bg-bf-bg text-white" data-testid="apply-with-pgicover">
      <div className="mx-auto max-w-xl px-5 py-12 text-center sm:py-20">
        <p className="text-sm font-semibold uppercase tracking-widest text-bf-cta">Business owners</p>
        <h1 className="mt-3 text-3xl font-bold leading-tight sm:text-4xl">Apply for Personal Guarantee Insurance with PGicover</h1>
        <p className="mt-4 text-base text-bf-textMuted sm:text-lg">
          Owners apply directly with PGicover, which does its own underwriting. Applications, underwriting and policies are
          handled by PGicover (PGI America Ltd.). US quotes open January 1, 2027, and US policies can start from March 1, 2027.
        </p>
        <a href={PGICOVER_APPLY_URL} className="bf-btn bf-btn--primary mt-8 inline-block" data-testid="apply-pgicover-link" onClick={() => track("apply_pgicover")}>
          Continue to PGicover
        </a>
        <p className="mt-6 text-sm text-bf-textMuted">In Canada? <a href={CANADA_SITE_URL} className="text-white underline">Visit PGicover Canada</a>. Not available in Quebec.</p>
        <p className="mt-10 text-xs text-bf-textMuted">{PGI_DISCLAIMER} {VOID_LINE}</p>
      </div>
    </main>
  );
}
