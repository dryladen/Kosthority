"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/logo";
import { PushToggle } from "@/components/push-toggle";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { signOutAction } from "@/app/actions";
import { cn } from "@/lib/utils";
import { isActivePath, NAV_GROUPS } from "./nav-config";

export function DesktopSidebar({ email }: { email: string }) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r-2 border-rule-strong bg-background md:flex">
      <div className="px-4 pb-4 pt-5">
        <Link href="/beranda" aria-label="Kosthority, ke Beranda">
          <Logo />
        </Link>
      </div>

      <nav aria-label="Menu utama" className="flex-1 overflow-y-auto pb-2">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="rule-label px-4 !pb-1.5 !pt-4">{group.label}</div>
            {group.items.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-10 items-center border-l-[3px] border-transparent px-4 text-sm font-medium hover:bg-secondary",
                    active &&
                      "border-primary bg-accent font-bold text-primary hover:bg-accent"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <PushToggle className="border-t border-border px-4 py-3" />

      <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-3">
        <span className="min-w-0 truncate text-sm text-muted-foreground" title={email}>
          {email}
        </span>
        <div className="flex shrink-0 items-center gap-1">
          <ThemeSwitcher />
          <form action={signOutAction}>
            <button
              type="submit"
              className="type-caption font-semibold text-primary hover:underline"
            >
              Keluar
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
