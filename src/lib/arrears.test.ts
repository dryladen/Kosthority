import { describe, expect, it } from "vitest";
import { computeArrears, dueDateFor } from "./arrears";
import {
  addMonths,
  currentMonthJakarta,
  daysBetween,
  daysInMonth,
  monthLabel,
  monthRange,
  todayJakarta,
} from "./dates";
import { formatNumberId, formatRupiah } from "./money";

const base = {
  moveIn: "2026-10-05",
  moveOut: "2027-10-05",
  monthlyPrice: 1_000_000,
  today: "2026-12-09",
};

describe("dates (ADR 0012)", () => {
  it("uses Asia/Jakarta, not UTC, for today", () => {
    // 20:00 UTC on Dec 31 is already Jan 1 in WIB.
    expect(todayJakarta(new Date("2026-12-31T20:00:00Z"))).toBe("2027-01-01");
    expect(todayJakarta(new Date("2026-12-31T16:59:00Z"))).toBe("2026-12-31");
    expect(currentMonthJakarta(new Date("2026-11-30T18:00:00Z"))).toBe("2026-12");
  });

  it("adds months across a year boundary", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
    expect(addMonths("2026-05", 0)).toBe("2026-05");
  });

  it("knows month lengths, including leap years", () => {
    expect(daysInMonth("2026-02")).toBe(28);
    expect(daysInMonth("2028-02")).toBe(29);
    expect(daysInMonth("2026-04")).toBe(30);
  });

  it("counts days between dates", () => {
    expect(daysBetween("2026-10-05", "2026-12-09")).toBe(65);
    expect(daysBetween("2026-12-09", "2026-12-09")).toBe(0);
  });

  it("builds an inclusive month range and labels", () => {
    expect(monthRange("2026-11", "2027-01")).toEqual(["2026-11", "2026-12", "2027-01"]);
    expect(monthRange("2027-01", "2026-12")).toEqual([]);
    expect(monthLabel("2026-12")).toBe("Desember 2026");
  });
});

describe("money (ADR 0003)", () => {
  it("formats whole rupiah with Indonesian separators", () => {
    expect(formatNumberId(1200000)).toBe("1.200.000");
    expect(formatRupiah("1200000")).toBe("Rp 1.200.000");
    expect(formatRupiah(-500000)).toBe("-Rp 500.000");
  });

  it("treats garbage as zero instead of NaN", () => {
    expect(formatRupiah("abc")).toBe("Rp 0");
  });
});

describe("dueDateFor (ADR 0006)", () => {
  it("uses the move-in day of month", () => {
    expect(dueDateFor("2026-12", "2026-10-05")).toBe("2026-12-05");
  });

  it("clamps to the last day of shorter months", () => {
    expect(dueDateFor("2026-02", "2026-01-31")).toBe("2026-02-28");
    expect(dueDateFor("2026-04", "2026-01-31")).toBe("2026-04-30");
    expect(dueDateFor("2028-02", "2026-01-31")).toBe("2028-02-29");
  });
});

describe("computeArrears (ADR 0006 + 0008)", () => {
  it("does not bill a rental that has not started yet", () => {
    const r = computeArrears({
      ...base,
      moveIn: "2027-01-10",
      moveOut: "2027-12-10",
      payments: [],
    });
    expect(r.months).toHaveLength(0);
    expect(r.outstanding).toBe(0);
    expect(r.status).toBe("lunas");
  });

  it("does not force a debt on a tenant who moved in this month before the due date", () => {
    const r = computeArrears({
      ...base,
      moveIn: "2026-12-15",
      moveOut: "2027-12-15",
      payments: [],
    });
    expect(r.months).toHaveLength(1);
    expect(r.months[0].status).toBe("akan_datang");
    expect(r.outstanding).toBe(0);
    expect(r.missingMonths).toEqual([]);
    expect(r.status).toBe("lunas");
  });

  it("is not overdue on the due date itself, only after it", () => {
    const onDue = computeArrears({ ...base, today: "2026-12-05", payments: [] });
    // Oct and Nov are overdue, Dec 5 is the due date and not yet overdue.
    expect(onDue.outstanding).toBe(2_000_000);
    const after = computeArrears({ ...base, today: "2026-12-06", payments: [] });
    expect(after.outstanding).toBe(3_000_000);
  });

  it("bills every month since move-in when nothing is paid", () => {
    const r = computeArrears({ ...base, payments: [] });
    expect(r.months.map((m) => m.month)).toEqual(["2026-10", "2026-11", "2026-12"]);
    expect(r.outstanding).toBe(3_000_000);
    expect(r.lateDays).toBe(65);
    expect(r.oldestUnpaidMonth).toBe("2026-10");
    expect(r.missingMonths).toEqual(["2026-10", "2026-11", "2026-12"]);
    expect(r.status).toBe("menunggak");
  });

  it("allocates payments FIFO so balance and month list always agree", () => {
    const r = computeArrears({ ...base, payments: [{ amount: 1_500_000 }] });
    expect(r.months.map((m) => [m.month, m.status])).toEqual([
      ["2026-10", "lunas"],
      ["2026-11", "sebagian"],
      ["2026-12", "belum"],
    ]);
    expect(r.outstanding).toBe(1_500_000);
    expect(r.oldestUnpaidMonth).toBe("2026-11");
    expect(r.lateDays).toBe(34);
    expect(r.partialPaymentMonths).toEqual([
      { month: "2026-11", paid: 500_000, remaining: 500_000 },
    ]);
    expect(r.missingMonths).toEqual(["2026-12"]);
    // The two views must reconcile.
    const fromMonths = r.months
      .filter((m) => m.dueDate < base.today)
      .reduce((s, m) => s + (m.due - m.paid), 0);
    expect(fromMonths).toBe(r.outstanding);
  });

  it("supports instalments (several payments for one month)", () => {
    const r = computeArrears({
      ...base,
      moveIn: "2026-12-01",
      moveOut: "2027-12-01",
      payments: [{ amount: 400_000 }, { amount: 600_000 }],
    });
    expect(r.outstanding).toBe(0);
    expect(r.months[0].status).toBe("lunas");
  });

  it("treats money paid ahead as credit", () => {
    const r = computeArrears({ ...base, payments: [{ amount: 4_000_000 }] });
    expect(r.outstanding).toBe(0);
    expect(r.credit).toBe(1_000_000);
    expect(r.status).toBe("lebih_bayar");
  });

  it("stops billing after move-out and clamps due dates", () => {
    const r = computeArrears({
      moveIn: "2026-01-31",
      moveOut: "2026-03-31",
      monthlyPrice: 1_000_000,
      today: "2026-12-09",
      payments: [],
    });
    expect(r.months.map((m) => m.month)).toEqual(["2026-01", "2026-02", "2026-03"]);
    expect(r.months[1].dueDate).toBe("2026-02-28");
    expect(r.outstanding).toBe(3_000_000);
  });

  it("ignores non-finite amounts instead of poisoning the total", () => {
    const r = computeArrears({
      ...base,
      payments: [{ amount: Number.NaN }, { amount: 1_000_000 }],
    });
    expect(r.totalPaid).toBe(1_000_000);
    expect(r.outstanding).toBe(2_000_000);
  });
});
