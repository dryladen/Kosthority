"use client";

import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { AccountFooter } from "./account-footer";
import { NavList } from "./nav-list";
import { PRIMARY_ACTION } from "./nav-config";

export function DesktopSidebar({ email, name }: { email: string; name?: string | null }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-background md:flex">
      <div className="px-4 pb-3 pt-5">
        <Link href="/beranda" aria-label="Kosthority, ke Beranda">
          <Logo />
        </Link>
      </div>

      {/* The thing the owner does most, one click from every page. */}
      <div className="px-4 pb-1">
        <Button asChild variant="outline" className="w-full">
          <Link href={PRIMARY_ACTION.href}>Catat pembayaran</Link>
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <NavList />
      </div>

      <AccountFooter email={email} name={name} />
    </aside>
  );
}
