import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { createTRPCRouter, authProcedure } from "@/server/api/trpc";
import { noteSchema } from "@/utils/schemas/note";
import { apartments, notes } from "@/db/schema";

export const noteRouter = createTRPCRouter({
  list: authProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({
        id: notes.id,
        user_id: notes.user_id,
        title: notes.title,
        content: notes.content,
        category: notes.category,
        priority: notes.priority,
        apartment_id: notes.apartment_id,
        created_at: notes.created_at,
        updated_at: notes.updated_at,
        apartments: {
          name: apartments.name,
        },
      })
      .from(notes)
      .leftJoin(apartments, eq(notes.apartment_id, apartments.id))
      .orderBy(desc(notes.created_at));

    return rows as unknown as Array<
      Omit<(typeof rows)[number], "category" | "priority" | "apartment_id"> & {
        category: "general" | "maintenance" | "tenant" | "payment" | "important" | "reminder";
        priority: "low" | "medium" | "high";
        apartment_id: string | undefined;
      }
    >;
  }),

  byId: authProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const noteId = Number(input.id);
      const [row] = await ctx.db
        .select({
          id: notes.id,
          user_id: notes.user_id,
          title: notes.title,
          content: notes.content,
          category: notes.category,
          priority: notes.priority,
          apartment_id: notes.apartment_id,
          created_at: notes.created_at,
          updated_at: notes.updated_at,
          apartments: {
            name: apartments.name,
          },
        })
        .from(notes)
        .leftJoin(apartments, eq(notes.apartment_id, apartments.id))
        .where(eq(notes.id, noteId))
        .limit(1);

      if (!row) {
        throw new Error("Failed to fetch note: Note not found");
      }

      return row;
    }),

  create: authProcedure
    .input(noteSchema.omit({ id: true, created_at: true, updated_at: true }))
    .mutation(async ({ ctx, input }) => {
      const [data] = await ctx.db
        .insert(notes)
        .values({
          user_id: ctx.user.id,
          title: input.title,
          content: input.content,
          category: input.category,
          priority: input.priority,
          apartment_id: input.apartment_id || null,
        })
        .returning();

      return data;
    }),

  update: authProcedure
    .input(noteSchema.required({ id: true }))
    .mutation(async ({ ctx, input }) => {
      const [data] = await ctx.db
        .update(notes)
        .set({
          title: input.title,
          content: input.content,
          category: input.category,
          priority: input.priority,
          apartment_id: input.apartment_id || null,
          updated_at: new Date().toISOString(),
        })
        .where(eq(notes.id, input.id))
        .returning();

      if (!data) {
        throw new Error("Failed to update note: Note not found");
      }

      return data;
    }),

  delete: authProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.delete(notes).where(eq(notes.id, input.id));
      return { success: true };
    }),

  byCategory: authProcedure
    .input(
      z.object({
        category: z.enum([
          "general",
          "maintenance",
          "tenant",
          "payment",
          "important",
          "reminder",
        ]),
      })
    )
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db
        .select({
          id: notes.id,
          user_id: notes.user_id,
          title: notes.title,
          content: notes.content,
          category: notes.category,
          priority: notes.priority,
          apartment_id: notes.apartment_id,
          created_at: notes.created_at,
          updated_at: notes.updated_at,
          apartments: {
            name: apartments.name,
          },
        })
        .from(notes)
        .leftJoin(apartments, eq(notes.apartment_id, apartments.id))
        .where(eq(notes.category, input.category))
        .orderBy(desc(notes.created_at));

      return rows as unknown as Array<
      Omit<(typeof rows)[number], "category" | "priority" | "apartment_id"> & {
        category: "general" | "maintenance" | "tenant" | "payment" | "important" | "reminder";
        priority: "low" | "medium" | "high";
        apartment_id: string | undefined;
      }
    >;
    }),

  byPriority: authProcedure
    .input(
      z.object({
        priority: z.enum(["low", "medium", "high"]),
      })
    )
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db
        .select({
          id: notes.id,
          user_id: notes.user_id,
          title: notes.title,
          content: notes.content,
          category: notes.category,
          priority: notes.priority,
          apartment_id: notes.apartment_id,
          created_at: notes.created_at,
          updated_at: notes.updated_at,
          apartments: {
            name: apartments.name,
          },
        })
        .from(notes)
        .leftJoin(apartments, eq(notes.apartment_id, apartments.id))
        .where(eq(notes.priority, input.priority))
        .orderBy(desc(notes.created_at));

      return rows as unknown as Array<
      Omit<(typeof rows)[number], "category" | "priority" | "apartment_id"> & {
        category: "general" | "maintenance" | "tenant" | "payment" | "important" | "reminder";
        priority: "low" | "medium" | "high";
        apartment_id: string | undefined;
      }
    >;
    }),
});
