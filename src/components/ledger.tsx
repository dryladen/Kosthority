import { cn } from "@/lib/utils";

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
      <span className="type-body">{label}</span>
      <span className="leader" aria-hidden="true" />
      <span className={cn(plain ? "type-body font-semibold" : "type-amount")}>{value}</span>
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
      <span className="type-label-strong">{label}</span>
      <span
        className={cn(
          "type-amount-lg",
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
