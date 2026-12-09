import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// The submit area of a form. In the phone drawer it sticks to the bottom of the scrolling body, so "Simpan" is
// always reachable above the keyboard however many fields there are. On desktop it is plain content.
export function FormActions({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "sticky bottom-0 z-10 -mx-4 mt-6 border-t border-border bg-background px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3",
        "md:static md:mx-0 md:mt-2 md:border-0 md:bg-transparent md:p-0",
        className
      )}
    >
      {children}
    </div>
  );
}
