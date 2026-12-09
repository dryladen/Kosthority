// Business dates are calendar dates in Asia/Jakarta (ADR 0012). Dates are plain
// "YYYY-MM-DD" / "YYYY-MM" strings; never use `new Date()` directly to decide "today".

const MONTHS_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const MONTHS_ID_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const pad = (n: number) => String(n).padStart(2, "0");

/** Today's date in Asia/Jakarta as YYYY-MM-DD. */
export function todayJakarta(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Current month in Asia/Jakarta as YYYY-MM. */
export function currentMonthJakarta(now: Date = new Date()): string {
  return todayJakarta(now).slice(0, 7);
}

/** Add (or subtract) whole months to a YYYY-MM string. */
export function addMonths(ym: string, n: number): string {
  const [y, m] = ym.split("-").map(Number);
  const index = y * 12 + (m - 1) + n;
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`;
}

/** Add whole months to a YYYY-MM-DD date, keeping the day where the month is long enough (31 Jan + 1 = 28 Feb). */
export function addMonthsToDate(ymd: string, n: number): string {
  const [y, m, d] = ymd.slice(0, 10).split("-").map(Number);
  const index = y * 12 + (m - 1) + n;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  const ym = `${year}-${pad(month)}`;
  return `${ym}-${pad(Math.min(d, daysInMonth(ym)))}`;
}

/** Number of days in a YYYY-MM month. */
export function daysInMonth(ym: string): number {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Whole days from one YYYY-MM-DD date to another (positive when `to` is later). */
export function daysBetween(from: string, to: string): number {
  const f = Date.parse(`${from}T00:00:00Z`);
  const t = Date.parse(`${to}T00:00:00Z`);
  return Math.round((t - f) / 86_400_000);
}

/** Inclusive list of YYYY-MM months. Empty when start is after end. */
export function monthRange(startYm: string, endYm: string): string[] {
  const result: string[] = [];
  for (let ym = startYm; ym <= endYm; ym = addMonths(ym, 1)) {
    result.push(ym);
  }
  return result;
}

/** "Desember 2026" */
export function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return `${MONTHS_ID[m - 1] ?? "?"} ${y}`;
}

/** "9 Des 2026" */
export function formatDateId(ymd: string): string {
  const [y, m, d] = ymd.slice(0, 10).split("-").map(Number);
  return `${d} ${MONTHS_ID_SHORT[m - 1] ?? "?"} ${y}`;
}

/** "25 Nov", for due dates in a list where the year is obvious. */
export function formatDayMonthId(ymd: string): string {
  const [, m, d] = ymd.slice(0, 10).split("-").map(Number);
  return `${d} ${MONTHS_ID_SHORT[m - 1] ?? "?"}`;
}
