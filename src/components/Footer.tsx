// BI_WEBSITE_CHROME_v100 - Boreal Risk Management footer, built to the
// BF-Website footer.tsx template. Structurally identical: same background,
// divider, 1200px container, grid, gap, type scale and padding. BI's own
// links, brand and compliance copy.
//
// The compliance paragraphs below are regulatory text. Do not reword them to
// fit a layout. If BF-Website's footer geometry changes, change it here too -
// the two are compared by src/__tests__/chromeParity.v100.test.tsx.
import { Link, useLocation } from "react-router-dom";
import { APPLY_PATH, BOREAL_ROLE, PGI_DISCLAIMER, VOID_LINE } from "../lib/pgiPartner"; // BI_WEBSITE_US_REFERRAL_v1
import logoUrl from "../assets/logo-boreal-mountains-white.svg";
import { OPERATOR_NAME, OPERATOR_PHONE_DISPLAY, OPERATOR_PHONE_HREF } from "../lib/operator";

const SUPPORT_EMAIL = "info@boreal.financial";
// BI_WEBSITE_MAIN_LINE_866_v1 - Boreal Risk Management has its own toll-free line.
// BI_WEBSITE_BLOCK_v789_AUDIT_ROUND2 [141] - shown as (844) 797-6700, from src/lib/operator.ts.
const PHONE_DISPLAY = OPERATOR_PHONE_DISPLAY;
const PHONE_HREF = OPERATOR_PHONE_HREF;

// BI_WEBSITE_LENDER_QUICK_FORM_v1 (Todd 2026-12-08) - the signed-in lender area (/lender/...), where lenders see the
// application and the demo, presents Personal Guarantee Insurance as Boreal Risk Management's own program: no
// referral-partner lines there. The public pages keep the disclosures below unchanged.
export function isLenderArea(pathname: string): boolean {
  return /^\/lender(\/|$)/.test(pathname);
}

export default function Footer() {
  const { pathname } = useLocation();
  void isLenderArea(pathname); // BI_WEBSITE_US_REFERRAL_v1 - the lender area now shows the same disclosures
  return (
    <footer className="bg-[#0a1120] border-t border-[#1c2538] text-white/80 px-6 py-8">
      <div className="max-w-[1200px] mx-auto">
        <div className="grid gap-8 mb-6" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
          <div>
            <div className="flex items-center gap-3 mb-3">
              <img src={logoUrl} alt="" className="h-8 w-auto" />
              <span className="font-semibold text-white">Boreal Risk Management</span>
            </div>
            <p className="text-sm leading-relaxed text-white/75">
              {/* BI_WEBSITE_US_REFERRAL_v1 - the same referral wording everywhere, the lender area included */}
              Working with PGicover to introduce Personal Guarantee Insurance to US lenders and brokers.
            </p>
          </div>
          <div>
            <div className="font-semibold text-white mb-3">Explore</div>
            <ul className="list-none p-0 m-0 text-sm leading-loose">
              <li><Link reloadDocument to={APPLY_PATH} className="text-white/75 no-underline">Business owners: apply with PGicover</Link></li>
              <li><Link to="/contact" className="text-white/75 no-underline">Contact us</Link></li>
              <li><Link to="/us-lenders" className="text-white/75 no-underline">US banks and lenders</Link></li>
              <li><Link to="/us-brokers" className="text-white/75 no-underline">US loan brokers</Link></li>
              <li><Link to="/questions" className="text-white/75 no-underline">PGI questions and answers</Link></li>
            </ul>
          </div>
          <div>
            <div className="font-semibold text-white mb-3">Sign In</div>
            <ul className="list-none p-0 m-0 text-sm leading-loose">
              <li><Link to="/lender/login" className="text-white/75 no-underline">Lender Login</Link></li>
            </ul>
          </div>
          <div>
            <div className="font-semibold text-white mb-3">Contact</div>
            <a href={PHONE_HREF} className="block text-white/75 no-underline text-sm">
              {PHONE_DISPLAY}
            </a>
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-white/75 no-underline text-sm">
              {SUPPORT_EMAIL}
            </a>
            <div className="mt-1 text-sm text-white/75">
              Mon-Fri 10am-8pm ET (8am-6pm MT)
            </div>
          </div>
        </div>

        {/* BI_WEBSITE_US_REFERRAL_v1 (2026-12-10) - disclosures under the Marketing and Distribution Agreement with PGI
            America Ltd.: Boreal is a referral source until Boreal US Agency is licensed in a state (sections 2.3, 9.11), and
            all marketing carries "This offer is void where prohibited." (section 3.3). Regulatory text; do not reword it
            to fit a layout. Shown on every page, the lender area included. */}
        <p className="text-xs leading-relaxed text-white/75 mt-6 mb-2" data-testid="footer-role">
          {BOREAL_ROLE} Boreal Risk Management, a trade name of 2630108 Alberta Ltd., is not a licensed insurance producer,
          broker, agent or insurer and does not quote, underwrite, sell, negotiate or bind insurance.
        </p>
        <p className="text-xs leading-relaxed text-white/75 mb-2">
          Personal Guarantee Insurance does not pay the whole loan, and it does not prevent default or business failure.
          {" "}{PGI_DISCLAIMER}
        </p>
        <p className="text-xs leading-relaxed text-white/75 mb-4" data-testid="footer-void">
          <strong className="text-white/70">{VOID_LINE}</strong> Available in the United States from PGicover&apos;s launch
          dates. Not available in Quebec. Questions about a policy, coverage or a claim go to PGicover. Questions about
          Boreal Risk Management: <a href={`mailto:${SUPPORT_EMAIL}`} className="text-white/75">{SUPPORT_EMAIL}</a>.
        </p>
        <div className="border-t border-[#1c2538] pt-4 flex justify-between text-xs text-white/75">
          <div className="flex gap-4">
            <Link to="/privacy" className="text-inherit no-underline">Privacy Policy</Link>
            <Link to="/terms" className="text-inherit no-underline">Terms of Service</Link>
          </div>
          <div>(c) {new Date().getFullYear()} {OPERATOR_NAME}</div>
        </div>
      </div>
    </footer>
  );
}
