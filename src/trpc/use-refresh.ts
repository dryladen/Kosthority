"use client";

import { useRouter } from "next/navigation";
import { api } from "./react";
import { AFFECTED, type ChangeDomain } from "./invalidation-map";

export type { ChangeDomain } from "./invalidation-map";

/**
 * One place that knows what to refresh after a change.
 *
 * Server-rendered pages (Beranda, Tagihan, detail) are re-rendered by `router.refresh()`. Client queries
 * (Keuangan, form dropdowns) live in the React Query cache and are invalidated here. Doing both from one call
 * keeps the two from drifting apart, and replaces the full-page `window.location.reload()` that used to follow a delete.
 */
export function useRefreshAfter() {
  const utils = api.useUtils();
  const router = useRouter();

  return async (domain: ChangeDomain) => {
    await Promise.all(AFFECTED[domain].map((group) => utils[group].invalidate()));
    router.refresh();
  };
}

/** Same invalidation without re-rendering the current page, for flows that navigate away right after. */
export function useInvalidateAfter() {
  const utils = api.useUtils();

  return async (domain: ChangeDomain) => {
    await Promise.all(AFFECTED[domain].map((group) => utils[group].invalidate()));
  };
}
