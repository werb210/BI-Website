// BI_WEBSITE_BLOCK_v128_MOBILE_FIRST_AND_LOGO_AND_LEGAL_v1
// Scrolls window to top on every route change. Mounted once in App.tsx.
// BI_WEBSITE_HASH_SCROLL_v1 (Todd 2026-11-30) - a link with #section (the US lender emails go to /us-lenders#how) scrolls to
// that section once the page has drawn it; pages load lazily, so the browser's own jump finds nothing on first load.
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export default function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
      return;
    }
    const id = decodeURIComponent(hash.slice(1));
    let tries = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const go = () => {
      const el = document.getElementById(id);
      if (el) { el.scrollIntoView({ block: "start" }); return; }
      if (++tries < 40) timer = setTimeout(go, 100);
    };
    go();
    return () => { if (timer) clearTimeout(timer); };
  }, [pathname, hash]);
  return null;
}
