// Names for a batch of rooms created in one go ("Kamar 01" ... "Kamar 10"). Pure so the form preview and the
// server use exactly the same names.

export type BulkRoomPlan = {
  /** Text before the number, e.g. "Kamar". May be empty, then the names are just the numbers. */
  prefix: string;
  /** First number, e.g. 1. */
  start: number;
  /** How many rooms. */
  count: number;
};

/**
 * Numbers are zero-padded to the width of the largest one, with at least two digits, so they sort the way they
 * read: 01 ... 10 rather than 1, 10, 2.
 */
export function buildRoomNames({ prefix, start, count }: BulkRoomPlan): string[] {
  const last = start + count - 1;
  const width = Math.max(2, String(last).length);
  const base = prefix.trim();
  return Array.from({ length: count }, (_, i) => {
    const number = String(start + i).padStart(width, "0");
    return base ? `${base} ${number}` : number;
  });
}

/** Names from a plan that already exist in a building (compared ignoring case and surrounding spaces). */
export function findNameClashes(names: string[], existing: string[]): string[] {
  const taken = new Set(existing.map((name) => name.trim().toLowerCase()));
  return names.filter((name) => taken.has(name.trim().toLowerCase()));
}

/** A short preview of the batch for the form: all names when few, first two and last when many. */
export function previewRoomNames(names: string[]): string {
  if (names.length === 0) return "";
  if (names.length <= 4) return names.join(", ");
  return `${names[0]}, ${names[1]}, … ${names[names.length - 1]}`;
}
