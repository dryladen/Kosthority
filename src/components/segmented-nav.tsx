import Link from "next/link";
import { cn } from "@/lib/utils";

export type SegmentItem = {
  key: string;
  label: string;
  href: string;
  count?: number;
  active: boolean;
};

// The one tab control of the app: a pill track with the active tab raised. Used for page sections (Kamar | Penghuni)
// and for filters that are links (Semua | Menunggak | Lunas). `onBand` is for sitting on the tinted page header.
export function SegmentedNav({
  items,
  label,
  onBand = false,
  className,
}: {
  items: SegmentItem[];
  label: string;
  onBand?: boolean;
  className?: string;
}) {
  return (
    <nav
      aria-label={label}
      className={cn(
        "flex rounded-full p-1",
        onBand ? "bg-background/60" : "bg-secondary",
        className,
      )}
    >
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={cn(
            "type-caption flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 font-medium text-muted-foreground transition-colors md:px-4",
            item.active && "bg-background font-bold text-primary shadow-sm",
          )}
        >
          <span className="truncate">{item.label}</span>
          {item.count !== undefined && (
            <span className="num shrink-0 text-xs">{item.count}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
