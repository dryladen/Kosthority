"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { MoreMenu } from "@/components/shell/more-menu";
import { groupLabelFor, isActivePath } from "@/components/shell/nav-config";

export type PageTab = { label: string; href: string; count?: number };

type PageHeaderProps = {
  title: string;
  /** Small uppercase line above the title. Defaults to the navigation group of the page. */
  kicker?: ReactNode;
  tabs?: PageTab[];
  actions?: ReactNode;
  /** Sits at the right end of the tabs row, level with the tabs (e.g. the add button of a list page). */
  tabsAction?: ReactNode;
};

// The page header is one filled band (the soft accent tint, clearly different from the page) holding the title, the tabs and the page actions. The fill is what
// separates it from the content below: no rule under it. Full-bleed with rounded bottom corners on a phone,
// a rounded panel on desktop.
export function PageHeader({ title, kicker, tabs, actions, tabsAction }: PageHeaderProps) {
  const pathname = usePathname();
  const hasTabs = Boolean(tabs && tabs.length > 0);

  return (
    <div
      className={cn(
        "-mx-4 mb-1 rounded-b-3xl bg-accent px-4 pt-4 md:mx-0 md:mt-6 md:rounded-2xl md:px-6 md:pt-5",
        hasTabs ? "pb-0" : "pb-4 md:pb-5"
      )}
    >
      <header className={cn("flex items-end justify-between gap-3", hasTabs && "pb-2")}>
        <div className="min-w-0">
          <div className="kicker truncate">{kicker ?? groupLabelFor(pathname)}</div>
          <h1 className="type-title mt-1 truncate">{title}</h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {actions}
          <MoreMenu />
        </div>
      </header>

      {hasTabs && (
        <div className="flex items-center justify-between gap-3">
          <nav aria-label="Bagian halaman" className="flex gap-5">
            {tabs!.map((tab) => {
              const active = isActivePath(pathname, tab.href);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "type-caption -mb-px border-b-[3px] border-transparent pb-3 pt-3.5 font-medium text-muted-foreground",
                    active && "border-primary font-bold text-primary"
                  )}
                >
                  {tab.label}
                  {tab.count !== undefined && <span className="num ml-1.5">{tab.count}</span>}
                </Link>
              );
            })}
          </nav>
          {tabsAction && <div className="pb-2 pt-1">{tabsAction}</div>}
        </div>
      )}
    </div>
  );
}
