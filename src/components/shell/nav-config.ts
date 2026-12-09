// Navigation by job, not by database table (docs/design/NAVIGATION.md). Routes are unchanged.
import { BookOpenText, Building2, House, ReceiptText, type LucideIcon } from "lucide-react";

export type NavLink = { label: string; href: string };
export type NavGroup = { label: string; items: NavLink[] };

export const NAV_GROUPS: NavGroup[] = [
  { label: "Utama", items: [{ label: "Beranda", href: "/beranda" }] },
  {
    label: "Tagih",
    items: [
      { label: "Tagihan", href: "/laporan" },
      { label: "Riwayat pembayaran", href: "/pembayaran" },
    ],
  },
  {
    label: "Kamar",
    items: [
      { label: "Kamar", href: "/kamar" },
      { label: "Penghuni", href: "/penghuni" },
    ],
  },
  {
    label: "Uang",
    items: [
      { label: "Keuangan", href: "/keuangan" },
      { label: "Pengeluaran", href: "/pengeluaran" },
    ],
  },
  {
    label: "Data",
    items: [
      { label: "Bangunan", href: "/bangunan" },
      { label: "Penyewa", href: "/penyewa" },
      { label: "Catatan", href: "/catatan" },
    ],
  },
];

// Mobile bottom tabs. `also` lists sibling routes that keep the tab highlighted.
export type NavTab = { label: string; href: string; also: string[]; icon: LucideIcon };

export const TABS: NavTab[] = [
  { label: "Beranda", href: "/beranda", also: [], icon: House },
  { label: "Tagihan", href: "/laporan", also: ["/pembayaran"], icon: ReceiptText },
  { label: "Kamar", href: "/kamar", also: ["/penghuni"], icon: Building2 },
  { label: "Keuangan", href: "/keuangan", also: ["/pengeluaran"], icon: BookOpenText },
];

/** The raised centre action of the tab bar: the thing the owner does most. */
export const PRIMARY_ACTION = { label: "Catat bayar", href: "/pembayaran?baru=1" };

// Everything that does not fit the tab bar, opened from the header menu button.
export const MORE_GROUPS: NavGroup[] = [
  { label: "Kamar", items: [{ label: "Penghuni", href: "/penghuni" }] },
  {
    label: "Data induk",
    items: [
      { label: "Bangunan", href: "/bangunan" },
      { label: "Penyewa", href: "/penyewa" },
    ],
  },
  {
    label: "Catatan uang",
    items: [
      { label: "Riwayat pembayaran", href: "/pembayaran" },
      { label: "Pengeluaran", href: "/pengeluaran" },
    ],
  },
  { label: "Lain-lain", items: [{ label: "Catatan", href: "/catatan" }] },
];

export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** The group a page belongs to, used as the small kicker above page titles. */
export function groupLabelFor(pathname: string): string {
  for (const group of NAV_GROUPS) {
    if (group.items.some((item) => isActivePath(pathname, item.href))) {
      return group.label === "Utama" ? "Kosthority" : group.label;
    }
  }
  return "Kosthority";
}
