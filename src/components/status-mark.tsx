import { cn } from "@/lib/utils";

export type StatusTone = "paid" | "partial" | "overdue" | "neutral" | "maint";

const TONE_TEXT: Record<StatusTone, string> = {
  paid: "text-paid",
  partial: "text-maint",
  overdue: "text-overdue",
  neutral: "text-muted-foreground",
  maint: "text-maint",
};

// Status as a drawn checkbox plus text, never a coloured pill (docs/design/DESIGN.md section 3).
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
        "inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold leading-none",
        TONE_TEXT[tone],
        className
      )}
    >
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
        <rect
          x=".75"
          y=".75"
          width="14.5"
          height="14.5"
          rx="1.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        {tone === "partial" && (
          <path d="M2 14V8h12v6z" fill="currentColor" opacity=".4" />
        )}
        {tone === "paid" && (
          <path
            d="M4 8.4l2.9 2.9L12.2 5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="square"
          />
        )}
      </svg>
      {children}
    </span>
  );
}
