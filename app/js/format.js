// HearthBudget number, money and date formatting, plus HTML escaping.
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const usdCents = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** "$6,600" for whole dollars. */
export function money(n) {
  return usd.format(Math.round(n));
}

/** "$6,600.00" when cents matter. */
export function moneyExact(n) {
  return usdCents.format(n);
}

/** Plain grouped digits, no currency sign: "6,600". */
export function digits(n) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(n));
}

/** One-decimal percent: 22.9 -> "22.9%". */
export function pct(n, places = 1) {
  return `${n.toFixed(places)}%`;
}

/** "November 2027" for a date. */
export function monthYear(date) {
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

/** "Thursday, November 26, 2026". */
export function longDate(date) {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

/** Escape text before it is placed into innerHTML. */
export function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
