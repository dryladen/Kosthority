import "server-only";

import { createHydrationHelpers } from "@trpc/react-query/rsc";
import { headers } from "next/headers";
import { cache } from "react";

import { createCaller, type AppRouter } from "@/server/api/root";
import { createTRPCContext } from "@/server/api/trpc";
import { memoizeCalls } from "./memoize";
import { createQueryClient } from "./query-client";

/**
 * This wraps the `createTRPCContext` helper and provides the required context for the tRPC API when
 * handling a tRPC call from a React Server Component.
 */
const createContext = cache(async () => {
  const heads = new Headers(await headers());
  heads.set("x-trpc-source", "rsc");

  return createTRPCContext({
    headers: heads,
  });
});

const getQueryClient = cache(createQueryClient);

/**
 * Pages read a query directly (`await api.room.list()`) and also prefetch it for client hydration
 * (`api.room.list.prefetch()`). Both end up calling the same procedure, which used to hit the database twice per
 * render. Within one request the same procedure with the same input now runs once and both callers share the result.
 * Server components only ever read here; mutations go through the client, so nothing written is ever memoized.
 */
const requestMemo = cache(() => new Map<string, Promise<unknown>>());

const caller = memoizeCalls(createCaller(createContext), requestMemo);

export const { trpc: api, HydrateClient } = createHydrationHelpers<AppRouter>(
  caller,
  getQueryClient
);
