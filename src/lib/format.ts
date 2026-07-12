/** Formatting helpers — every number in Sentinel goes through these. */

const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
});

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 2,
});

const currencyFull = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});

/** $1.24B / $530M / $12.4K */
export function fmtUsd(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "—";
  return currency.format(n);
}

/** $1,234.56 — full precision for prices */
export function fmtUsdFull(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "—";
  if (Math.abs(n) < 0.01 && n !== 0) return `$${n.toPrecision(3)}`;
  return currencyFull.format(n);
}

/** 1.24B / 530M */
export function fmtNum(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "—";
  return compact.format(n);
}

/** +4.32% / −1.20% — expects a fraction (0.0432) */
export function fmtPct(fraction: number | null | undefined): string {
  if (fraction == null || Number.isNaN(fraction)) return "—";
  return percent.format(fraction);
}

/** 4.32% — expects percentage points (4.32), no sign */
export function fmtApy(points: number | null | undefined): string {
  if (points == null || Number.isNaN(points)) return "—";
  return `${points.toFixed(2)}%`;
}

export function fmtDate(ts: number | string | Date): string {
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function fmtDateShort(ts: number | string | Date): string {
  return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function changeColor(n: number | null | undefined): string {
  if (n == null || n === 0) return "text-ink-2";
  return n > 0 ? "text-up" : "text-down";
}
