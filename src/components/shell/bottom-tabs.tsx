"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isActivePath, TABS } from "./nav-config";

// Text-only job tabs with a stamp-style centre action instead of a floating circle (docs/design/DESIGN.md).
export function BottomTabs() {
  const pathname = usePathname();

  const renderTab = (tab: (typeof TABS)[number]) => {
    const active = [tab.href, ...tab.also].some((href) =>
      isActivePath(pathname, href)
    );
    return (
      <Link
        key={tab.href}
        href={tab.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex min-h-[56px] items-center justify-center text-sm font-medium text-muted-foreground",
          active && "font-bold text-primary"
        )}
      >
        {active && (
          <span className="absolute inset-x-2.5 -top-px h-[3px] bg-primary" />
        )}
        {tab.label}
      </Link>
    );
  };

  return (
    <nav
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-[1fr_1fr_84px_1fr_1fr] border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {renderTab(TABS[0])}
      {renderTab(TABS[1])}
      <div className="flex items-center justify-center">
        <Link
          href="/pembayaran?baru=1"
          className="flex h-12 w-[76px] items-center justify-center rounded-md border-[1.5px] border-primary text-center text-xs font-bold leading-[1.15] text-primary active:bg-accent"
        >
          Catat
          <br />
          bayar
        </Link>
      </div>
      {renderTab(TABS[2])}
      {renderTab(TABS[3])}
    </nav>
  );
}
