import { auth } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import { TRPCReactProvider } from "@/trpc/react";
import { DesktopSidebar } from "@/components/shell/desktop-sidebar";
import { BottomTabs } from "@/components/shell/bottom-tabs";
import { AccessDenied } from "@/components/access-denied";

export const dynamic = "force-dynamic";

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    redirect("/sign-in");
  }
  if ((session.user as { role?: string | null }).role !== "admin") {
    return <AccessDenied email={session.user.email || "akun ini"} />;
  }
  return (
    <TRPCReactProvider>
      <div className="min-h-dvh md:flex">
        <DesktopSidebar email={session.user.email || "admin"} />
        <main className="min-w-0 flex-1 pb-[calc(76px+env(safe-area-inset-bottom))] md:pb-12">
          <div className="mx-auto w-full max-w-5xl px-4 md:px-10">{children}</div>
        </main>
        <BottomTabs />
      </div>
    </TRPCReactProvider>
  );
}
