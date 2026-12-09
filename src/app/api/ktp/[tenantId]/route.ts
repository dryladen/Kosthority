import { eq } from "drizzle-orm";
import { db } from "@/db";
import { tenants } from "@/db/schema";
import { auth } from "@/lib/auth/server";
import { fetchKtp } from "@/server/cloudinary";

// Serves a tenant's KTP photo to the signed-in admin only. Never cached, never public.
export async function GET(_request: Request, { params }: { params: Promise<{ tenantId: string }> }) {
  const { data: session } = await auth.getSession();
  const role = (session?.user as { role?: string | null } | undefined)?.role;
  if (role !== "admin") return new Response("Forbidden", { status: 403 });

  const { tenantId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(tenantId)) return new Response("Not found", { status: 404 });

  const [tenant] = await db
    .select({ ktp: tenants.ktp_public_id })
    .from(tenants)
    .where(eq(tenants.id, tenantId))
    .limit(1);
  if (!tenant?.ktp) return new Response("Not found", { status: 404 });

  const image = await fetchKtp(tenant.ktp);
  if (!image) return new Response("Not found", { status: 404 });

  return new Response(image.body, {
    headers: {
      "Content-Type": image.headers.get("content-type") ?? "image/jpeg",
      "Cache-Control": "private, no-store",
    },
  });
}
