import { describe, expect, it } from "vitest";
import { addMonthsToDate, formatDateId, formatDayMonthId } from "./dates";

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

describe("addMonthsToDate", () => {
  it("adds whole months", () => {
    expect(addMonthsToDate("2026-12-09", 12)).toBe("2027-12-09");
    expect(addMonthsToDate("2026-01-15", 3)).toBe("2026-04-15");
  });

  it("clamps to the end of a shorter month", () => {
    expect(addMonthsToDate("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonthsToDate("2028-01-31", 1)).toBe("2028-02-29");
  });

  it("crosses year boundaries", () => {
    expect(addMonthsToDate("2026-11-30", 3)).toBe("2027-02-28");
  });
});
