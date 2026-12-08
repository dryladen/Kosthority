import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  size?: number;
  showWord?: boolean;
};

// House-K mark (ADR 0014). Colours follow the theme tokens, so it also works in dark mode.
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <path
        d="M24 4 44.5 19.5V41.5a3 3 0 0 1-3 3H6.5a3 3 0 0 1-3-3V19.5Z"
        className="fill-primary stroke-primary"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M18.5 22v17M18.5 31 30.5 21M22.5 28.5 31 39"
        className="fill-none stroke-primary-foreground"
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ className, size = 32, showWord = true }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} />
      {showWord && (
        <span
          className="font-bold leading-none tracking-tight"
          style={{ fontSize: Math.round(size * 0.69) }}
        >
          Kosthority
        </span>
      )}
    </span>
  );
}
