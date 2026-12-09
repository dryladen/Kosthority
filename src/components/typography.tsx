import type { ElementType, ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

/**
 * The type roles of docs/design/DESIGN.md section 5, defined in globals.css.
 * Pick a role by meaning. Do not write raw sizes (text-[13px], tracking-[...]) in feature code.
 */
const ROLES = {
  /** Hero number, one per screen. */
  display: { className: "type-display", tag: "p" },
  /** Statement headline on auth screens and empty states. */
  headline: { className: "type-headline", tag: "h1" },
  /** Page title. */
  title: { className: "type-title", tag: "h1" },
  /** Section or sheet heading. */
  heading: { className: "type-heading", tag: "h2" },
  /** Default reading text. */
  body: { className: "type-body", tag: "p" },
  /** Secondary line: context under a name, helper text. */
  caption: { className: "type-caption", tag: "p" },
  /** Smallest readable text: status text, footnotes. */
  fine: { className: "type-fine", tag: "p" },
  /** Printed-form label in capitals (JUMLAH, KAMAR). */
  label: { className: "type-label", tag: "p" },
  /** Same label, inked, for totals. */
  labelStrong: { className: "type-label-strong", tag: "span" },
  /** Rupiah amount, room number, nota number. */
  amount: { className: "type-amount", tag: "span" },
  /** Larger amount, for totals. */
  amountLg: { className: "type-amount-lg", tag: "span" },
} as const;

export type TextRole = keyof typeof ROLES;

type TextProps<T extends ElementType> = {
  role: TextRole;
  /** Override the default element, for example role="heading" as="h3". */
  as?: T;
} & Omit<ComponentPropsWithoutRef<T>, "role" | "as">;

export function Text<T extends ElementType = "p">({
  role,
  as,
  className,
  ...props
}: TextProps<T>) {
  const spec = ROLES[role];
  const Component: ElementType = as ?? spec.tag;
  return <Component className={cn(spec.className, className)} {...props} />;
}
