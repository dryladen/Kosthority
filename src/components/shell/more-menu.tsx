"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Logo } from "@/components/logo";
import { useCurrentUser } from "./user-context";
import { AccountFooter } from "./account-footer";
import { NavList } from "./nav-list";

// The phone menu is the desktop sidebar in a sheet: same grouped navigation with the active page marked, same
// account footer. Mobile only.
export function MoreMenu() {
  const [open, setOpen] = useState(false);
  const user = useCurrentUser();

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Menu"
          className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-primary text-primary md:hidden"
        >
          <Menu className="h-5 w-5" strokeWidth={2} />
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="flex w-[85%] max-w-sm flex-col gap-0 p-0">
        <SheetHeader className="px-4 pb-2 pt-4 text-left">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">
            Semua halaman Kosthority dan pengaturan akun
          </SheetDescription>
          <Logo />
        </SheetHeader>

        <div className="flex-1 overflow-y-auto">
          <NavList onNavigate={() => setOpen(false)} />
        </div>

        <AccountFooter
          email={user?.email ?? ""}
          name={user?.name}
          className="pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
        />
      </SheetContent>
    </Sheet>
  );
}
