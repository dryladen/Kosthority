import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import AppNavbar from "@/components/app-navbar";
import { auth } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import { TRPCReactProvider } from "@/trpc/react";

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
  return (
    <TRPCReactProvider>
      <SidebarProvider>
        <AppSidebar email={session.user.email || "Username"} />
        <main className="w-full">
          <div className="flex p-4 border-b-[1px] w-full">
            <AppNavbar />
          </div>
          <div className="p-4">{children}</div>
        </main>
      </SidebarProvider>
    </TRPCReactProvider>
  );
}
