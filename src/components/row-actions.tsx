"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

// Secondary actions shown inside a record's edit sheet (delete, finish a lease, jump to the bill ...), in place of
// the old per-row three-dot menu. Saving stays the one primary action of the sheet.
export function RowActions({ children }: { children: ReactNode }) {
  return <div className="mt-4 flex flex-col gap-2">{children}</div>;
}

export function LinkAction({
  href,
  external,
  children,
}: {
  href: string;
  external?: boolean;
  children: ReactNode;
}) {
  return (
    <Button asChild variant="outline" className="w-full">
      {external ? (
        <a href={href} target="_blank" rel="noreferrer">
          {children}
        </a>
      ) : (
        <Link href={href}>{children}</Link>
      )}
    </Button>
  );
}

export function ActionButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <Button type="button" variant="outline" className="w-full" onClick={onClick}>
      {children}
    </Button>
  );
}

export function DangerAction({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <Button
      type="button"
      variant="ghost"
      className="w-full text-destructive hover:bg-overdue/10 hover:text-overdue"
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
