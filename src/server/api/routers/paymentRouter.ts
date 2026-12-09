import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { authProcedure, createTRPCRouter } from "../trpc";
import { apartments, houses, payments, rentals, tenants } from "@/db/schema";
import { paymentSchema } from "@/utils/schemas/payment";
import { assertPaymentAllowed } from "@/server/rules";
import { TRPCError } from "@trpc/server";

export const paymentRouter = createTRPCRouter({
  list: authProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({
        id: payments.id,
        rental_id: payments.rental_id,
        amount: payments.amount,
        kind: payments.kind,
        note: payments.note,
        for_month: payments.for_month,
        created_at: payments.created_at,
        monthly_price: rentals.monthly_price,
        house_name: houses.name,
        apartment_name: apartments.name,
        tenant_name: tenants.name,
        tenant_phone: tenants.phone,
      })
      .from(payments)
      .innerJoin(rentals, eq(payments.rental_id, rentals.id))
      .innerJoin(houses, eq(rentals.house_id, houses.id))
      .innerJoin(apartments, eq(houses.apartment_id, apartments.id))
      .innerJoin(tenants, eq(rentals.tenant_id, tenants.id))
      .orderBy(desc(payments.for_month));

    return rows.map((row) => ({
      id: row.id,
      rental_id: row.rental_id,
      amount: row.amount,
      kind: row.kind as "rent" | "fee",
      note: row.note ?? undefined,
      for_month: row.for_month,
      created_at: row.created_at,
      rentals: {
        monthly_price: row.monthly_price,
        houses: {
          name: row.house_name,
          apartments: {
            name: row.apartment_name,
          },
        },
        tenants: {
          name: row.tenant_name ?? "",
          phone: row.tenant_phone ?? "",
        },
      },
    }));
  }),

  getById: authProcedure
    .input(z.string().min(1, "ID is required"))
    .query(async ({ ctx, input }) => {
      const paymentId = Number(input);
      const [row] = await ctx.db
        .select({
          id: payments.id,
          rental_id: payments.rental_id,
          amount: payments.amount,
          kind: payments.kind,
          note: payments.note,
          for_month: payments.for_month,
          created_at: payments.created_at,
          monthly_price: rentals.monthly_price,
          house_name: houses.name,
          apartment_name: apartments.name,
          tenant_name: tenants.name,
          tenant_phone: tenants.phone,
        })
        .from(payments)
        .innerJoin(rentals, eq(payments.rental_id, rentals.id))
        .innerJoin(houses, eq(rentals.house_id, houses.id))
        .innerJoin(apartments, eq(houses.apartment_id, apartments.id))
        .innerJoin(tenants, eq(rentals.tenant_id, tenants.id))
        .where(eq(payments.id, paymentId))
        .limit(1);

      if (!row) throw new Error("Payment not found");
      return {
        id: row.id,
        rental_id: row.rental_id,
        amount: row.amount,
        kind: row.kind as "rent" | "fee",
        note: row.note ?? undefined,
        for_month: row.for_month,
        created_at: row.created_at,
        rentals: {
          monthly_price: row.monthly_price,
          houses: {
            name: row.house_name,
            apartments: {
              name: row.apartment_name,
            },
          },
          tenants: {
            name: row.tenant_name ?? "",
            phone: row.tenant_phone ?? "",
          },
        },
      };
    }),

  getByRentalId: authProcedure
    .input(z.string().min(1, "Rental ID is required"))
    .query(async ({ ctx, input }) => {
      const rentalId = Number(input);
      const rows = await ctx.db
        .select({
          id: payments.id,
          rental_id: payments.rental_id,
          amount: payments.amount,
          kind: payments.kind,
          note: payments.note,
          for_month: payments.for_month,
          created_at: payments.created_at,
        })
        .from(payments)
        .where(eq(payments.rental_id, rentalId))
        .orderBy(desc(payments.for_month));

      return rows.map((row) => ({
        ...row,
        note: row.note ?? undefined,
      }));
    }),

  create: authProcedure
    .input(paymentSchema)
    .mutation(async ({ ctx, input }) => {
      await assertPaymentAllowed(ctx.db, input.rental_id, input.for_month);
      const forMonthDate = `${input.for_month}-01`;

      const data = await ctx.db
        .insert(payments)
        .values({
          user_id: ctx.user.id,
          rental_id: input.rental_id,
          amount: input.amount,
          kind: input.kind ?? "rent",
          note: input.note,
          for_month: forMonthDate,
        })
        .returning();

      return data;
    }),

  update: authProcedure
    .input(paymentSchema)
    .mutation(async ({ ctx, input }) => {
      if (!input.id) throw new Error("ID is required");

      const [existing] = await ctx.db
        .select({ rental_id: payments.rental_id })
        .from(payments)
        .where(eq(payments.id, input.id))
        .limit(1);
      if (!existing) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Pembayaran tidak ditemukan." });
      }
      if (existing.rental_id !== input.rental_id) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Pembayaran tidak bisa dipindahkan ke sewa lain. Hapus lalu catat ulang.",
        });
      }

      await assertPaymentAllowed(ctx.db, input.rental_id, input.for_month);
      const forMonthDate = `${input.for_month}-01`;

      const data = await ctx.db
        .update(payments)
        .set({
          rental_id: input.rental_id,
          amount: input.amount,
          kind: input.kind ?? "rent",
          note: input.note,
          for_month: forMonthDate,
        })
        .where(eq(payments.id, input.id))
        .returning();

      return data;
    }),

  delete: authProcedure
    .input(z.number().min(1, "ID is required"))
    .mutation(async ({ ctx, input }) => {
      const data = await ctx.db
        .delete(payments)
        .where(eq(payments.id, input))
        .returning();

      return data;
    }),
});
