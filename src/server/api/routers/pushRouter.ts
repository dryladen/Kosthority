import { z } from "zod";
import { eq } from "drizzle-orm";
import { authProcedure, createTRPCRouter } from "@/server/api/trpc";
import { pushSubscriptions } from "@/db/schema";

// ADR 0015: a device subscribes once; the daily cron sends to every stored subscription.
const subscriptionInput = z.object({
  endpoint: z.string().url().max(2000),
  p256dh: z.string().min(1).max(500),
  auth: z.string().min(1).max(500),
});

export const pushRouter = createTRPCRouter({
  /** Is this browser install already subscribed? */
  status: authProcedure
    .input(z.object({ endpoint: z.string().url().max(2000) }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({ id: pushSubscriptions.id })
        .from(pushSubscriptions)
        .where(eq(pushSubscriptions.endpoint, input.endpoint))
        .limit(1);
      return { subscribed: Boolean(row) };
    }),

  subscribe: authProcedure.input(subscriptionInput).mutation(async ({ ctx, input }) => {
    await ctx.db
      .insert(pushSubscriptions)
      .values({ ...input, user_id: ctx.user.id })
      .onConflictDoUpdate({
        target: pushSubscriptions.endpoint,
        set: { p256dh: input.p256dh, auth: input.auth, user_id: ctx.user.id },
      });
    return { ok: true };
  }),

  unsubscribe: authProcedure
    .input(z.object({ endpoint: z.string().url().max(2000) }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .delete(pushSubscriptions)
        .where(eq(pushSubscriptions.endpoint, input.endpoint));
      return { ok: true };
    }),
});
