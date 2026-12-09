import { describe, expect, it } from "vitest";
import { computeArrears } from "./arrears";
import { computeLateFee, feeOwed, type LateFeePolicy } from "./late-fees";

const policy: LateFeePolicy = { perDay: 10_000, graceDays: 3, capPercent: 100 };
const price = 1_000_000;

// Rent due on the 1st. "today" decides how many months exist.
const run = (opts: {
  today: string;
  payments?: { amount: number; paidAt: string }[];
  policy?: LateFeePolicy;
  freezeFrom?: string | null;
  waived?: boolean;
  moveIn?: string;
}) => {
  const payments = opts.payments ?? [];
  const arrears = computeArrears({
    moveIn: opts.moveIn ?? "2026-10-01",
    moveOut: "2027-10-01",
    monthlyPrice: price,
    payments: payments.map((p) => ({ amount: p.amount })),
    today: opts.today,
  });
  return computeLateFee({
    months: arrears.months,
    monthlyPrice: price,
    payments,
    today: opts.today,
    policy: opts.policy ?? policy,
    freezeFrom: opts.freezeFrom,
    waived: opts.waived,
  });
};

describe("computeLateFee", () => {
  it("charges nothing inside the grace period", () => {
    expect(run({ today: "2026-10-04" }).total).toBe(0);
  });

  it("charges the days beyond the grace period for an unpaid month", () => {
    // due 1 Oct, today 11 Oct: 10 days late, 3 free, 7 charged
    const fee = run({ today: "2026-10-11" });
    expect(fee.total).toBe(70_000);
    expect(fee.months[0]).toMatchObject({ month: "2026-10", lateDays: 10, chargeableDays: 7 });
  });

  it("stops growing once the month is paid", () => {
    const fee = run({ today: "2026-10-30", payments: [{ amount: price, paidAt: "2026-10-08" }] });
    // paid 7 days late, 3 free, 4 charged
    expect(fee.total).toBe(40_000);
  });

  it("charges nothing when paid on time", () => {
    expect(run({ today: "2026-10-30", payments: [{ amount: price, paidAt: "2026-10-01" }] }).total).toBe(0);
  });

  it("caps each month at the configured share of the rent", () => {
    const fee = run({ today: "2027-03-01", policy: { perDay: 100_000, graceDays: 0, capPercent: 50 }, moveIn: "2026-10-01" });
    expect(fee.months[0].fee).toBe(500_000);
  });

  it("settles months oldest first, like the arrears", () => {
    // Two months due (1 Oct, 1 Nov). One payment of two months' rent on 10 Nov settles Oct then Nov on that day.
    const fee = run({ today: "2026-11-20", payments: [{ amount: 2 * price, paidAt: "2026-11-10" }] });
    const october = fee.months.find((m) => m.month === "2026-10");
    expect(october?.lateDays).toBe(40);
    expect(fee.months.find((m) => m.month === "2026-11")?.lateDays).toBe(9);
  });

  it("freezes from the promise date", () => {
    // unpaid since 1 Oct, promise made 8 Oct: 7 days late, 3 free, 4 charged, even though today is 30 Oct
    expect(run({ today: "2026-10-30", freezeFrom: "2026-10-08" }).total).toBe(40_000);
  });

  it("is zero when waived or switched off", () => {
    expect(run({ today: "2026-10-30", waived: true }).total).toBe(0);
    expect(run({ today: "2026-10-30", policy: { ...policy, perDay: 0 } }).total).toBe(0);
  });
});

describe("feeOwed", () => {
  it("subtracts fee payments and never goes below zero", () => {
    expect(feeOwed({ total: 70_000, months: [] }, 20_000)).toBe(50_000);
    expect(feeOwed({ total: 70_000, months: [] }, 90_000)).toBe(0);
  });
});
