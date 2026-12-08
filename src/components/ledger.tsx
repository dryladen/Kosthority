import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

// React versions of the Doop components SectionLabel, LedgerLine, TotalRow and Stamp.

export function RuleLabel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("rule-label", className)}>{children}</div>;
}

/** label ........ value, the one-line ledger entry. */
export function LedgerLine({
  label,
  value,
  className,
  plain = false,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  className?: string;
  /** Text values (not numbers or dates) use the sans face. */
  plain?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex min-h-11 items-baseline gap-2 border-b border-border pb-2 pt-2.5",
        className
      )}
    >
      <span className="text-base">{label}</span>
      <span className="leader" aria-hidden="true" />
      <span className={cn("text-base font-semibold", !plain && "num")}>{value}</span>
    </div>
  );
}

/** Column total closed by a double rule, like the bottom of a buku kas page. */
export function TotalRow({
  label,
  amount,
  tone = "default",
  className,
}: {
  label: string;
  amount: string;
  tone?: "default" | "overdue" | "paid";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "total-rule flex items-baseline justify-between gap-3 pb-2 pt-2.5",
        className
      )}
    >
      <span className="text-[11px] font-bold uppercase tracking-[0.1em]">
        {label}
      </span>
      <span
        className={cn(
          "num text-lg font-bold",
          tone === "overdue" && "text-overdue",
          tone === "paid" && "text-paid"
        )}
      >
        {amount}
      </span>
    </div>
  );
}

/** The LUNAS rubber stamp. Used sparingly, never as decoration. */
export function Stamp({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-block -rotate-6 rounded-sm border-[2.5px] border-primary px-3 pb-[7px] pt-2 font-mono text-lg font-bold uppercase leading-none tracking-[0.14em] text-primary opacity-90",
        className
      )}
    >
      {children}
    </span>
  );
}

/** Loading placeholder shaped like a ledger page. */
export function LedgerSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Memuat">
      <div className="-mx-4 border-b-2 border-rule-strong px-4 pb-3 pt-4 md:mx-0 md:px-0 md:pt-8">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-2 h-7 w-40" />
      </div>
      <div className="space-y-1 pt-6">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-10 w-64" />
      </div>
      <div className="mt-6 space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="space-y-2 border-b border-border pb-3">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  );
}
