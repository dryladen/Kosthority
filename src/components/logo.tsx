import { cn } from "@/lib/utils";

/** `reverse` is for sitting on a primary-coloured surface (the sign-in hero). */
type LogoTone = "default" | "reverse";

type LogoProps = {
  className?: string;
  size?: number;
  showWord?: boolean;
  tone?: LogoTone;
};

// House-K mark (ADR 0014). Colours follow the theme tokens, so it also works in dark mode.
export function LogoMark({
  size = 32,
  className,
  tone = "default",
}: {
  size?: number;
  className?: string;
  tone?: LogoTone;
}) {
  const reverse = tone === "reverse";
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
        className={reverse ? "fill-primary-foreground stroke-primary-foreground" : "fill-primary stroke-primary"}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M18.5 22v17M18.5 31 30.5 21M22.5 28.5 31 39"
        className={reverse ? "fill-none stroke-primary" : "fill-none stroke-primary-foreground"}
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ className, size = 32, showWord = true, tone = "default" }: LogoProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5",
        tone === "reverse" && "text-primary-foreground",
        className
      )}
    >
      <LogoMark size={size} tone={tone} />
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
