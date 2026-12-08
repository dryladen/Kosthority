import { z } from "zod";
import { and, asc, eq, gte, inArray, lt, lte, ne } from "drizzle-orm";
import { authProcedure, createTRPCRouter } from "../trpc";
import {
  apartments,
  expenses,
  houses,
  payments,
  rentals,
  tenants,
} from "@/db/schema";
import { computeArrears } from "@/lib/arrears";
import { todayJakarta } from "@/lib/dates";
import { toRupiahNumber } from "@/lib/money";

export const reportRouter = createTRPCRouter({
  // ADR 0006/0008: every non-cancelled rental, arrears from the single computeArrears function.
  paymentStatus: authProcedure.query(async ({ ctx }) => {
    const rawRentals = await ctx.db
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

    const rentalIds = typedRentals.map((r) => r.id);
    const rentalPaymentsAll =
      rentalIds.length > 0
        ? await ctx.db
            .select({
              rental_id: payments.rental_id,
              amount: payments.amount,
              for_month: payments.for_month,
              created_at: payments.created_at,
            })
            .from(payments)
            .where(inArray(payments.rental_id, rentalIds))
        : [];

    const today = todayJakarta();

    return typedRentals.map((rental) => {
      const rentalPayments = rentalPaymentsAll.filter(
        (p) => p.rental_id === rental.id
      );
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
  }),

  rentalPaymentDetail: authProcedure
    .input(z.string().min(1, "Rental ID is required"))
    .query(async ({ ctx, input }) => {
      const rentalId = Number(input);

      const [rawRental] = await ctx.db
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
        .where(eq(rentals.id, rentalId))
        .limit(1);

      if (!rawRental) throw new Error("Rental not found");

      const typedRental = {
        id: rawRental.id,
        house_id: rawRental.house_id,
        tenant_id: rawRental.tenant_id,
        move_in: rawRental.move_in,
        move_out: rawRental.move_out,
        monthly_price: rawRental.monthly_price,
        status: rawRental.status,
        houses: {
          name: rawRental.house_name,
          apartments: {
            name: rawRental.apartment_name,
          },
        },
        tenants: {
          name: rawRental.tenant_name ?? "",
          phone: rawRental.tenant_phone ?? "",
        },
      };

      const rentalPayments = await ctx.db
        .select({
          id: payments.id,
          amount: payments.amount,
          for_month: payments.for_month,
          note: payments.note,
          created_at: payments.created_at,
        })
        .from(payments)
        .where(eq(payments.rental_id, rentalId))
        .orderBy(asc(payments.for_month));

      const arrears = computeArrears({
        moveIn: typedRental.move_in,
        moveOut: typedRental.move_out,
        monthlyPrice: toRupiahNumber(typedRental.monthly_price),
        payments: rentalPayments.map((p) => ({
          amount: toRupiahNumber(p.amount),
        })),
        today: todayJakarta(),
      });

      return {
        rental: typedRental,
        payments: rentalPayments,
        arrears,
      };
    }),

  financialReport: authProcedure
    .input(
      z.object({
        apartment_id: z.string().optional(),
        year: z.number().min(2020).max(2100),
        month: z.number().min(1).max(12),
      })
    )
    .query(async ({ ctx, input }) => {
      const startDate = new Date(Date.UTC(input.year, input.month - 1, 1))
        .toISOString()
        .split("T")[0];
      const endDate = new Date(Date.UTC(input.year, input.month, 0))
        .toISOString()
        .split("T")[0];

      const monthStart = `${input.year}-${String(input.month).padStart(2, "0")}-01`;
      const nextMonthStart =
        input.month === 12
          ? `${input.year + 1}-01-01`
          : `${input.year}-${String(input.month + 1).padStart(2, "0")}-01`;

      const paymentConditions = [
        gte(payments.for_month, monthStart),
        lt(payments.for_month, nextMonthStart),
      ];
      if (input.apartment_id) {
        paymentConditions.push(eq(houses.apartment_id, input.apartment_id));
      }

      const rawPayments = await ctx.db
        .select({
          amount: payments.amount,
          for_month: payments.for_month,
          monthly_price: rentals.monthly_price,
          apartment_id: houses.apartment_id,
          apartment_name: apartments.name,
        })
        .from(payments)
        .innerJoin(rentals, eq(payments.rental_id, rentals.id))
        .innerJoin(houses, eq(rentals.house_id, houses.id))
        .innerJoin(apartments, eq(houses.apartment_id, apartments.id))
        .where(and(...paymentConditions));

      const typedPayments = rawPayments.map((p) => ({
        amount: p.amount,
        for_month: p.for_month,
        rentals: {
          monthly_price: p.monthly_price,
          houses: {
            apartment_id: p.apartment_id,
            apartments: {
              name: p.apartment_name,
            },
          },
        },
      }));

      const expenseConditions = [
        gte(expenses.expense_date, startDate),
        lte(expenses.expense_date, endDate),
      ];
      if (input.apartment_id) {
        expenseConditions.push(eq(expenses.apartment_id, input.apartment_id));
      }

      const typedExpenses = await ctx.db
        .select({
          amount: expenses.amount,
          category: expenses.category,
          description: expenses.description,
          expense_date: expenses.expense_date,
          apartment_id: expenses.apartment_id,
          apartments: {
            name: apartments.name,
          },
        })
        .from(expenses)
        .innerJoin(apartments, eq(expenses.apartment_id, apartments.id))
        .where(and(...expenseConditions));

      const totalIncome = typedPayments.reduce(
        (sum, payment) => sum + toRupiahNumber(payment.amount),
        0
      );
      const totalExpenses = typedExpenses.reduce(
        (sum, expense) => sum + toRupiahNumber(expense.amount),
        0
      );
      const netIncome = totalIncome - totalExpenses;

      const apartmentReports: Record<
        string,
        {
          apartmentName: string;
          income: number;
          expenses: number;
          netIncome: number;
          expensesByCategory: Record<string, number>;
        }
      > = {};

      if (!input.apartment_id) {
        typedPayments.forEach((payment) => {
          const apartmentName = payment.rentals.houses.apartments.name;
          if (!apartmentReports[apartmentName]) {
            apartmentReports[apartmentName] = {
              apartmentName,
              income: 0,
              expenses: 0,
              netIncome: 0,
              expensesByCategory: {},
            };
          }
          apartmentReports[apartmentName].income += toRupiahNumber(payment.amount);
        });

        typedExpenses.forEach((expense) => {
          const apartmentName = expense.apartments.name;
          if (!apartmentReports[apartmentName]) {
            apartmentReports[apartmentName] = {
              apartmentName,
              income: 0,
              expenses: 0,
              netIncome: 0,
              expensesByCategory: {},
            };
          }
          apartmentReports[apartmentName].expenses += toRupiahNumber(expense.amount);

          if (!apartmentReports[apartmentName].expensesByCategory[expense.category]) {
            apartmentReports[apartmentName].expensesByCategory[expense.category] = 0;
          }
          apartmentReports[apartmentName].expensesByCategory[expense.category] +=
            toRupiahNumber(expense.amount);
        });

        Object.values(apartmentReports).forEach((report) => {
          report.netIncome = report.income - report.expenses;
        });
      }

      const expensesByCategory = typedExpenses.reduce(
        (acc, expense) => {
          if (!acc[expense.category]) {
            acc[expense.category] = 0;
          }
          acc[expense.category] += toRupiahNumber(expense.amount);
          return acc;
        },
        {} as Record<string, number>
      );

      return {
        totalIncome,
        totalExpenses,
        netIncome,
        expensesByCategory,
        apartmentReports: Object.values(apartmentReports),
        payments: typedPayments,
        expenses: typedExpenses,
        period: {
          year: input.year,
          month: input.month,
          startDate,
          endDate,
        },
      };
    }),
});
