import * as React from "react";

import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";

// Forms and pickers open as a side sheet on desktop and as a bottom drawer on mobile.
//
// Mobile layout: a fixed header, then a body that scrolls on its own (`overscroll-contain` so it never drags the
// page behind it). Together with `interactiveWidget: "resizes-content"` in the root viewport, the on-screen keyboard
// shrinks the drawer instead of covering it, and the sticky <FormActions> stays above the keyboard.
export function ResponsiveDialog({
  children,
  isOpen,
  setIsOpen,
  title,
  description,
}: {
  children: React.ReactNode;
  isOpen: boolean | undefined;
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>> | undefined;
  title: string;
  description?: string;
}) {
  const isMobile = useIsMobile();

  if (!isMobile) {
    return (
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent
          side="right"
          className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-md"
        >
          <SheetHeader className="border-b border-border px-6 pb-3 pt-5 text-left">
            <SheetTitle className="type-title pr-8">{title}</SheetTitle>
            {description ? (
              <SheetDescription className="type-caption">{description}</SheetDescription>
            ) : (
              <SheetDescription className="sr-only">{title}</SheetDescription>
            )}
          </SheetHeader>
          <div className="flex-1 px-6 py-5">{children}</div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Drawer open={isOpen} onOpenChange={setIsOpen}>
      <DrawerContent className="max-h-[94dvh] p-0">
        <DrawerHeader className="flex shrink-0 flex-row items-start justify-between gap-3 px-4 pb-3 pt-3 text-left">
          <div className="min-w-0">
            <DrawerTitle className="type-title">{title}</DrawerTitle>
            {description ? (
              <DrawerDescription className="type-caption mt-1">{description}</DrawerDescription>
            ) : (
              <DrawerDescription className="sr-only">{title}</DrawerDescription>
            )}
          </div>
          <DrawerClose asChild>
            <Button variant="ghost" size="sm" className="-mr-2 shrink-0">
              Batal
            </Button>
          </DrawerClose>
        </DrawerHeader>
        <div
          data-vaul-no-drag
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-2"
        >
          {children}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
