const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const usd2 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const int = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export const money = (n: number | null | undefined) => (n == null ? "—" : usd0.format(n));
export const psf = (n: number | null | undefined) => (n == null ? "—" : `${usd2.format(n)}/RSF`);
export const sf = (n: number | null | undefined) => (n == null ? "—" : `${int.format(n)} RSF`);
export const num = (n: number | null | undefined) => (n == null ? "—" : int.format(n));

export function date(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const v = typeof d === "string" ? new Date(`${d}${d.length === 10 ? "T00:00:00" : ""}`) : d;
  return v.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function relative(d: Date, now = new Date()): string {
  const days = Math.floor((now.getTime() - d.getTime()) / 864e5);
  if (days <= 0) {
    const hours = Math.floor((now.getTime() - d.getTime()) / 36e5);
    return hours <= 0 ? "just now" : `${hours}h ago`;
  }
  return days === 1 ? "yesterday" : `${days}d ago`;
}

/** Black or white text, whichever reads better on the given hex background (WCAG luminance). */
export function readableOn(hex: string): "#03030B" | "#FFFFFF" {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#03030B";
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(m[1].slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return L > 0.179 ? "#03030B" : "#FFFFFF";
}
