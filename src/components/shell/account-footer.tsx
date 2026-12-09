"use client";

import { LogOut } from "lucide-react";
import { signOutAction } from "@/app/actions";
import { PushToggle } from "@/components/push-toggle";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Who is signed in, then one row of icon actions: reminder bell, theme, sign out. Shared by the desktop sidebar
// and the phone menu.
export function AccountFooter({
  email,
  name,
  className,
}: {
  email: string;
  name?: string | null;
  className?: string;
}) {
  return (
    <div className={cn("border-t border-border px-4 py-3", className)}>
      <div className="min-w-0" title={email}>
        {name && <p className="type-body truncate font-semibold capitalize">{name}</p>}
        <p className="type-caption truncate text-muted-foreground">{email}</p>
      </div>
      <div className="-ml-2 mt-1.5 flex items-center gap-0.5">
        <PushToggle variant="icon" />
        <ThemeSwitcher />
        <form action={signOutAction} className="ml-auto">
          <Button
            type="submit"
            variant="ghost"
            aria-label="Keluar"
            title="Keluar"
            className="h-9 w-9 p-0 text-muted-foreground hover:text-destructive"
          >
            <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
          </Button>
        </form>
      </div>
    </div>
  );
}
