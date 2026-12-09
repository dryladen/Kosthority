import { describe, expect, it } from "vitest";
import { memoizeCalls } from "./memoize";

function makeCaller() {
  const calls: string[] = [];
  const caller = {
    room: {
      list: async () => {
        calls.push("room.list");
        return ["A-01"];
      },
    },
    report: {
      detail: async (id: string) => {
        calls.push(`report.detail:${id}`);
        return { id };
      },
    },
  };
  return { caller, calls };
}

describe("memoizeCalls", () => {
  it("runs the same procedure once per request and shares the result", async () => {
    const { caller, calls } = makeCaller();
    const store = new Map<string, Promise<unknown>>();
    const memo = memoizeCalls(caller, () => store);

    const [a, b] = await Promise.all([memo.room.list(), memo.room.list()]);

    expect(calls).toEqual(["room.list"]);
    expect(a).toBe(b);
  });

  it("keeps different inputs and different procedures apart", async () => {
    const { caller, calls } = makeCaller();
    const store = new Map<string, Promise<unknown>>();
    const memo = memoizeCalls(caller, () => store);

    await memo.report.detail("1");
    await memo.report.detail("2");
    await memo.report.detail("1");
    await memo.room.list();

    expect(calls).toEqual(["report.detail:1", "report.detail:2", "room.list"]);
  });

  it("does not share results between requests (a new store per request)", async () => {
    const { caller, calls } = makeCaller();
    const first = memoizeCalls(caller, () => new Map());
    const second = memoizeCalls(caller, () => new Map());

    await first.room.list();
    await second.room.list();

    expect(calls).toEqual(["room.list", "room.list"]);
  });

  it("keeps rejections shared too, so a failing query is not retried within the render", async () => {
    let attempts = 0;
    const caller = {
      broken: async () => {
        attempts += 1;
        throw new Error("boom");
      },
    };
    const store = new Map<string, Promise<unknown>>();
    const memo = memoizeCalls(caller, () => store);

    await expect(memo.broken()).rejects.toThrow("boom");
    await expect(memo.broken()).rejects.toThrow("boom");
    expect(attempts).toBe(1);
  });
});
