// BI_WEBSITE_INTAKE_FORMAT_v1 (Todd 2026-11-30) - every intake field formats itself as you type or leave it.
export type FieldFormat = "text" | "money" | "count" | "phone" | "email" | "url" | "regions";

const digits = (v: string) => v.replace(/\D/g, "");

/** While typing. */
export function formatLive(kind: FieldFormat, v: string): string {
  switch (kind) {
    case "money": { const d = digits(v).replace(/^0+(?=\d)/, "").slice(0, 12); return d ? "$" + Number(d).toLocaleString("en-US") : ""; }
    case "count": { const d = digits(v).replace(/^0+(?=\d)/, "").slice(0, 7); return d ? Number(d).toLocaleString("en-US") : ""; }
    case "phone": {
      let d = digits(v);
      if (d.length === 11 && d.startsWith("1")) d = d.slice(1);
      d = d.slice(0, 10);
      if (d.length <= 3) return d.length ? `(${d}` : "";
      if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
      return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
    }
    case "email": return v.replace(/\s/g, "");
    case "regions": return v.toUpperCase().replace(/[^A-Z,\s]/g, "");
    default: return v;
  }
}

/** When leaving the field. */
export function formatDone(kind: FieldFormat, v: string): string {
  const t = v.trim();
  switch (kind) {
    case "email": return t.toLowerCase();
    case "url": return t.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "");
    case "regions": return t.split(/[,\s]+/).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(", ");
    case "text": return t.replace(/\s+/g, " ");
    default: return formatLive(kind, t);
  }
}

/** The plain number in a formatted count or amount ("1,200" -> 1200). */
export const plainNumber = (v: string) => Number(digits(v)) || 0;
