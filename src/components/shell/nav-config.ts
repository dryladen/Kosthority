// Navigation by job, not by database table (docs/design/NAVIGATION.md). Routes are unchanged.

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
export const TABS: { label: string; href: string; also: string[] }[] = [
  { label: "Beranda", href: "/beranda", also: [] },
  { label: "Tagihan", href: "/laporan", also: ["/pembayaran"] },
  { label: "Kamar", href: "/kamar", also: ["/penghuni"] },
  { label: "Keuangan", href: "/keuangan", also: ["/pengeluaran"] },
];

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
