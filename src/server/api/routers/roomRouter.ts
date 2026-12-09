import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { authProcedure, createTRPCRouter } from "../trpc";
import { apartments, houses, rentals, tenants } from "@/db/schema";
import { Room } from "@/utils/types";
import { bulkRoomSchema, roomSchema } from "@/utils/schemas/room";
import { buildRoomNames, findNameClashes } from "@/lib/bulk-rooms";
import { TRPCError } from "@trpc/server";
import {
  assertDeletable,
  countActiveRentalsForHouse,
  countRentalsForHouse,
  syncRoomStatusFor,
} from "@/server/rules";

export const roomRouter = createTRPCRouter({
  list: authProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({
        id: houses.id,
        name: houses.name,
        status: houses.status,
        price: houses.price,
        apartment_id: houses.apartment_id,
        created_at: houses.created_at,
        apartments: {
          name: apartments.name,
        },
        // The current tenant: the one with the active lease (a room has at most one, ADR 0004).
        tenantName: tenants.name,
      })
      .from(houses)
      .innerJoin(apartments, eq(houses.apartment_id, apartments.id))
      .leftJoin(rentals, and(eq(rentals.house_id, houses.id), eq(rentals.status, "active")))
      .leftJoin(tenants, eq(rentals.tenant_id, tenants.id));

    return rows as unknown as (Room & { apartments: { name: string } })[];
  }),

  getById: authProcedure
    .input(z.string().min(1, "ID is required"))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({
          id: houses.id,
          name: houses.name,
          status: houses.status,
          price: houses.price,
          apartment_id: houses.apartment_id,
          created_at: houses.created_at,
          apartments: {
            name: apartments.name,
          },
        })
        .from(houses)
        .innerJoin(apartments, eq(houses.apartment_id, apartments.id))
        .where(eq(houses.id, input))
        .limit(1);

      if (!row) throw new Error("Room not found");
      return row as unknown as Room & { apartments: { name: string } };
    }),

  getByApartmentId: authProcedure
    .input(z.string().min(1, "Apartment ID is required"))
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db
        .select({
          id: houses.id,
          name: houses.name,
          status: houses.status,
          price: houses.price,
          apartment_id: houses.apartment_id,
          created_at: houses.created_at,
        })
        .from(houses)
        .where(eq(houses.apartment_id, input));

      return rows as Room[];
    }),

  create: authProcedure
    .input(roomSchema)
    .mutation(async ({ ctx, input }) => {
      const data = await ctx.db
        .insert(houses)
        .values({
          user_id: ctx.user.id,
          name: input.name,
          status: input.status,
          price: input.price,
          apartment_id: input.apartment_id,
        })
        .returning();
      // A new room has no rentals yet, so it can only be available or maintenance.
      if (data[0]) await syncRoomStatusFor(ctx.db, data[0].id);
      return data;
    }),

  // First-time setup: create a whole row of rooms in one go (Kamar 01 ... Kamar 10). All or nothing, and never a
  // name that already exists in the building.
  createMany: authProcedure.input(bulkRoomSchema).mutation(async ({ ctx, input }) => {
    const names = buildRoomNames(input);
    const existing = await ctx.db
      .select({ name: houses.name })
      .from(houses)
      .where(eq(houses.apartment_id, input.apartment_id));
    const clashes = findNameClashes(names, existing.map((row) => row.name));
    if (clashes.length > 0) {
      const shown = clashes.slice(0, 5).join(", ");
      const more = clashes.length > 5 ? `, dan ${clashes.length - 5} lainnya` : "";
      throw new TRPCError({
        code: "CONFLICT",
        message: `Sudah ada kamar bernama ${shown}${more}. Ubah awalan atau nomor awal.`,
      });
    }

    // One statement, so either every room is created or none.
    const rows = await ctx.db
      .insert(houses)
      .values(
        names.map((name) => ({
          user_id: ctx.user.id,
          name,
          status: "available",
          price: input.price,
          apartment_id: input.apartment_id,
        }))
      )
      .returning({ id: houses.id });
    return { created: rows.length, names };
  }),

  update: authProcedure
    .input(roomSchema)
    .mutation(async ({ ctx, input }) => {
      if (!input.id) throw new Error("ID is required");

      if (
        input.status === "maintenance" &&
        (await countActiveRentalsForHouse(ctx.db, input.id)) > 0
      ) {
        throw new TRPCError({
          code: "CONFLICT",
          message:
            "Kamar masih punya sewa aktif. Akhiri sewanya dulu sebelum menandai perawatan.",
        });
      }

      const data = await ctx.db
        .update(houses)
        .set({
          name: input.name,
          status: input.status,
          price: input.price,
          apartment_id: input.apartment_id,
        })
        .where(eq(houses.id, input.id))
        .returning();
      // Occupied/available is derived from rentals (ADR 0005).
      await syncRoomStatusFor(ctx.db, input.id);
      return data;
    }),

  delete: authProcedure
    .input(z.string().min(1, "ID is required"))
    .mutation(async ({ ctx, input }) => {
      await assertDeletable(
        [
          {
            label: "riwayat sewa",
            run: () => countRentalsForHouse(ctx.db, input),
          },
        ],
        "Kamar"
      );

      const data = await ctx.db
        .delete(houses)
        .where(eq(houses.id, input))
        .returning();
      return data;
    }),
});
