"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { SegmentedNav } from "@/components/segmented-nav";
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
export function PageHeader({
  title,
  kicker,
  tabs,
  actions,
  tabsAction,
}: PageHeaderProps) {
  const pathname = usePathname();
  const hasTabs = Boolean(tabs && tabs.length > 0);

  return (
    <div
      className={cn(
        "-mx-4 mb-1 rounded-b-3xl bg-accent px-4 pt-4 md:mx-0 md:mt-6 md:rounded-2xl md:px-6 md:pt-5",
        hasTabs ? "pb-0" : "pb-4 md:pb-5",
      )}
    >
      <header
        className={cn(
          "flex flex-wrap items-end justify-between gap-x-3 gap-y-2",
          hasTabs && "pb-3",
        )}
      >
        <div className="min-w-0">
          <div className="kicker truncate">
            {kicker ?? groupLabelFor(pathname)}
          </div>
          <h1 className="type-title mt-1 truncate">{title}</h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {actions}
          <MoreMenu />
        </div>
      </header>

      {hasTabs && (
        <div className="flex items-center gap-3 pb-4 md:pb-5">
          <SegmentedNav
            label="Bagian halaman"
            onBand
            className="min-w-0 flex-1 md:max-w-md"
            items={tabs!.map((tab) => ({
              key: tab.href,
              label: tab.label,
              href: tab.href,
              count: tab.count,
              active: isActivePath(pathname, tab.href),
            }))}
          />
          {tabsAction && <div className="shrink-0">{tabsAction}</div>}
        </div>
      )}
    </div>
  );
}
