import "server-only";
import { embedUrl, isGoogleMapsHost, isShortMapsLink } from "@/lib/maps";

// Expands a short Maps share link by following its redirects by hand, and only through Google hosts, then builds
// the embed address. Remembered per server instance: the target of a share link does not change.
const cache = new Map<string, string | null>();

async function expand(url: string): Promise<string | null> {
  let current = url;
  for (let hop = 0; hop < 4; hop++) {
    if (!isGoogleMapsHost(current)) return null;
    if (!isShortMapsLink(current)) return current;
    const response = await fetch(current, {
      redirect: "manual",
      signal: AbortSignal.timeout(4000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; Kosthority)" },
    });
    const next = response.headers.get("location");
    if (!next) return null;
    current = new URL(next, current).toString();
  }
  return null;
}

export async function resolveMapEmbed(gmaps?: string | null, address?: string | null): Promise<string | null> {
  const key = `${gmaps ?? ""}|${address ?? ""}`;
  if (cache.has(key)) return cache.get(key) ?? null;

  let longUrl: string | null = gmaps?.trim() || null;
  if (longUrl && isShortMapsLink(longUrl)) {
    try {
      longUrl = await expand(longUrl);
    } catch {
      longUrl = null;
    }
  }
  const result = embedUrl({ longUrl, address });
  cache.set(key, result);
  return result;
}
