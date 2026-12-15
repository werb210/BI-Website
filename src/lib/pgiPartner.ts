// BI_WEBSITE_PGI_COMPLIANCE_v1 (2026-11-19) - after PGI Canada Ltd.'s written notice. Boreal Risk Management is an
// unlicensed referral partner: it introduces Canadian business owners to PGI Canada Ltd., the licensed broker, and
// publishes no program parameters of its own. Every product statement on the site must come from here, and only
// what PGI has authorized may be added. Do not add rates, eligibility rules, coverage shares, limits, insurer names,
// claims handling or US availability without PGI's written approval.
export const PGI_BROKER = "PGI Canada Ltd.";
// BI_WEBSITE_OWN_APPLICATION_v1 (2026-11-20) - Todd: applicants use our own application form, not PGI's site, and the
// site does not send visitors to the carrier for program or claims information.
/** Our own application form. */
export const APPLY_PATH = "/applications/new";
/** The only rate statement authorized for Canada. */
export const PGI_RATE_LINE = "Rates start as low as 1.8% of the limit of insurance.";

// BI_WEBSITE_US_REFERRAL_v1 (Todd 2026-12-10) - the Marketing and Distribution Agreement with PGI America Ltd. is
// signed. Until Boreal US Agency is licensed in a state, Boreal is a referral source there (sections 2.3 and 9.11):
// it introduces the program to US lenders and brokers, and business owners apply directly with PGicover through
// Boreal's link. Program wording on the site comes from PGI America Ltd.'s own lender materials (December 2026),
// which PGI approved. Every page carries the disclaimer and "This offer is void where prohibited." (section 3.3).
export const PGI_US = "PGI America Ltd.";
export const PGICOVER = "PGicover";
/** Where US business owners apply: PGicover's application, with Boreal's tracking. */
export const PGICOVER_APPLY_URL = "https://pgicover.com/boreal";
/** Where Canadian visitors go (Canada is PGI Canada Ltd.'s program). */
export const CANADA_SITE_URL = "https://pgicover.com";
export const PGI_DISCLAIMER = "PGicover is a brand of PGI America Ltd. For discussion only; not an offer of insurance. Cover is subject to the policy wording and underwriting.";
export const VOID_LINE = "This offer is void where prohibited.";
export const BOREAL_ROLE = "Boreal Risk Management is PGicover's US and Canada Business Development Partner, introducing Personal Guarantee Insurance from PGicover to lenders and brokers and supporting them through onboarding. Applications, underwriting and policies are handled by PGicover. Lenders and brokers are appointed directly by PGicover (PGI America Ltd.).";
/** Key terms, as PGI America Ltd.'s lender one-pager states them. */
export const US_KEY_TERMS: Array<[string, string]> = [
  ["Loans", "SBA 7(a) and 504, and conventional term, line, equipment, acquisition and commercial real estate loans with a personal guarantee"],
  ["Limit", "personal guarantees up to $5m"],
  ["Covered share", "up to 90% on secured loans, up to 70% on unsecured loans"],
  ["Deductible", "from 10%, shown in the policy schedule"],
  ["Insurer", "rated A (Excellent) by AM Best"],
  ["Claims-made", "cover needs an active policy and timely reporting"],
  ["Who is paid", "the insurer pays the named insured, the owner who signed"],
  ["Availability", "all 50 states"],
];
