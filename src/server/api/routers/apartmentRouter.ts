import { z } from "zod";
import { eq } from "drizzle-orm";
import { authProcedure, createTRPCRouter } from "../trpc";
import { apartments } from "@/db/schema";
import { Apartment } from "@/utils/types";
import { apartmentSchema } from "@/utils/schemas/apartment";
import {
  assertDeletable,
  countApartmentExpenses,
  countHouses,
} from "@/server/rules";

export const apartmentRouter = createTRPCRouter({
  list: authProcedure.query(async ({ ctx }) => {
    const data = await ctx.db
      .select({
        id: apartments.id,
        name: apartments.name,
        description: apartments.description,
        address: apartments.address,
        gmaps: apartments.gmaps,
        electric_number: apartments.electric_number,
        water_number: apartments.water_number,
        created_at: apartments.created_at,
        user_id: apartments.user_id,
      })
      .from(apartments);
    return data as unknown as Apartment[];
  }),

  getById: authProcedure
    .input(z.string().min(1, "ID is required"))
    .query(async ({ ctx, input }) => {
      const [data] = await ctx.db
        .select({
          id: apartments.id,
          name: apartments.name,
          description: apartments.description,
          address: apartments.address,
          gmaps: apartments.gmaps,
          electric_number: apartments.electric_number,
          water_number: apartments.water_number,
          created_at: apartments.created_at,
        })
        .from(apartments)
        .where(eq(apartments.id, input))
        .limit(1);

      if (!data) throw new Error("Apartment not found");
      return data as unknown as Apartment;
    }),

  create: authProcedure
    .input(apartmentSchema)
    .mutation(async ({ ctx, input }) => {
      const data = await ctx.db
        .insert(apartments)
        .values({
          user_id: ctx.user.id,
          name: input.name,
          description: input.description,
          address: input.address,
          gmaps: input.gmaps,
          electric_number: input.electric_number,
          water_number: input.water_number,
        })
        .returning();
      return data;
    }),

  update: authProcedure
    .input(apartmentSchema)
    .mutation(async ({ ctx, input }) => {
      if (!input.id) throw new Error("ID is required");
      const data = await ctx.db
        .update(apartments)
        .set({
          name: input.name,
          description: input.description,
          address: input.address,
          gmaps: input.gmaps,
          electric_number: input.electric_number,
          water_number: input.water_number,
        })
        .where(eq(apartments.id, input.id))
        .returning();
      return data;
    }),

  delete: authProcedure
    .input(z.string().min(1, "ID is required"))
    .mutation(async ({ ctx, input }) => {
      await assertDeletable(
        [
          { label: "kamar", run: () => countHouses(ctx.db, input) },
          {
            label: "catatan pengeluaran",
            run: () => countApartmentExpenses(ctx.db, input),
          },
        ],
        "Bangunan"
      );

      const data = await ctx.db
        .delete(apartments)
        .where(eq(apartments.id, input))
        .returning();
      return data;
    }),
});
