import { describe, expect, it } from "vitest";
import { formatDateId, formatDayMonthId } from "./dates";

describe("formatDayMonthId", () => {
  it("writes the day and the short month without the year", () => {
    expect(formatDayMonthId("2026-11-25")).toBe("25 Nov");
    expect(formatDayMonthId("2026-12-01")).toBe("1 Des");
  });

  it("ignores a time part", () => {
    expect(formatDayMonthId("2026-12-09T08:00:00Z")).toBe("9 Des");
  });
});

describe("formatDateId", () => {
  it("keeps the year", () => {
    expect(formatDateId("2026-12-09")).toBe("9 Des 2026");
  });
});
