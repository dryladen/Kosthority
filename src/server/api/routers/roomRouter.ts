import { z } from "zod";
import { eq } from "drizzle-orm";
import { authProcedure, createTRPCRouter } from "../trpc";
import { apartments, houses } from "@/db/schema";
import { Room } from "@/utils/types";
import { roomSchema } from "@/utils/schemas/room";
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
      })
      .from(houses)
      .innerJoin(apartments, eq(houses.apartment_id, apartments.id));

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
