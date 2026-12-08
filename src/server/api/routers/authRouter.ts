import { authProcedure, createTRPCRouter } from "../trpc";

export const authRouter = createTRPCRouter({
  getUser: authProcedure.query(async ({ ctx }) => {
    return {
      id: ctx.user.id,
      email: ctx.user.email,
      name: ctx.user.name,
      role: (ctx.user as { role?: string }).role ?? "user",
    };
  }),
});
