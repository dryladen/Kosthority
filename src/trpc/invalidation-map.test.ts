import { describe, expect, it } from "vitest";
import { AFFECTED } from "./invalidation-map";

describe("invalidation map", () => {
  it("makes every change invalidate its own group first", () => {
    for (const [domain, groups] of Object.entries(AFFECTED)) {
      expect(groups[0]).toBe(domain);
    }
  });

  it("refreshes the arrears and financial report whenever money or who owes it changes", () => {
    for (const domain of ["payment", "rental", "room", "tenant", "apartment", "expense"] as const) {
      expect(AFFECTED[domain]).toContain("report");
    }
  });

  it("recording a payment also refreshes the rental list the payment form reads", () => {
    expect(AFFECTED.payment).toContain("rental");
  });

  it("keeps notes independent of money", () => {
    expect(AFFECTED.note).toEqual(["note"]);
  });
});
