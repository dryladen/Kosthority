// Server-side business rules shared by routers (ADR 0004, 0005, 0007, 0011).
import { and, count, eq, ne } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import type { db as Database } from "@/db";
import { expenses, houses, payments, rentals } from "@/db/schema";

type Db = typeof Database;

/** ADR 0004: a rental ended early stops being billed at today's date, not at its planned move_out. */
export function capMoveOut(
  status: string,
  moveOut: string,
  today: string,
): string {
  const ended = status === "terminated" || status === "completed";
  return ended && moveOut > today ? today : moveOut;
}

const conflict = (message: string) =>
  new TRPCError({ code: "CONFLICT", message });

/** ADR 0005: occupied follows active rentals; maintenance is manual and never overwritten. */
export async function syncRoomStatusFor(db: Db, houseId: string) {
  const [room] = await db
    .select({ status: houses.status })
    .from(houses)
    .where(eq(houses.id, houseId))
    .limit(1);
  if (!room) return;

  const [{ value: activeCount }] = await db
    .select({ value: count() })
    .from(rentals)
    .where(and(eq(rentals.house_id, houseId), eq(rentals.status, "active")));

  const next =
    activeCount > 0
      ? "occupied"
      : room.status === "maintenance"
        ? "maintenance"
        : "available";

  if (next !== room.status) {
    await db.update(houses).set({ status: next }).where(eq(houses.id, houseId));
  }
}

/** ADR 0004/0005: one active rental per room, never in a room under maintenance. */
export async function assertRoomFreeForRental(
  db: Db,
  houseId: string,
  excludeRentalId?: number,
) {
  const [room] = await db
    .select({ status: houses.status })
    .from(houses)
    .where(eq(houses.id, houseId))
    .limit(1);
  if (!room) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Kamar tidak ditemukan.",
    });
  }
  if (room.status === "maintenance") {
    throw conflict(
      "Kamar sedang dalam perawatan. Ubah status kamar dulu sebelum menyewakannya.",
    );
  }

  const conditions = [
    eq(rentals.house_id, houseId),
    eq(rentals.status, "active"),
  ];
  if (excludeRentalId !== undefined) {
    conditions.push(ne(rentals.id, excludeRentalId));
  }
  const [{ value: activeCount }] = await db
    .select({ value: count() })
    .from(rentals)
    .where(and(...conditions));
  if (activeCount > 0) {
    throw conflict(
      "Kamar ini masih punya sewa aktif. Akhiri sewa yang lama dulu.",
    );
  }
}

/** One tenant rents one room at a time: a tenant with an active lease cannot be given another. */
export async function assertTenantHasNoActiveRental(db: Db, tenantId: string) {
  const [{ value: activeCount }] = await db
    .select({ value: count() })
    .from(rentals)
    .where(and(eq(rentals.tenant_id, tenantId), eq(rentals.status, "active")));
  if (activeCount > 0) {
    throw conflict(
      "Penyewa ini sudah menyewa kamar. Akhiri sewanya dulu sebelum menyewakan kamar lain.",
    );
  }
}

/** ADR 0007: payments belong to a rental that is not cancelled and not before move-in. */
export async function assertPaymentAllowed(
  db: Db,
  rentalId: number,
  forMonth: string,
) {
  const [rental] = await db
    .select({ status: rentals.status, move_in: rentals.move_in })
    .from(rentals)
    .where(eq(rentals.id, rentalId))
    .limit(1);
  if (!rental) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Sewa tidak ditemukan.",
    });
  }
  if (rental.status === "cancelled") {
    throw conflict("Sewa ini sudah dibatalkan, pembayaran tidak bisa dicatat.");
  }
  if (forMonth < rental.move_in.slice(0, 7)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Bulan pembayaran tidak boleh sebelum bulan mulai sewa.",
    });
  }
}

/** ADR 0011: refuse to delete while dependent data exists. */
export async function assertDeletable(
  checks: { label: string; run: () => Promise<number> }[],
  subject: string,
) {
  for (const check of checks) {
    const total = await check.run();
    if (total > 0) {
      throw conflict(
        `${subject} tidak bisa dihapus karena masih punya ${check.label} (${total}). Hapus atau pindahkan dulu.`,
      );
    }
  }
}

export const countHouses = async (db: Db, apartmentId: string) =>
  (
    await db
      .select({ v: count() })
      .from(houses)
      .where(eq(houses.apartment_id, apartmentId))
  )[0].v;

export const countApartmentExpenses = async (db: Db, apartmentId: string) =>
  (
    await db
      .select({ v: count() })
      .from(expenses)
      .where(eq(expenses.apartment_id, apartmentId))
  )[0].v;

export const countRentalsForHouse = async (db: Db, houseId: string) =>
  (
    await db
      .select({ v: count() })
      .from(rentals)
      .where(eq(rentals.house_id, houseId))
  )[0].v;

export const countRentalsForTenant = async (db: Db, tenantId: string) =>
  (
    await db
      .select({ v: count() })
      .from(rentals)
      .where(eq(rentals.tenant_id, tenantId))
  )[0].v;

export const countPaymentsForRental = async (db: Db, rentalId: number) =>
  (
    await db
      .select({ v: count() })
      .from(payments)
      .where(eq(payments.rental_id, rentalId))
  )[0].v;

export const countActiveRentalsForHouse = async (db: Db, houseId: string) =>
  (
    await db
      .select({ v: count() })
      .from(rentals)
      .where(and(eq(rentals.house_id, houseId), eq(rentals.status, "active")))
  )[0].v;
