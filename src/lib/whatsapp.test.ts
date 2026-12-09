import { describe, expect, it } from "vitest";
import { normalizePhoneId, overdueMessage, whatsappUrl } from "./whatsapp";

describe("normalizePhoneId", () => {
  it("accepts the common ways of writing a number", () => {
    expect(normalizePhoneId("0812-3456-7890")).toBe("6281234567890");
    expect(normalizePhoneId("+62 812 3456 7890")).toBe("6281234567890");
    expect(normalizePhoneId("6281234567890")).toBe("6281234567890");
    expect(normalizePhoneId("81234567890")).toBe("6281234567890");
  });
  it("rejects what cannot be a mobile number", () => {
    expect(normalizePhoneId("")).toBeNull();
    expect(normalizePhoneId(null)).toBeNull();
    expect(normalizePhoneId("021555123")).toBeNull();
    expect(normalizePhoneId("0812")).toBeNull();
  });
});

describe("whatsappUrl", () => {
  it("encodes the message", () => {
    expect(whatsappUrl("08123456789", "Halo & selamat")).toBe(
      "https://wa.me/628123456789?text=Halo%20%26%20selamat",
    );
    expect(whatsappUrl("abc", "x")).toBeNull();
  });
});

describe("overdueMessage", () => {
  it("names the tenant, room, amount and days", () => {
    const text = overdueMessage({
      tenant: "Rani",
      room: "A - 01",
      building: "Kost Mangga",
      amount: 750000,
      lateDays: 5,
    });
    expect(text).toContain("Rani");
    expect(text).toContain("A - 01");
    expect(text).toContain("5 hari");
    expect(text).not.toContain("denda");
  });

  it("mentions the late fee only when there is one", () => {
    const text = overdueMessage({
      tenant: "Rani",
      room: "A - 01",
      building: "Kost Mangga",
      amount: 750000,
      lateDays: 5,
      fee: 20000,
    });
    expect(text).toContain("denda keterlambatan Rp 20.000");
  });
});
