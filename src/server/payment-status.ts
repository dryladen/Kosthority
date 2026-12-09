import { eq, ne } from "drizzle-orm";
import type { db as Database } from "@/db";
import { apartments, houses, payments, rentals, tenants } from "@/db/schema";
import { computeArrears } from "@/lib/arrears";
import { todayJakarta } from "@/lib/dates";
import { toRupiahNumber } from "@/lib/money";

// ADR 0006/0008: every non-cancelled rental, arrears from the single computeArrears function.
// Shared by the report router (screens) and the daily reminder (cron), so both always agree.
export async function getPaymentStatus(db: typeof Database) {
  // The two queries are independent (payments are joined to their rental instead of filtered by fetched ids),
  // so they run side by side: one round trip to the database instead of two in a row.
  const rentalsQuery = db
    .select({
      id: rentals.id,
      house_id: rentals.house_id,
      tenant_id: rentals.tenant_id,
      move_in: rentals.move_in,
      move_out: rentals.move_out,
      monthly_price: rentals.monthly_price,
      status: rentals.status,
      house_name: houses.name,
      apartment_name: apartments.name,
      tenant_name: tenants.name,
      tenant_phone: tenants.phone,
    })
    .from(rentals)
    .innerJoin(houses, eq(rentals.house_id, houses.id))
    .innerJoin(apartments, eq(houses.apartment_id, apartments.id))
    .innerJoin(tenants, eq(rentals.tenant_id, tenants.id))
    .where(ne(rentals.status, "cancelled"));

  const paymentsQuery = db
    .select({
      rental_id: payments.rental_id,
      amount: payments.amount,
      for_month: payments.for_month,
      created_at: payments.created_at,
    })
    .from(payments)
    .innerJoin(rentals, eq(payments.rental_id, rentals.id))
    .where(ne(rentals.status, "cancelled"));

  const [rawRentals, rentalPaymentsAll] = await Promise.all([rentalsQuery, paymentsQuery]);

  const typedRentals = rawRentals.map((r) => ({
    id: r.id,
    house_id: r.house_id,
    tenant_id: r.tenant_id,
    move_in: r.move_in,
    move_out: r.move_out,
    monthly_price: r.monthly_price,
    status: r.status,
    houses: {
      name: r.house_name,
      apartments: {
        name: r.apartment_name,
      },
    },
    tenants: {
      name: r.tenant_name ?? "",
      phone: r.tenant_phone ?? "",
    },
  }));

  const today = todayJakarta();

  return typedRentals.map((rental) => {
    const rentalPayments = rentalPaymentsAll.filter((p) => p.rental_id === rental.id);
    const monthlyPrice = toRupiahNumber(rental.monthly_price);

    const arrears = computeArrears({
      moveIn: rental.move_in,
      moveOut: rental.move_out,
      monthlyPrice,
      payments: rentalPayments.map((p) => ({
        amount: toRupiahNumber(p.amount),
      })),
      today,
    });

    const lastPaymentAt = rentalPayments.reduce<string | null>(
      (latest, p) => (latest === null || p.created_at > latest ? p.created_at : latest),
      null
    );

    return {
      rental,
      monthlyPrice,
      totalPaid: arrears.totalPaid,
      // Legacy shape kept for existing pages: expected = due so far, balance < 0 means behind.
      expectedTotal: arrears.totalDue,
      balance: arrears.totalPaid - arrears.totalDue,
      totalMonthsRented: arrears.months.filter((m) => m.dueDate < today).length,
      paidMonths: arrears.months.filter((m) => m.status === "lunas").length,
      missingMonths: arrears.missingMonths,
      partialPaymentMonths: arrears.partialPaymentMonths,
      status:
        arrears.status === "menunggak"
          ? ("behind" as const)
          : arrears.status === "lebih_bayar"
            ? ("overpaid" as const)
            : ("current" as const),
      lastPaymentAt,
      // New in ADR 0008.
      outstanding: arrears.outstanding,
      credit: arrears.credit,
      lateDays: arrears.lateDays,
      oldestUnpaidMonth: arrears.oldestUnpaidMonth,
      arrears,
    };
  });
}
