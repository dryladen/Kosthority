// Late fee (ADR 0016). Pure and deterministic like computeArrears: pass `today` in, never read the clock here.
// The fee is derived, never stored: it follows how many days each month's rent stayed unpaid after its due date.
import { daysBetween } from "./dates";
import type { ArrearsMonth } from "./arrears";

export type LateFeePolicy = {
  /** Rupiah per late day. 0 turns the fee off. */
  perDay: number;
  /** Days after the due date that cost nothing. */
  graceDays: number;
  /** Ceiling per month, as a percentage of one month's rent (100 = at most one month's rent). */
  capPercent: number;
};

export type LateFeeMonth = { month: string; lateDays: number; chargeableDays: number; fee: number };

export type LateFee = { total: number; months: LateFeeMonth[] };

export type LateFeeInput = {
  months: ArrearsMonth[];
  monthlyPrice: number;
  /** Rent payments only, with the Jakarta calendar date each was paid. Fee payments are not rent. */
  payments: { amount: number; paidAt: string }[];
  today: string;
  policy: LateFeePolicy;
  /** A promise to pay freezes the fee from this date: later days do not count. */
  freezeFrom?: string | null;
  /** The owner forgave the fee for this rental. */
  waived?: boolean;
};

const none: LateFee = { total: 0, months: [] };

export function computeLateFee(input: LateFeeInput): LateFee {
  const { months, monthlyPrice, today, policy } = input;
  if (input.waived || policy.perDay <= 0 || monthlyPrice <= 0) return none;

  // Same FIFO as computeArrears: money settles the oldest month first. Walking the payments by date tells on
  // which day each month became fully paid.
  const ordered = [...input.payments].sort((a, b) => a.paidAt.localeCompare(b.paidAt));
  const settledOn = (index: number): string | null => {
    const needed = (index + 1) * monthlyPrice;
    let cumulative = 0;
    for (const payment of ordered) {
      cumulative += payment.amount;
      if (cumulative >= needed) return payment.paidAt;
    }
    return null;
  };

  const cap = (monthlyPrice * policy.capPercent) / 100;
  const result: LateFeeMonth[] = [];
  months.forEach((month, index) => {
    if (month.dueDate >= today) return;
    let end = settledOn(index) ?? today;
    if (input.freezeFrom && input.freezeFrom < end) end = input.freezeFrom;
    const lateDays = Math.max(0, daysBetween(month.dueDate, end));
    const chargeableDays = Math.max(0, lateDays - policy.graceDays);
    const fee = Math.min(chargeableDays * policy.perDay, cap);
    if (fee > 0) result.push({ month: month.month, lateDays, chargeableDays, fee });
  });

  return { total: result.reduce((sum, m) => sum + m.fee, 0), months: result };
}

/** What the owner still has to collect: the fee minus fee payments already received. */
export const feeOwed = (fee: LateFee, feePaid: number) => Math.max(0, fee.total - feePaid);

export const DEFAULT_LATE_FEE_POLICY: LateFeePolicy = { perDay: 10_000, graceDays: 3, capPercent: 100 };
