// Amounts are whole rupiah (ADR 0003). They are stored as text, so always go through these helpers.

/** Parse a stored amount. Returns 0 for anything that is not a finite number. */
export function toRupiahNumber(value: string | number | null | undefined): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** "1.200.000" (no currency prefix), used in mono columns. */
export function formatNumberId(value: string | number): string {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(
    toRupiahNumber(value)
  );
}

/** "Rp 1.200.000" */
export function formatRupiah(value: string | number): string {
  const n = toRupiahNumber(value);
  return `${n < 0 ? "-" : ""}Rp ${formatNumberId(Math.abs(n))}`;
}
