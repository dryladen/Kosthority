"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isActivePath, NAV_GROUPS } from "./nav-config";

// The full navigation, grouped by job. One list for both the desktop sidebar and the phone menu, so they cannot
// drift apart. The active page is a soft filled row, not a coloured edge.
export function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Menu utama" className="pb-2">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <div className="rule-label px-4 !pb-1.5 !pt-4">{group.label}</div>
          {group.items.map((item) => {
            const active = isActivePath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "type-caption mx-2 flex h-11 items-center rounded-lg px-3 font-medium hover:bg-secondary",
                  active && "bg-accent font-bold text-primary hover:bg-accent"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
