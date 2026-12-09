import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { whatsappUrl } from "@/lib/whatsapp";

// WhatsApp brand green; white text on it keeps a readable contrast.
const GREEN = "border-transparent bg-[#128C7E] text-white hover:bg-[#0e7266] hover:text-white";

// Opens WhatsApp with the message prefilled. Renders nothing when the tenant has no usable number.
export function WhatsAppButton({
  phone,
  text,
  label,
  className,
}: {
  phone: string | null | undefined;
  text: string;
  /** Without a label it is a round icon button. */
  label?: string;
  className?: string;
}) {
  const href = whatsappUrl(phone, text);
  if (!href) return null;
  return label ? (
    <Button asChild variant="outline" size="sm" className={cn(GREEN, className)}>
      <a href={href} target="_blank" rel="noreferrer">
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        {label}
      </a>
    </Button>
  ) : (
    <Button asChild variant="outline" size="icon" className={cn(GREEN, className)}>
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        aria-label="Hubungi lewat WhatsApp"
      >
        <MessageCircle className="h-5 w-5" aria-hidden="true" />
      </a>
    </Button>
  );
}
