// Single source of truth for rent arrears (ADR 0006 and ADR 0008). Pure and deterministic:
// pass `today` in, never read the clock here.
import { daysBetween, daysInMonth, monthRange } from "./dates";

export type ArrearsMonthStatus = "lunas" | "sebagian" | "belum" | "akan_datang";

export type ArrearsMonth = {
  month: string; // YYYY-MM
  dueDate: string; // YYYY-MM-DD
  due: number;
  paid: number; // amount allocated to this month (FIFO)
  status: ArrearsMonthStatus;
};

export type ArrearsInput = {
  moveIn: string; // YYYY-MM-DD
  moveOut: string; // YYYY-MM-DD
  monthlyPrice: number;
  payments: { amount: number }[];
  today: string; // YYYY-MM-DD, Asia/Jakarta
};

export type Arrears = {
  months: ArrearsMonth[];
  totalPaid: number;
  /** Sum of months whose due date has passed. */
  totalDue: number;
  outstanding: number;
  /** Money paid beyond everything that is already due (paid in advance). */
  credit: number;
  /** Days since the oldest unpaid due date, 0 when nothing is overdue. */
  lateDays: number;
  oldestUnpaidMonth: string | null;
  status: "lunas" | "menunggak" | "lebih_bayar";
  missingMonths: string[];
  partialPaymentMonths: { month: string; paid: number; remaining: number }[];
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Due date of a month: the day-of-month of move-in, clamped to the month length. */
export function dueDateFor(month: string, moveIn: string): string {
  const day = Number(moveIn.slice(8, 10));
  return `${month}-${pad(Math.min(day, daysInMonth(month)))}`;
}

/** Due date of the oldest unpaid month (what "Telat N hari" counts from), or null when nothing is overdue. */
export function oldestDueDate(
  oldestUnpaidMonth: string | null,
  moveIn: string
): string | null {
  return oldestUnpaidMonth ? dueDateFor(oldestUnpaidMonth, moveIn) : null;
}

export function computeArrears(input: ArrearsInput): Arrears {
  const { moveIn, moveOut, monthlyPrice, today } = input;

  const startMonth = moveIn.slice(0, 7);
  const lastMonth = [today.slice(0, 7), moveOut.slice(0, 7)].sort()[0];
  const monthKeys = monthRange(startMonth, lastMonth);

  const totalPaid = input.payments.reduce(
    (sum, p) => sum + (Number.isFinite(p.amount) ? p.amount : 0),
    0
  );

  // FIFO: the oldest month is settled first, regardless of the month a payment was labelled with.
  let remainingMoney = totalPaid;
  const months: ArrearsMonth[] = monthKeys.map((month) => {
    const dueDate = dueDateFor(month, moveIn);
    const allocated = Math.min(Math.max(remainingMoney, 0), monthlyPrice);
    remainingMoney -= allocated;

    let status: ArrearsMonthStatus;
    if (allocated >= monthlyPrice) status = "lunas";
    else if (dueDate >= today) status = "akan_datang";
    else status = allocated > 0 ? "sebagian" : "belum";

    return { month, dueDate, due: monthlyPrice, paid: allocated, status };
  });

  const overdueMonths = months.filter((m) => m.dueDate < today);
  const totalDue = overdueMonths.reduce((sum, m) => sum + m.due, 0);
  const outstanding = Math.max(0, totalDue - totalPaid);
  const credit = Math.max(0, totalPaid - totalDue);

  const oldestUnpaid = overdueMonths.find((m) => m.paid < m.due) ?? null;
  const lateDays = oldestUnpaid ? daysBetween(oldestUnpaid.dueDate, today) : 0;

  const unpaid = overdueMonths.filter((m) => m.paid < m.due);

  return {
    months,
    totalPaid,
    totalDue,
    outstanding,
    credit,
    lateDays,
    oldestUnpaidMonth: oldestUnpaid?.month ?? null,
    status:
      outstanding > 0
        ? "menunggak"
        : credit >= monthlyPrice && monthlyPrice > 0
          ? "lebih_bayar"
          : "lunas",
    missingMonths: unpaid.filter((m) => m.paid === 0).map((m) => m.month),
    partialPaymentMonths: unpaid
      .filter((m) => m.paid > 0)
      .map((m) => ({ month: m.month, paid: m.paid, remaining: m.due - m.paid })),
  };
}

/** The next rent that is still unpaid and falls due within `days` days from today (today included), if any. */
export function dueSoon(
  arrears: Arrears,
  today: string,
  days: number,
): { dueDate: string; remaining: number } | null {
  const month = arrears.months.find(
    (m) => m.status !== "lunas" && m.dueDate >= today && daysBetween(today, m.dueDate) <= days,
  );
  return month ? { dueDate: month.dueDate, remaining: month.due - month.paid } : null;
}
