import { formatDateId } from "./dates";
import { formatNumberId } from "./money";

/** Indonesian numbers as WhatsApp wants them: digits only, country code 62, no leading 0. Null when it cannot be a phone. */
export function normalizePhoneId(
  raw: string | null | undefined,
): string | null {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (!digits) return null;
  const local = digits.startsWith("62")
    ? digits.slice(2)
    : digits.startsWith("0")
      ? digits.slice(1)
      : digits;
  if (!local.startsWith("8")) return null;
  return local.length >= 8 && local.length <= 13 ? `62${local}` : null;
}

/** Click-to-chat link; opens WhatsApp with the message ready to send. */
export function whatsappUrl(
  phone: string | null | undefined,
  text?: string,
): string | null {
  const number = normalizePhoneId(phone);
  if (!number) return null;
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

type Who = { tenant: string; room: string; building: string };

export function overdueMessage(
  who: Who & { amount: number; lateDays: number; fee?: number },
): string {
  return `Halo ${who.tenant || "Bapak/Ibu"}, kami dari ${who.building}. Mengingatkan sewa ${who.room} sebesar Rp ${formatNumberId(who.amount)} sudah lewat jatuh tempo ${who.lateDays} hari.${who.fee ? ` Ditambah denda keterlambatan Rp ${formatNumberId(who.fee)}.` : ""} Mohon dibantu pembayarannya ya. Terima kasih.`;
}

export function upcomingMessage(
  who: Who & { amount: number; dueDate: string },
): string {
  return `Halo ${who.tenant || "Bapak/Ibu"}, kami dari ${who.building}. Mengingatkan sewa ${who.room} sebesar Rp ${formatNumberId(who.amount)} akan jatuh tempo pada ${formatDateId(who.dueDate)}. Terima kasih.`;
}

export function greetingMessage(who: {
  tenant: string;
  building?: string;
}): string {
  return `Halo ${who.tenant || "Bapak/Ibu"}${who.building ? `, kami dari ${who.building}` : ""}.`;
}
