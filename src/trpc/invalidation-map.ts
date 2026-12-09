/** The kind of record a mutation changed. */
export type ChangeDomain =
  | "payment"
  | "rental"
  | "room"
  | "tenant"
  | "apartment"
  | "expense"
  | "note";

export type QueryGroup = ChangeDomain | "report";

/**
 * Which cached query groups each change makes stale. Money screens read from `report` (arrears, financial
 * report), so anything that moves money or who owes it must invalidate it.
 *
 * - payment: changes arrears and income.
 * - rental: changes who owes what and room status.
 * - room: price and status feed rentals and arrears.
 * - tenant: names show up in rentals and the arrears list.
 * - apartment: deleting a building cascades to rooms, rentals, payments, expenses and notes.
 * - expense: changes the financial report only.
 * - note: stands alone.
 */
export const AFFECTED: Record<ChangeDomain, QueryGroup[]> = {
  payment: ["payment", "report", "rental"],
  rental: ["rental", "room", "report", "payment", "tenant"],
  room: ["room", "rental", "report", "apartment"],
  tenant: ["tenant", "rental", "report"],
  apartment: ["apartment", "room", "rental", "payment", "report", "expense", "note"],
  expense: ["expense", "report"],
  note: ["note"],
};
