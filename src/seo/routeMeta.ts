// BI_WEBSITE_BLOCK_v789_AUDIT_ROUND2 [140][146]
// One list of the site's routes and their head tags. It drives:
//   - the tags applied on every client-side navigation (src/seo/RouteMeta.tsx)
//   - dist/sitemap.xml and the dist/<route>/index.html files written after
//     the build (seoBuildPlugin in vite.config.ts)
// It is imported by vite.config.ts, so it must stay free of React and of
// anything browser-only.
export const SITE_ORIGIN = "https://boreal.insure";
export const SITE_NAME = "Boreal Risk Management";
export const OG_IMAGE = `${SITE_ORIGIN}/og.png`;

export type RouteEntry = {
  path: string;
  title: string;
  description: string;
  // Listed in sitemap.xml. Every sitemap route is indexable.
  sitemap: boolean;
  noindex?: boolean;
};

// BI_WEBSITE_PGI_COMPLIANCE_v1 - no program details: Boreal is a referral partner of PGI Canada Ltd.
const DEFAULT_DESCRIPTION =
  "Boreal Risk Management introduces Canadian business owners to PGI Canada Ltd., the licensed broker for Personal Guarantee Insurance.";
const WITHDRAWN = "This page has moved. Personal Guarantee Insurance details come from PGI Canada Ltd.";

// Every App.tsx route without a URL parameter. src/__tests__/seo.v789.test.ts
// fails if App.tsx gains a route this list does not cover.
export const ROUTES: RouteEntry[] = [
  { path: "/", title: `${SITE_NAME} - A referral partner of PGI Canada Ltd.`, description: DEFAULT_DESCRIPTION, sitemap: true },
  { path: "/quote", title: `Get a PGI Quote | ${SITE_NAME}`, description: WITHDRAWN, sitemap: false, noindex: true },
  { path: "/what-is-pgi", title: `What is Personal Guarantee Insurance? | ${SITE_NAME}`, description: WITHDRAWN, sitemap: false, noindex: true },
  { path: "/how-it-works", title: `How PGI Works | ${SITE_NAME}`, description: WITHDRAWN, sitemap: false, noindex: true },
  { path: "/coverage", title: `Coverage | ${SITE_NAME}`, description: WITHDRAWN, sitemap: false, noindex: true },
  { path: "/why-it-matters", title: `Why PGI Matters | ${SITE_NAME}`, description: WITHDRAWN, sitemap: false, noindex: true },
  { path: "/us-lenders", title: `Personal Guarantee Insurance for US Banks and Lenders | ${SITE_NAME}`, description: "For United States banks and lenders: Personal Guarantee Insurance will be arranged by PGI America Ltd. and is not yet available.", sitemap: false, noindex: true },
  { path: "/lenders", title: `Personal Guarantee Insurance for US Banks and Lenders | ${SITE_NAME}`, description: "For United States banks and lenders: Personal Guarantee Insurance will be arranged by PGI America Ltd. and is not yet available.", sitemap: false, noindex: true },
  { path: "/questions", title: `Personal Guarantee Insurance questions and answers | ${SITE_NAME}`, description: "US banks, lenders and brokers: answers from PGicover about Personal Guarantee Insurance, and a place to ask your own question.", sitemap: true }, // BI_WEBSITE_PGI_KB_v1
  { path: "/partner-intake", title: `Partner intake for banks and lenders | ${SITE_NAME}`, description: "Banks and lenders: tell us about your institution so we can set you up to make borrowers aware of Personal Guarantee Insurance.", sitemap: false, noindex: true },
  { path: "/broker-intake", title: `Broker intake | ${SITE_NAME}`, description: "Commercial loan brokers: tell us about your firm so we can set you up to let clients know a personal guarantee can be insured.", sitemap: false, noindex: true },
  { path: "/pgi-register", title: `PGI register | ${SITE_NAME}`, description: "Read-only register.", sitemap: false, noindex: true },
  { path: "/rep", title: `Your contact page | ${SITE_NAME}`, description: "Sign in to your Boreal contact page.", sitemap: false, noindex: true }, // BI_WEBSITE_REP_CODE_LOGIN_v1
  { path: "/ca", title: `${SITE_NAME} - Personal Guarantee Insurance for Canadian Business Owners`, description: WITHDRAWN, sitemap: false, noindex: true },
  { path: "/usa", title: `${SITE_NAME} - Personal Guarantee Insurance for United States Business Owners`, description: WITHDRAWN, sitemap: false, noindex: true },
  { path: "/us", title: `Personal Guarantee Insurance for US Lenders and Brokers | ${SITE_NAME}`, description: "Personal Guarantee Insurance in the United States will be arranged by PGI America Ltd. and is not yet available.", sitemap: false, noindex: true },
  { path: "/us-brokers", title: `Personal Guarantee Insurance for US Commercial Loan Brokers | ${SITE_NAME}`, description: "For United States commercial loan brokers: Personal Guarantee Insurance will be arranged by PGI America Ltd. and is not yet available.", sitemap: false, noindex: true },
  { path: "/brokers", title: `Personal Guarantee Insurance for US Commercial Loan Brokers | ${SITE_NAME}`, description: "For United States commercial loan brokers: Personal Guarantee Insurance will be arranged by PGI America Ltd. and is not yet available.", sitemap: false, noindex: true },
  { path: "/sba", title: `The Personal Guarantee on an SBA Loan | ${SITE_NAME}`, description: WITHDRAWN, sitemap: false, noindex: true },
  { path: "/csbfp", title: `The Personal Guarantee on a CSBFP Loan | ${SITE_NAME}`, description: WITHDRAWN, sitemap: false, noindex: true },
  { path: "/resources", title: `Knowledge Center | ${SITE_NAME}`, description: WITHDRAWN, sitemap: false, noindex: true },
  { path: "/faq", title: `Frequently Asked Questions | ${SITE_NAME}`, description: WITHDRAWN, sitemap: false, noindex: true },
  { path: "/contact", title: `Contact Us | ${SITE_NAME}`, description: "Talk to Boreal Risk Management about Personal Guarantee Insurance. Call (844) 797-6700 or send us a message.", sitemap: true },
  { path: "/privacy", title: `Privacy Policy | ${SITE_NAME}`, description: "How 2630108 Alberta Ltd. (Boreal Risk Management) collects, uses and protects personal information, including cookies.", sitemap: true },
  { path: "/terms", title: `Terms of Service | ${SITE_NAME}`, description: "The terms that govern your use of boreal.insure.", sitemap: true },
  { path: "/delete-account", title: `Delete Your Account | ${SITE_NAME}`, description: "How to delete your Boreal Risk account and the personal information attached to it.", sitemap: true },
  { path: "/intro", title: `Protect Your Personal Assets | ${SITE_NAME}`, description: WITHDRAWN, sitemap: false, noindex: true },
  { path: "/applications/new", title: `Get Started | ${SITE_NAME}`, description: "Start your Personal Guarantee Insurance application.", sitemap: false, noindex: true },
  { path: "/applications/new/country", title: `Get Started | ${SITE_NAME}`, description: "Start your Personal Guarantee Insurance application.", sitemap: false, noindex: true },
  { path: "/applications/new/score", title: `Your Application | ${SITE_NAME}`, description: "Start your Personal Guarantee Insurance application.", sitemap: false, noindex: true },
  { path: "/application", title: `Get Started | ${SITE_NAME}`, description: "Start your Personal Guarantee Insurance application.", sitemap: false, noindex: true },
  { path: "/login", title: `Sign In | ${SITE_NAME}`, description: "Sign in to continue your application.", sitemap: false, noindex: true },
  { path: "/referral", title: SITE_NAME, description: DEFAULT_DESCRIPTION, sitemap: false, noindex: true },
  { path: "/lender/api", title: `Lender API | ${SITE_NAME}`, description: "Submit Personal Guarantee Insurance applications from your lending platform.", sitemap: false, noindex: true },
  { path: "/lender/sandbox", title: `Lender Sandbox | ${SITE_NAME}`, description: "Test the Boreal lender API.", sitemap: false, noindex: true },
  { path: "/lender/demo", title: `Lender Demo | ${SITE_NAME}`, description: "Lender portal demo.", sitemap: false, noindex: true },
  { path: "/lender/login", title: `Lender Login | ${SITE_NAME}`, description: "Sign in to the Boreal lender portal.", sitemap: false, noindex: true },
  { path: "/lender/portal", title: `Lender Portal | ${SITE_NAME}`, description: "Boreal lender portal.", sitemap: false, noindex: true },
  { path: "/lender/applications/new", title: `New Application | ${SITE_NAME}`, description: "Submit a Personal Guarantee Insurance application.", sitemap: false, noindex: true },
];

// URL prefixes whose routes carry parameters or are splats in App.tsx. They are
// real pages (served index.html) but never indexed.
export const DYNAMIC_PREFIXES = ["/applications/", "/lender/", "/r/", "/rep/", "/referrer/", "/consent/"];

export type ResolvedMeta = {
  title: string;
  description: string;
  canonical: string | null;
  robots: string;
  ogUrl: string;
  ogImage: string;
  notFound: boolean;
};

export const NOT_FOUND_TITLE = `Page not found | ${SITE_NAME}`;

function normalize(pathname: string): string {
  const p = pathname.split(/[?#]/)[0] || "/";
  return p.length > 1 ? p.replace(/\/+$/, "") || "/" : p;
}

function resolved(entry: RouteEntry, path: string): ResolvedMeta {
  const url = `${SITE_ORIGIN}${path === "/" ? "/" : path}`;
  return {
    title: entry.title,
    description: entry.description,
    canonical: entry.noindex ? null : url,
    robots: entry.noindex ? "noindex, nofollow" : "index, follow",
    ogUrl: url,
    ogImage: OG_IMAGE,
    notFound: false,
  };
}

export function metaForPath(pathname: string): ResolvedMeta {
  const path = normalize(pathname);
  const exact = ROUTES.find((r) => r.path === path);
  if (exact) return resolved(exact, path);
  if (DYNAMIC_PREFIXES.some((prefix) => path.startsWith(prefix))) {
    return resolved({ path, title: SITE_NAME, description: DEFAULT_DESCRIPTION, sitemap: false, noindex: true }, path);
  }
  return {
    title: NOT_FOUND_TITLE,
    description: "The page you are looking for does not exist.",
    canonical: null,
    robots: "noindex, nofollow",
    ogUrl: `${SITE_ORIGIN}${path}`,
    ogImage: OG_IMAGE,
    notFound: true,
  };
}

export function sitemapPaths(): string[] {
  return ROUTES.filter((r) => r.sitemap).map((r) => r.path);
}

export function buildSitemapXml(): string {
  const urls = sitemapPaths()
    .map((p) => `  <url>\n    <loc>${SITE_ORIGIN}${p}</loc>\n  </url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

// Escape for an HTML attribute or text node. Non-ASCII is emitted as a
// numeric reference so generated HTML stays ASCII.
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/[^\x20-\x7e]/g, (c) => `&#${c.codePointAt(0)};`);
}

// The tags this module owns, in the order they are written into <head>.
export function headTags(meta: ResolvedMeta): string {
  const t = escapeHtml(meta.title);
  const d = escapeHtml(meta.description);
  const lines = [
    `<title>${t}</title>`,
    `<meta name="description" content="${d}" />`,
    `<meta name="robots" content="${meta.robots}" />`,
    meta.canonical ? `<link rel="canonical" href="${escapeHtml(meta.canonical)}" />` : "",
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`,
    `<meta property="og:title" content="${t}" />`,
    `<meta property="og:description" content="${d}" />`,
    `<meta property="og:url" content="${escapeHtml(meta.ogUrl)}" />`,
    `<meta property="og:image" content="${escapeHtml(meta.ogImage)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${t}" />`,
    `<meta name="twitter:description" content="${d}" />`,
    `<meta name="twitter:image" content="${escapeHtml(meta.ogImage)}" />`,
  ];
  return lines.filter(Boolean).join("\n    ");
}

// Removes every tag headTags() writes, then writes the route's set before </head>.
export function applyMetaToHtml(html: string, meta: ResolvedMeta): string {
  const stripped = html
    .replace(/[ \t]*<title>[\s\S]*?<\/title>[ \t]*\r?\n?/gi, "")
    .replace(/[ \t]*<meta\s+name="(?:description|robots|twitter:card|twitter:title|twitter:description|twitter:image)"[^>]*>[ \t]*\r?\n?/gi, "")
    .replace(/[ \t]*<meta\s+property="og:[^"]*"[^>]*>[ \t]*\r?\n?/gi, "")
    .replace(/[ \t]*<link\s+rel="canonical"[^>]*>[ \t]*\r?\n?/gi, "");
  return stripped.replace(/[ \t]*<\/head>/i, `    ${headTags(meta)}\n  </head>`);
}

function setMeta(doc: Document, attr: "name" | "property", key: string, content: string) {
  let el = doc.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = doc.createElement("meta");
    el.setAttribute(attr, key);
    doc.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export function applyMetaToDocument(doc: Document, meta: ResolvedMeta): void {
  doc.title = meta.title;
  setMeta(doc, "name", "description", meta.description);
  setMeta(doc, "name", "robots", meta.robots);
  setMeta(doc, "property", "og:type", "website");
  setMeta(doc, "property", "og:site_name", SITE_NAME);
  setMeta(doc, "property", "og:title", meta.title);
  setMeta(doc, "property", "og:description", meta.description);
  setMeta(doc, "property", "og:url", meta.ogUrl);
  setMeta(doc, "property", "og:image", meta.ogImage);
  setMeta(doc, "name", "twitter:card", "summary_large_image");
  setMeta(doc, "name", "twitter:title", meta.title);
  setMeta(doc, "name", "twitter:description", meta.description);
  setMeta(doc, "name", "twitter:image", meta.ogImage);
  let link = doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (meta.canonical) {
    if (!link) {
      link = doc.createElement("link");
      link.rel = "canonical";
      doc.head.appendChild(link);
    }
    link.href = meta.canonical;
  } else if (link) {
    link.remove();
  }
}

// Paths written to dist/<path>/index.html after the build: every route above.
export function prerenderPaths(): string[] {
  return ROUTES.map((r) => r.path).filter((p) => p !== "/");
}
