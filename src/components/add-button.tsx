import { Plus } from "lucide-react";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AddButtonProps = Omit<ComponentProps<typeof Button>, "children" | "size"> & {
  /** What it adds, e.g. "Tambah bangunan". Always the accessible name; shown in full from md up. */
  label: string;
  /** Short text on a phone, where the full label does not fit beside the tabs. */
  shortLabel?: string;
};

// The "add a record" action of a list page: a pill with a plus and its name. On a phone it is "+ Tambah" so it
// is clearly a labelled action and never mistaken for the round menu button next to it; from md up it carries
// the full label.
export function AddButton({ label, shortLabel = "Tambah", className, ...props }: AddButtonProps) {
  return (
    <Button
      type="button"
      aria-label={label}
      title={label}
      className={cn("h-11 shrink-0 gap-1.5 px-5", className)}
      {...props}
    >
      <Plus className="size-4" strokeWidth={2.4} aria-hidden="true" />
      <span className="md:hidden">{shortLabel}</span>
      <span className="hidden md:inline">{label}</span>
    </Button>
  );
}
