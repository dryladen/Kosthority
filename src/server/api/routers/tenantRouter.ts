import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { authProcedure, createTRPCRouter } from "../trpc";
import { apartments, houses, rentals, tenants } from "@/db/schema";
import { Tenant } from "@/utils/types";
import { tenantSchema } from "@/utils/schemas/tenant";
import {
  createUploadSignature,
  destroyKtp,
  isKtpPublicId,
} from "@/server/cloudinary";
import { assertDeletable, countRentalsForTenant } from "@/server/rules";

export const tenantRouter = createTRPCRouter({
  list: authProcedure.query(async ({ ctx }) => {
    // The rooms each tenant rents now (active leases), so the list shows who is linked to which room.
    const activeRentals = ctx.db
      .select({
        tenant_id: rentals.tenant_id,
        room: houses.name,
        building: apartments.name,
      })
      .from(rentals)
      .innerJoin(houses, eq(rentals.house_id, houses.id))
      .innerJoin(apartments, eq(houses.apartment_id, apartments.id))
      .where(eq(rentals.status, "active"));
    const [data, active] = await Promise.all([
      ctx.db
        .select({
          id: tenants.id,
          name: tenants.name,
          phone: tenants.phone,
          ktp_address: tenants.ktp_address,
          ktp_public_id: tenants.ktp_public_id,
          note: tenants.note,
          created_at: tenants.created_at,
          user_id: tenants.user_id,
        })
        .from(tenants),
      activeRentals,
    ]);
    return data.map((tenant) => ({
      ...tenant,
      rooms: active
        .filter((row) => row.tenant_id === tenant.id)
        .map((row) => ({ name: row.room, building: row.building })),
    })) as unknown as Tenant[];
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
          ktp_public_id: tenants.ktp_public_id,
          note: tenants.note,
          created_at: tenants.created_at,
        })
        .from(tenants)
        .where(eq(tenants.id, input))
        .limit(1);

      if (!data) throw new Error("Tenant not found");
      return data;
    }),

  ktpUploadSignature: authProcedure.mutation(() => createUploadSignature()),

  setKtp: authProcedure
    .input(
      z.object({
        id: z.string().min(1),
        publicId: z.string().refine(isKtpPublicId, "Foto tidak valid"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const [current] = await ctx.db
        .select({ ktp: tenants.ktp_public_id })
        .from(tenants)
        .where(eq(tenants.id, input.id))
        .limit(1);
      if (!current) throw new Error("Penyewa tidak ditemukan");
      await ctx.db
        .update(tenants)
        .set({ ktp_public_id: input.publicId })
        .where(eq(tenants.id, input.id));
      if (current.ktp && current.ktp !== input.publicId)
        await destroyKtp(current.ktp).catch(() => undefined);
    }),

  removeKtp: authProcedure
    .input(z.string().min(1))
    .mutation(async ({ ctx, input }) => {
      const [current] = await ctx.db
        .select({ ktp: tenants.ktp_public_id })
        .from(tenants)
        .where(eq(tenants.id, input))
        .limit(1);
      await ctx.db
        .update(tenants)
        .set({ ktp_public_id: null })
        .where(eq(tenants.id, input));
      if (current?.ktp) await destroyKtp(current.ktp).catch(() => undefined);
    }),

  create: authProcedure.input(tenantSchema).mutation(async ({ ctx, input }) => {
    const data = await ctx.db
      .insert(tenants)
      .values({
        user_id: ctx.user.id,
        name: input.name,
        phone: input.phone,
        ktp_address: input.ktp_address,
        ktp_public_id: input.ktp_public_id ?? null,
        note: input.note,
      })
      .returning();
    return data;
  }),

  update: authProcedure.input(tenantSchema).mutation(async ({ ctx, input }) => {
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
        "Penyewa",
      );

      const data = await ctx.db
        .delete(tenants)
        .where(eq(tenants.id, input))
        .returning();
      const ktp = data[0]?.ktp_public_id;
      if (ktp) await destroyKtp(ktp).catch(() => undefined);
      return data;
    }),
});
