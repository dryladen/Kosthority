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
};

// Printed-nota page title: kicker, big title, heavy rule underneath (docs/design/DESIGN.md).
export function PageHeader({ title, kicker, tabs, actions }: PageHeaderProps) {
  const pathname = usePathname();

  return (
    <>
      <header className="-mx-4 flex items-end justify-between gap-3 border-b-2 border-rule-strong px-4 pb-2.5 pt-3.5 md:mx-0 md:px-0 md:pb-3 md:pt-8">
        <div className="min-w-0">
          <div className="kicker truncate">{kicker ?? groupLabelFor(pathname)}</div>
          <h1 className="mt-1 truncate text-2xl font-bold leading-[1.1] tracking-tight md:text-[32px]">
            {title}
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {actions}
          <MoreMenu />
        </div>
      </header>

      {tabs && tabs.length > 0 && (
        <nav
          aria-label="Bagian halaman"
          className="-mx-4 flex gap-5 border-b border-border px-4 md:mx-0 md:px-0"
        >
          {tabs.map((tab) => {
            const active = isActivePath(pathname, tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px border-b-[3px] border-transparent pb-2.5 pt-3.5 text-sm font-medium text-muted-foreground",
                  active && "border-primary font-bold text-primary"
                )}
              >
                {tab.label}
                {tab.count !== undefined && (
                  <span className="num ml-1.5">{tab.count}</span>
                )}
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}
