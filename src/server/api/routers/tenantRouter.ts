import { z } from "zod";
import { eq } from "drizzle-orm";
import { authProcedure, createTRPCRouter } from "../trpc";
import { tenants } from "@/db/schema";
import { Tenant } from "@/utils/types";
import { tenantSchema } from "@/utils/schemas/tenant";
import { assertDeletable, countRentalsForTenant } from "@/server/rules";

export const tenantRouter = createTRPCRouter({
  list: authProcedure.query(async ({ ctx }) => {
    const data = await ctx.db
      .select({
        id: tenants.id,
        name: tenants.name,
        phone: tenants.phone,
        ktp_address: tenants.ktp_address,
        note: tenants.note,
        created_at: tenants.created_at,
        user_id: tenants.user_id,
      })
      .from(tenants);
    return data as unknown as Tenant[];
  }),

  getById: authProcedure
    .input(z.string().min(1, "ID is required"))
    .query(async ({ ctx, input }) => {
      const [data] = await ctx.db
        .select({
          id: tenants.id,
          name: tenants.name,
          phone: tenants.phone,
          ktp_address: tenants.ktp_address,
          note: tenants.note,
          created_at: tenants.created_at,
        })
        .from(tenants)
        .where(eq(tenants.id, input))
        .limit(1);

      if (!data) throw new Error("Tenant not found");
      return data;
    }),

  create: authProcedure
    .input(tenantSchema)
    .mutation(async ({ ctx, input }) => {
      const data = await ctx.db
        .insert(tenants)
        .values({
          user_id: ctx.user.id,
          name: input.name,
          phone: input.phone,
          ktp_address: input.ktp_address,
          note: input.note,
        })
        .returning();
      return data;
    }),

  update: authProcedure
    .input(tenantSchema)
    .mutation(async ({ ctx, input }) => {
      if (!input.id) throw new Error("ID is required");
      const data = await ctx.db
        .update(tenants)
        .set({
          name: input.name,
          phone: input.phone,
          ktp_address: input.ktp_address,
          note: input.note,
        })
        .where(eq(tenants.id, input.id))
        .returning();
      return data;
    }),

  delete: authProcedure
    .input(z.string().min(1, "ID is required"))
    .mutation(async ({ ctx, input }) => {
      await assertDeletable(
        [
          {
            label: "riwayat sewa",
            run: () => countRentalsForTenant(ctx.db, input),
          },
        ],
        "Penyewa"
      );

      const data = await ctx.db
        .delete(tenants)
        .where(eq(tenants.id, input))
        .returning();
      return data;
    }),
});
