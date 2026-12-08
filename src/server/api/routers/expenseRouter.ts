import { z } from "zod";
import { and, desc, eq, gte, lte } from "drizzle-orm";
import { authProcedure, createTRPCRouter } from "../trpc";
import { apartments, expenses } from "@/db/schema";
import { Expense } from "@/utils/types";
import { expenseSchema } from "@/utils/schemas/expense";

export const expenseRouter = createTRPCRouter({
  list: authProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({
        id: expenses.id,
        apartment_id: expenses.apartment_id,
        category: expenses.category,
        description: expenses.description,
        amount: expenses.amount,
        expense_date: expenses.expense_date,
        meter_reading_before: expenses.meter_reading_before,
        meter_reading_after: expenses.meter_reading_after,
        receipt_url: expenses.receipt_url,
        note: expenses.note,
        created_at: expenses.created_at,
        apartments: {
          name: apartments.name,
        },
      })
      .from(expenses)
      .innerJoin(apartments, eq(expenses.apartment_id, apartments.id))
      .orderBy(desc(expenses.expense_date));

    return rows as unknown as (Expense & { apartments: { name: string } })[];
  }),

  getByApartmentId: authProcedure
    .input(z.string().min(1, "Apartment ID is required"))
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db
        .select({
          id: expenses.id,
          apartment_id: expenses.apartment_id,
          category: expenses.category,
          description: expenses.description,
          amount: expenses.amount,
          expense_date: expenses.expense_date,
          meter_reading_before: expenses.meter_reading_before,
          meter_reading_after: expenses.meter_reading_after,
          receipt_url: expenses.receipt_url,
          note: expenses.note,
          created_at: expenses.created_at,
        })
        .from(expenses)
        .where(eq(expenses.apartment_id, input))
        .orderBy(desc(expenses.expense_date));

      return rows as Expense[];
    }),

  getById: authProcedure
    .input(z.string().min(1, "ID is required"))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({
          id: expenses.id,
          apartment_id: expenses.apartment_id,
          category: expenses.category,
          description: expenses.description,
          amount: expenses.amount,
          expense_date: expenses.expense_date,
          meter_reading_before: expenses.meter_reading_before,
          meter_reading_after: expenses.meter_reading_after,
          receipt_url: expenses.receipt_url,
          note: expenses.note,
          created_at: expenses.created_at,
          apartments: {
            name: apartments.name,
          },
        })
        .from(expenses)
        .innerJoin(apartments, eq(expenses.apartment_id, apartments.id))
        .where(eq(expenses.id, input))
        .limit(1);

      if (!row) throw new Error("Expense not found");
      return row as unknown as Expense & { apartments: { name: string } };
    }),

  create: authProcedure
    .input(expenseSchema)
    .mutation(async ({ ctx, input }) => {
      const data = await ctx.db
        .insert(expenses)
        .values({
          user_id: ctx.user.id,
          apartment_id: input.apartment_id,
          category: input.category,
          description: input.description,
          amount: input.amount,
          expense_date: input.expense_date,
          meter_reading_before: input.meter_reading_before,
          meter_reading_after: input.meter_reading_after,
          receipt_url: input.receipt_url,
          note: input.note,
        })
        .returning();

      return data;
    }),

  update: authProcedure
    .input(expenseSchema)
    .mutation(async ({ ctx, input }) => {
      if (!input.id) throw new Error("ID is required");
      const data = await ctx.db
        .update(expenses)
        .set({
          apartment_id: input.apartment_id,
          category: input.category,
          description: input.description,
          amount: input.amount,
          expense_date: input.expense_date,
          meter_reading_before: input.meter_reading_before,
          meter_reading_after: input.meter_reading_after,
          receipt_url: input.receipt_url,
          note: input.note,
        })
        .where(eq(expenses.id, input.id))
        .returning();

      return data;
    }),

  delete: authProcedure
    .input(z.string().min(1, "ID is required"))
    .mutation(async ({ ctx, input }) => {
      const data = await ctx.db
        .delete(expenses)
        .where(eq(expenses.id, input))
        .returning();

      return data;
    }),

  monthlyReport: authProcedure
    .input(
      z.object({
        apartment_id: z.string().min(1, "Apartment ID is required"),
        year: z.number().min(2020).max(2030),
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

      const data = await ctx.db
        .select({
          category: expenses.category,
          description: expenses.description,
          amount: expenses.amount,
          expense_date: expenses.expense_date,
          note: expenses.note,
        })
        .from(expenses)
        .where(
          and(
            eq(expenses.apartment_id, input.apartment_id),
            gte(expenses.expense_date, startDate),
            lte(expenses.expense_date, endDate)
          )
        )
        .orderBy(desc(expenses.expense_date));

      const totalExpenses = data.reduce(
        (sum, expense) => sum + parseFloat(expense.amount),
        0
      );

      const expensesByCategory = data.reduce(
        (acc, expense) => {
          const category = expense.category;
          if (!acc[category]) {
            acc[category] = { total: 0, count: 0, items: [] };
          }
          acc[category].total += parseFloat(expense.amount);
          acc[category].count++;
          acc[category].items.push(expense);
          return acc;
        },
        {} as Record<string, { total: number; count: number; items: typeof data }>
      );

      return {
        totalExpenses,
        expensesByCategory,
        expenses: data,
      };
    }),
});
