"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Menu } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { PushToggle } from "@/components/push-toggle";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { signOutAction } from "@/app/actions";
import { authClient } from "@/lib/auth/client";
import { MORE_GROUPS } from "./nav-config";

// Everything that does not fit the tab bar (docs/design/NAVIGATION.md). Mobile only.
export function MoreMenu() {
  const [open, setOpen] = useState(false);
  const { data: session } = authClient.useSession();

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Menu lainnya"
          className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-primary text-primary md:hidden"
        >
          <Menu className="h-5 w-5" strokeWidth={2} />
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-sm">
        <SheetHeader className="border-b-2 border-rule-strong px-4 pb-2.5 pt-3.5 text-left">
          <p className="kicker">Menu</p>
          <SheetTitle className="type-title">Lainnya</SheetTitle>
          <SheetDescription className="sr-only">
            Halaman data induk dan pengaturan akun
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-4">
          {MORE_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="rule-label">{group.label}</div>
              {group.items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="type-body flex min-h-14 items-center justify-between border-b border-border font-medium"
                >
                  {item.label}
                  <ChevronRight className="h-[18px] w-[18px] text-muted-foreground" />
                </Link>
              ))}
            </div>
          ))}
        </div>

        <PushToggle className="border-t border-border px-4 py-3.5" />

        <div className="border-t-4 border-double border-rule-strong px-4 pb-8 pt-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="kicker">Masuk sebagai</p>
              <p className="type-body mt-0.5 truncate font-semibold">
                {session?.user?.email ?? "admin"}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <ThemeSwitcher />
              <form action={signOutAction}>
                <Button type="submit" variant="outline">
                  Keluar
                </Button>
              </form>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
