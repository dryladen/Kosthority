/**
 * Wrap a nested caller (`caller.room.list(input)`) so that, for as long as `getStore()` returns the same Map,
 * calling the same procedure path with the same arguments runs it once and every caller shares the promise.
 * Pure and framework-free so it can be tested; `server.ts` hands it a per-request store.
 */
export function memoizeCalls<T extends object>(
  target: T,
  getStore: () => Map<string, Promise<unknown>>,
  path: string[] = []
): T {
  return new Proxy(target, {
    get(obj, prop, receiver) {
      const value = Reflect.get(obj, prop, receiver);
      if (typeof prop !== "string") return value;
      if (typeof value === "function" || (typeof value === "object" && value !== null)) {
        return memoizeCalls(value as object, getStore, [...path, prop]);
      }
      return value;
    },
    apply(fn, thisArg, args) {
      const key = `${path.join(".")}:${JSON.stringify(args)}`;
      const store = getStore();
      const hit = store.get(key);
      if (hit) return hit;
      const result = Reflect.apply(fn as (...a: unknown[]) => unknown, thisArg, args) as Promise<unknown>;
      store.set(key, result);
      return result;
    },
  });
}
