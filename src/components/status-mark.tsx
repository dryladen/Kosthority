import { cn } from "@/lib/utils";

export type StatusTone = "paid" | "partial" | "overdue" | "neutral" | "maint";

const TONE_TEXT: Record<StatusTone, string> = {
  paid: "text-paid",
  partial: "text-maint",
  overdue: "text-overdue",
  neutral: "text-muted-foreground",
  maint: "text-maint",
};

// Status as a round dot plus text. Never a coloured pill and never a checkbox (docs/design/DESIGN.md section 3).
// Shape backs up colour: solid dot = paid / overdue / maintenance, half-filled ring = partly paid, empty ring = neutral.
export function StatusMark({
  tone,
  children,
  className,
}: {
  tone: StatusTone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "type-fine inline-flex items-center gap-1.5 whitespace-nowrap font-semibold leading-none",
        TONE_TEXT[tone],
        className
      )}
    >
      <svg viewBox="0 0 10 10" className="h-2.5 w-2.5 shrink-0 overflow-visible" aria-hidden="true">
        <circle
          cx="5"
          cy="5"
          r="4.2"
          fill={tone === "partial" || tone === "neutral" ? "none" : "currentColor"}
          stroke="currentColor"
          strokeWidth="1.2"
        />
        {tone === "partial" && <path d="M.8 5h8.4a4.2 4.2 0 0 1-8.4 0z" fill="currentColor" />}
      </svg>
      {children}
    </span>
  );
}
