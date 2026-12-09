import { z } from "zod";
import { eq } from "drizzle-orm";
import { authProcedure, createTRPCRouter } from "../trpc";
import { apartments, houses, rentals, tenants } from "@/db/schema";
import { Rental } from "@/utils/types";
import { assignToRoomSchema, rentalSchema } from "@/utils/schemas/rental";
import { randomUUID } from "node:crypto";
import {
  assertDeletable,
  assertRoomFreeForRental,
  assertTenantHasNoActiveRental,
  countPaymentsForRental,
  syncRoomStatusFor,
  capMoveOut,
} from "@/server/rules";
import { todayJakarta } from "@/lib/dates";

export const rentalRouter = createTRPCRouter({
  list: authProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({
        id: rentals.id,
        house_id: rentals.house_id,
        tenant_id: rentals.tenant_id,
        move_in: rentals.move_in,
        move_out: rentals.move_out,
        monthly_price: rentals.monthly_price,
        status: rentals.status,
        note: rentals.note,
        created_at: rentals.created_at,
        house_name: houses.name,
        apartment_name: apartments.name,
        tenant_name: tenants.name,
        tenant_phone: tenants.phone,
      })
      .from(rentals)
      .innerJoin(houses, eq(rentals.house_id, houses.id))
      .innerJoin(apartments, eq(houses.apartment_id, apartments.id))
      .innerJoin(tenants, eq(rentals.tenant_id, tenants.id));

    return rows.map((row) => ({
      id: row.id,
      house_id: row.house_id,
      tenant_id: row.tenant_id,
      move_in: row.move_in,
      move_out: row.move_out,
      monthly_price: row.monthly_price,
      status: row.status as Rental["status"],
      note: row.note ?? undefined,
      created_at: row.created_at,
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
    }));
  }),

  getById: authProcedure
    .input(z.string().min(1, "ID is required"))
    .query(async ({ ctx, input }) => {
      const rentalId = Number(input);
      const [row] = await ctx.db
        .select({
          id: rentals.id,
          house_id: rentals.house_id,
          tenant_id: rentals.tenant_id,
          move_in: rentals.move_in,
          move_out: rentals.move_out,
          monthly_price: rentals.monthly_price,
          status: rentals.status,
          note: rentals.note,
          created_at: rentals.created_at,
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

      if (!row) throw new Error("Rental not found");
      return {
        id: row.id,
        house_id: row.house_id,
        tenant_id: row.tenant_id,
        move_in: row.move_in,
        move_out: row.move_out,
        monthly_price: row.monthly_price,
        status: row.status as Rental["status"],
        note: row.note ?? undefined,
        created_at: row.created_at,
        house: {
          name: row.house_name,
          apartments: {
            name: row.apartment_name,
          },
        },
        tenants: {
          name: row.tenant_name ?? "",
          phone: row.tenant_phone ?? "",
        },
      };
    }),

  getByTenantId: authProcedure
    .input(z.string().min(1, "Tenant ID is required"))
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db
        .select({
          id: rentals.id,
          house_id: rentals.house_id,
          tenant_id: rentals.tenant_id,
          move_in: rentals.move_in,
          move_out: rentals.move_out,
          monthly_price: rentals.monthly_price,
          status: rentals.status,
          note: rentals.note,
          created_at: rentals.created_at,
          house_name: houses.name,
        })
        .from(rentals)
        .innerJoin(houses, eq(rentals.house_id, houses.id))
        .where(eq(rentals.tenant_id, input));

      return rows.map((row) => ({
        id: row.id,
        house_id: row.house_id,
        tenant_id: row.tenant_id,
        move_in: row.move_in,
        move_out: row.move_out,
        monthly_price: row.monthly_price,
        status: row.status as Rental["status"],
        note: row.note ?? undefined,
        created_at: row.created_at,
        house: {
          name: row.house_name,
        },
      }));
    }),

  create: authProcedure.input(rentalSchema).mutation(async ({ ctx, input }) => {
    if (input.status === "active") {
      await assertRoomFreeForRental(ctx.db, input.house_id);
      await assertTenantHasNoActiveRental(ctx.db, input.tenant_id);
    }

    const data = await ctx.db
      .insert(rentals)
      .values({
        user_id: ctx.user.id,
        house_id: input.house_id,
        tenant_id: input.tenant_id,
        move_in: input.move_in,
        move_out: input.move_out,
        monthly_price: input.monthly_price,
        status: input.status || "active",
        note: input.note,
      })
      .returning();

    await syncRoomStatusFor(ctx.db, input.house_id);

    return data;
  }),

  // Fill a room in one step: an existing tenant, or a new one created together with the lease. A new tenant and the
  // lease are written in one batch, so a failed lease never leaves a stray tenant behind.
  assignToRoom: authProcedure
    .input(assignToRoomSchema)
    .mutation(async ({ ctx, input }) => {
      await assertRoomFreeForRental(ctx.db, input.house_id);
      if (input.tenant_id)
        await assertTenantHasNoActiveRental(ctx.db, input.tenant_id);

      const lease = {
        user_id: ctx.user.id,
        house_id: input.house_id,
        move_in: input.move_in,
        move_out: input.move_out,
        monthly_price: input.monthly_price,
        status: "active",
      };

      let tenantId = input.tenant_id;
      if (input.new_tenant) {
        tenantId = randomUUID();
        await ctx.db.batch([
          ctx.db.insert(tenants).values({
            id: tenantId,
            user_id: ctx.user.id,
            name: input.new_tenant.name,
            phone: input.new_tenant.phone || null,
          ktp_public_id: input.new_tenant.ktp_public_id ?? null,
          }),
          ctx.db.insert(rentals).values({ ...lease, tenant_id: tenantId }),
        ]);
      } else if (tenantId) {
        await ctx.db.insert(rentals).values({ ...lease, tenant_id: tenantId });
      }

      await syncRoomStatusFor(ctx.db, input.house_id);
      return { ok: true };
    }),

  update: authProcedure.input(rentalSchema).mutation(async ({ ctx, input }) => {
    if (!input.id) throw new Error("ID is required");

    const [oldRental] = await ctx.db
      .select({ house_id: rentals.house_id })
      .from(rentals)
      .where(eq(rentals.id, input.id))
      .limit(1);

    if (!oldRental) throw new Error("Rental not found");

    if (input.status === "active") {
      await assertRoomFreeForRental(ctx.db, input.house_id, input.id);
    }

    const data = await ctx.db
      .update(rentals)
      .set({
        house_id: input.house_id,
        tenant_id: input.tenant_id,
        move_in: input.move_in,
        move_out: capMoveOut(input.status, input.move_out, todayJakarta()),
        monthly_price: input.monthly_price,
        status: input.status,
        note: input.note,
      })
      .where(eq(rentals.id, input.id))
      .returning();

    await syncRoomStatusFor(ctx.db, input.house_id);
    if (oldRental.house_id !== input.house_id) {
      await syncRoomStatusFor(ctx.db, oldRental.house_id);
    }

    return data;
  }),

  updateStatus: authProcedure
    .input(
      z.object({
        id: z.string().min(1, "ID is required"),
        status: z.enum(["active", "completed", "terminated", "cancelled"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const rentalId = Number(input.id);

      const [rental] = await ctx.db
        .select({
          house_id: rentals.house_id,
          status: rentals.status,
          move_out: rentals.move_out,
        })
        .from(rentals)
        .where(eq(rentals.id, rentalId))
        .limit(1);

      if (!rental) throw new Error("Rental not found");

      if (input.status === "active" && rental.status !== "active") {
        await assertRoomFreeForRental(ctx.db, rental.house_id, rentalId);
      }

      const data = await ctx.db
        .update(rentals)
        .set({
          status: input.status,
          move_out: capMoveOut(input.status, rental.move_out, todayJakarta()),
        })
        .where(eq(rentals.id, rentalId))
        .returning();

      await syncRoomStatusFor(ctx.db, rental.house_id);

      return data;
    }),

  delete: authProcedure
    .input(z.string().min(1, "ID is required"))
    .mutation(async ({ ctx, input }) => {
      const rentalId = Number(input);

      const [rental] = await ctx.db
        .select({ house_id: rentals.house_id })
        .from(rentals)
        .where(eq(rentals.id, rentalId))
        .limit(1);

      if (!rental) throw new Error("Rental not found");

      await assertDeletable(
        [
          {
            label:
              "pembayaran tercatat (ubah status sewa menjadi Dibatalkan sebagai gantinya)",
            run: () => countPaymentsForRental(ctx.db, rentalId),
          },
        ],
        "Sewa",
      );

      const data = await ctx.db
        .delete(rentals)
        .where(eq(rentals.id, rentalId))
        .returning();

      await syncRoomStatusFor(ctx.db, rental.house_id);

      return data;
    }),
});
