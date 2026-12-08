import { auth } from "@/lib/auth/server";
import { revalidatePath } from "next/cache";
import { type NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { data: session } = await auth.getSession();

  if (session?.user) {
    await auth.signOut();
  }

  revalidatePath("/", "layout");
  return NextResponse.redirect(new URL("/sign-in", req.url), {
    status: 302,
  });
}
