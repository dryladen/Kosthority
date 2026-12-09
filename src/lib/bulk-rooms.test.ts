import { describe, expect, it } from "vitest";
import { buildRoomNames, findNameClashes, previewRoomNames } from "./bulk-rooms";

describe("buildRoomNames", () => {
  it("numbers rooms in order with two-digit padding", () => {
    expect(buildRoomNames({ prefix: "Kamar", start: 1, count: 3 })).toEqual([
      "Kamar 01",
      "Kamar 02",
      "Kamar 03",
    ]);
  });

  it("pads to the width of the largest number so names sort as they read", () => {
    const names = buildRoomNames({ prefix: "A", start: 98, count: 4 });
    expect(names).toEqual(["A 098", "A 099", "A 100", "A 101"]);
  });

  it("starts from the given number", () => {
    expect(buildRoomNames({ prefix: "Kamar", start: 5, count: 2 })).toEqual(["Kamar 05", "Kamar 06"]);
  });

  it("trims the prefix and falls back to bare numbers when it is empty", () => {
    expect(buildRoomNames({ prefix: "  Kamar  ", start: 1, count: 1 })).toEqual(["Kamar 01"]);
    expect(buildRoomNames({ prefix: "", start: 1, count: 2 })).toEqual(["01", "02"]);
  });

  it("creates exactly count names", () => {
    expect(buildRoomNames({ prefix: "K", start: 1, count: 100 })).toHaveLength(100);
  });
});

describe("findNameClashes", () => {
  it("finds names that already exist, ignoring case and spaces", () => {
    expect(findNameClashes(["Kamar 01", "Kamar 02"], [" kamar 01 ", "Kamar 09"])).toEqual(["Kamar 01"]);
  });

  it("returns nothing when there is no overlap", () => {
    expect(findNameClashes(["Kamar 01"], ["Kamar 02"])).toEqual([]);
  });
});

describe("previewRoomNames", () => {
  it("lists a few names in full", () => {
    expect(previewRoomNames(["A 01", "A 02"])).toBe("A 01, A 02");
  });

  it("abbreviates a long list to the first two and the last", () => {
    const names = buildRoomNames({ prefix: "Kamar", start: 1, count: 10 });
    expect(previewRoomNames(names)).toBe("Kamar 01, Kamar 02, … Kamar 10");
  });

  it("is empty for no names", () => {
    expect(previewRoomNames([])).toBe("");
  });
});
