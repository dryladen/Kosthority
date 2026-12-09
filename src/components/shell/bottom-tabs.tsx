"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { isActivePath, PRIMARY_ACTION, TABS } from "./nav-config";

// Five equal columns: rounded line icons over labels, and the "Catat bayar" action as a full-round
// button raised out of the bar. The ring in the background colour notches the top line so it reads as
// set into the bar. Active tab: ink blue, bold, short rounded rule on top.
export function BottomTabs() {
  const pathname = usePathname();

  const renderTab = (tab: (typeof TABS)[number]) => {
    const active = [tab.href, ...tab.also].some((href) =>
      isActivePath(pathname, href),
    );
    const Icon = tab.icon;
    return (
      <Link
        key={tab.href}
        href={tab.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "type-fine relative flex h-[62px] min-w-0 flex-col items-center justify-center gap-1 whitespace-nowrap font-medium text-muted-foreground max-[380px]:text-[11px]",
          active && "font-bold text-primary",
        )}
      >
        {active && (
          <span
            aria-hidden="true"
            className="absolute -top-px left-1/2 h-[3px] w-6 -translate-x-1/2 rounded-b-full bg-primary"
          />
        )}
        <Icon
          className="h-6 w-6"
          strokeWidth={active ? 2.1 : 1.8}
          aria-hidden="true"
        />
        {tab.label}
      </Link>
    );
  };

  return (
    <nav
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-background px-1 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {renderTab(TABS[0])}
      {renderTab(TABS[1])}
      <Link
        href={PRIMARY_ACTION.href}
        className="type-fine relative flex h-[62px] min-w-0 flex-col items-center justify-center gap-1 whitespace-nowrap font-bold text-primary max-[380px]:text-[11px]"
      >
        <span className="relative block h-6 w-6" aria-hidden="true">
          <span className="absolute -top-[38px] left-1/2 flex h-[52px] w-[52px] -translate-x-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_0_0_6px_hsl(var(--background)),0_8px_16px_hsl(var(--primary)/0.28)] active:opacity-90">
            <Plus className="h-6 w-6" strokeWidth={2.4} />
          </span>
        </span>
        {PRIMARY_ACTION.label}
      </Link>
      {renderTab(TABS[2])}
      {renderTab(TABS[3])}
    </nav>
  );
}
