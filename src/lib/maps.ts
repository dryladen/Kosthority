// Turning a stored Google Maps link into something we can show in an <iframe>. Share links (maps.app.goo.gl) cannot
// be framed, so the server expands them first; everything here is pure so it can be tested.

const FINITE = (n: number) => Number.isFinite(n) && Math.abs(n) <= 180;

/** Short share links need one redirect hop before they say where they point. */
export function isShortMapsLink(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    return hostname === "maps.app.goo.gl" || hostname === "goo.gl";
  } catch {
    return false;
  }
}

// Exact hosts, never a pattern: "google.com.evil.example" must not pass for Google.
const GOOGLE_MAPS_HOSTS = new Set([
  "maps.app.goo.gl",
  "goo.gl",
  "maps.google.com",
  "www.google.com",
  "google.com",
  "www.google.co.id",
  "google.co.id",
]);

/** Hosts we are willing to fetch or frame. Keeps the server from following a stored link to anywhere else. */
export function isGoogleMapsHost(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && GOOGLE_MAPS_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

/** Latitude and longitude, from the `!3d..!4d..` place data, an `@lat,lng` viewport, or `q=`/`ll=`. */
export function coordsFrom(url: string): { lat: number; lng: number } | null {
  const place = url.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  const view = url.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  const query = url.match(/[?&](?:q|ll)=(-?\d+(?:\.\d+)?)(?:,|%2C)(-?\d+(?:\.\d+)?)/);
  const hit = place ?? view ?? query;
  if (!hit) return null;
  const lat = Number(hit[1]);
  const lng = Number(hit[2]);
  return FINITE(lat) && FINITE(lng) ? { lat, lng } : null;
}

/** The place name in `/maps/place/<name>/...`, or a plain `?q=` search text. */
export function placeQueryFrom(url: string): string | null {
  try {
    const parsed = new URL(url);
    const place = parsed.pathname.match(/\/maps\/place\/([^/]+)/);
    if (place) return decodeURIComponent(place[1].replace(/\+/g, " ")).trim() || null;
    const q = parsed.searchParams.get("q");
    return q && !/^-?\d/.test(q) ? q.trim() : null;
  } catch {
    return null;
  }
}

/** The best embeddable map for a link, falling back to the address text. Null when there is nothing to show. */
export function embedUrl({ longUrl, address }: { longUrl?: string | null; address?: string | null }): string | null {
  const url = longUrl?.trim() ?? "";
  if (url && isGoogleMapsHost(url)) {
    if (url.includes("/maps/embed")) return url;
    const coords = coordsFrom(url);
    if (coords) return `https://www.google.com/maps?q=${coords.lat},${coords.lng}&z=17&output=embed`;
    const place = placeQueryFrom(url);
    if (place) return `https://www.google.com/maps?q=${encodeURIComponent(place)}&z=17&output=embed`;
  }
  const text = address?.trim();
  return text ? `https://www.google.com/maps?q=${encodeURIComponent(text)}&z=17&output=embed` : null;
}
