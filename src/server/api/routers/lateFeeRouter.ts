import { z } from "zod";
import { eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { authProcedure, createTRPCRouter } from "../trpc";
import { appSettings, paymentPromises, rentals } from "@/db/schema";
import { rupiahSchema } from "@/utils/schemas/rupiah";

// Late fee settings and payment promises (ADR 0016).
export const lateFeeRouter = createTRPCRouter({
  settings: authProcedure.query(async ({ ctx }) => {
    const [row] = await ctx.db.select().from(appSettings).limit(1);
    return (
      row ?? {
        id: 1,
        late_fee_per_day: "10000",
        late_fee_grace_days: 3,
        late_fee_cap_percent: 100,
      }
    );
  }),

  saveSettings: authProcedure
    .input(
      z.object({
        late_fee_per_day: z
          .string()
          .regex(/^\d+$/, "Denda per hari harus berupa angka"),
        late_fee_grace_days: z.number().int().min(0).max(60),
        late_fee_cap_percent: z.number().int().min(0).max(1000),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .insert(appSettings)
        .values({ id: 1, ...input })
        .onConflictDoUpdate({ target: appSettings.id, set: input });
    }),

  // Per rental: its own rate and grace (null = use the default), or forgive the fee.
  setRentalFee: authProcedure
    .input(
      z.object({
        rental_id: z.number().int().min(1),
        per_day: z.string().regex(/^\d+$/).nullable(),
        grace_days: z.number().int().min(0).max(60).nullable(),
        waived: z.boolean(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .update(rentals)
        .set({
          late_fee_per_day: input.per_day,
          late_fee_grace_days: input.grace_days,
          late_fee_waived: input.waived,
        })
        .where(eq(rentals.id, input.rental_id));
    }),

  createPromise: authProcedure
    .input(
      z.object({
        rental_id: z.number().int().min(1),
        note: z
          .string()
          .trim()
          .min(1, "Tulis janjinya, misalnya: setelah tanah laku"),
        amount: rupiahSchema("Jumlah").optional().or(z.literal("")),
        review_on: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tinjau tidak valid"),
        freeze_fee: z.boolean(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // One promise at a time per rental: a new one replaces the running one.
      await ctx.db
        .update(paymentPromises)
        .set({ status: "broken" })
        .where(eq(paymentPromises.rental_id, input.rental_id));
      await ctx.db.insert(paymentPromises).values({
        rental_id: input.rental_id,
        note: input.note,
        amount: input.amount || null,
        review_on: input.review_on,
        freeze_fee: input.freeze_fee,
      });
    }),

  setPromiseStatus: authProcedure
    .input(
      z.object({
        id: z.number().int().min(1),
        status: z.enum(["kept", "broken"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const updated = await ctx.db
        .update(paymentPromises)
        .set({ status: input.status })
        .where(eq(paymentPromises.id, input.id))
        .returning({ id: paymentPromises.id });
      if (updated.length === 0)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Janji tidak ditemukan.",
        });
    }),
});
