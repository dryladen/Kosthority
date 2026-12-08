import { db } from "@/db";
import { auth } from "@/lib/auth/server";
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";

export const createTRPCContext = async (opts: { headers: Headers }) => {
  const { data: session } = await auth.getSession();
  return {
    db,
    user: session?.user ?? null,
    ...opts,
  };
};

const t = initTRPC.context<typeof createTRPCContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      // Show the first validation message ("Jumlah harus berupa angka...") instead of a raw JSON dump.
      message:
        error.cause instanceof ZodError
          ? (error.cause.issues[0]?.message ?? shape.message)
          : shape.message,
      data: {
        ...shape.data,
        zodError:
          error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

export const createCallerFactory = t.createCallerFactory;
export const createTRPCRouter = t.router;

const timingMiddleware = t.middleware(async ({ next }) => {
  if (t._config.isDev) {
    const waitMs = Math.floor(Math.random() * 400) + 100;
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }

  return await next();
});

export const publicProcedure = t.procedure.use(timingMiddleware);

// ADR 0002: single-owner app. Only the admin role may use the data API.
export const authProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Silakan masuk terlebih dahulu.",
    });
  }
  const role = (ctx.user as { role?: string | null }).role;
  if (role !== "admin") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Akun ini tidak punya akses ke data Kosthority.",
    });
  }
  return await next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});
