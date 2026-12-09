import { describe, expect, it } from "vitest";
import { buildReminder, type ReminderItem } from "./reminders";

const item = (over: Partial<ReminderItem>): ReminderItem => ({
  name: "Dewi Anggraini",
  status: "current",
  outstanding: 0,
  lateDays: 0,
  dueToday: false,
  ...over,
});

describe("buildReminder", () => {
  it("stays quiet when nothing is behind or due", () => {
    expect(buildReminder([item({}), item({ status: "overpaid" })])).toBeNull();
    expect(buildReminder([])).toBeNull();
  });

  it("summarises arrears with the total and the longest delay", () => {
    const reminder = buildReminder([
      item({ status: "behind", outstanding: 1_350_000, lateDays: 14 }),
      item({ name: "Bagas Pratama", status: "behind", outstanding: 1_500_000, lateDays: 8 }),
    ]);
    expect(reminder?.title).toBe("2 tagihan menunggak");
    expect(reminder?.body).toBe("Menunggak Rp 2.850.000 dari 2 penyewa, paling lama 14 hari.");
    expect(reminder?.url).toBe("/laporan?tampil=menunggak");
  });

  it("names who is due today, by first name", () => {
    const reminder = buildReminder([
      item({ name: "Rani Wulandari", dueToday: true }),
      item({ name: "Yoga Saputra", dueToday: true }),
    ]);
    expect(reminder?.title).toBe("2 tagihan jatuh tempo hari ini");
    expect(reminder?.body).toBe("Jatuh tempo hari ini: Rani, Yoga.");
  });

  it("does not list a rental twice when it is behind and also due today", () => {
    const reminder = buildReminder([
      item({ status: "behind", outstanding: 1_200_000, lateDays: 30, dueToday: true }),
    ]);
    expect(reminder?.body).toBe("Menunggak Rp 1.200.000 dari 1 penyewa, paling lama 30 hari.");
  });

  it("combines both lines and keeps the arrears in the title", () => {
    const reminder = buildReminder([
      item({ name: "Rani Wulandari", dueToday: true }),
      item({ name: "Bagas Pratama", status: "behind", outstanding: 1_500_000, lateDays: 8 }),
    ]);
    expect(reminder?.title).toBe("1 tagihan menunggak");
    expect(reminder?.body).toBe(
      "Jatuh tempo hari ini: Rani. Menunggak Rp 1.500.000 dari 1 penyewa, paling lama 8 hari."
    );
  });

  it("shortens a long list of names", () => {
    const reminder = buildReminder(
      ["Ani", "Budi", "Cici", "Dedi", "Eka"].map((name) => item({ name, dueToday: true }))
    );
    expect(reminder?.body).toBe("Jatuh tempo hari ini: Ani, Budi, Cici, dan 2 lainnya.");
  });
});
