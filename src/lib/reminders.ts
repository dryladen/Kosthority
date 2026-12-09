// Text of the daily reminder (ADR 0015). Pure: pass the numbers in, get the notification out, or null when there is
// nothing worth interrupting the owner for. Everything is Indonesian and short enough for a lock screen.
import { formatRupiah } from "./money";

export type ReminderItem = {
  name: string;
  status: "behind" | "overpaid" | "current";
  outstanding: number;
  lateDays: number;
  /** A month of this rental falls due today and is not fully paid yet. */
  dueToday: boolean;
};

export type Reminder = {
  title: string;
  body: string;
  /** Where tapping the notification goes. */
  url: string;
};

const MAX_NAMES = 3;

const firstName = (name: string) => name.trim().split(/\s+/)[0] || "Tanpa nama";

function nameList(names: string[]): string {
  const shown = names.slice(0, MAX_NAMES);
  const rest = names.length - shown.length;
  return rest > 0 ? `${shown.join(", ")}, dan ${rest} lainnya` : shown.join(", ");
}

export function buildReminder(items: ReminderItem[]): Reminder | null {
  const behind = items.filter((item) => item.status === "behind");
  // A rental that is already behind is counted there; "due today" is for the ones still on time.
  const dueToday = items.filter((item) => item.dueToday && item.status !== "behind");

  if (behind.length === 0 && dueToday.length === 0) return null;

  const parts: string[] = [];
  if (dueToday.length > 0) {
    parts.push(`Jatuh tempo hari ini: ${nameList(dueToday.map((i) => firstName(i.name)))}.`);
  }
  if (behind.length > 0) {
    const total = behind.reduce((sum, item) => sum + item.outstanding, 0);
    const longest = Math.max(...behind.map((item) => item.lateDays));
    parts.push(
      `Menunggak ${formatRupiah(total)} dari ${behind.length} penyewa, paling lama ${longest} hari.`
    );
  }

  const title =
    behind.length > 0
      ? `${behind.length} tagihan menunggak`
      : `${dueToday.length} tagihan jatuh tempo hari ini`;

  return { title, body: parts.join(" "), url: "/laporan?tampil=menunggak" };
}
