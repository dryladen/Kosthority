import Link from "next/link";
import { api, HydrateClient } from "@/trpc/server";
import { PageHeader } from "@/components/page-header";
import { BILLING_TABS } from "@/components/shell/nav-config";
import { RuleLabel } from "@/components/ledger";
import { StatusMark } from "@/components/status-mark";
import { SegmentedNav } from "@/components/segmented-nav";
import { Button } from "@/components/ui/button";
import { dueDateFor, oldestDueDate } from "@/lib/arrears";
import {
  currentMonthJakarta,
  formatDateId,
  formatDayMonthId,
  todayJakarta,
} from "@/lib/dates";
import { formatNumberId, formatRupiah } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata = { title: "Tagihan" };

type Filter = "semua" | "menunggak" | "lunas";
type Status = Awaited<ReturnType<typeof api.report.paymentStatus>>[number];

// Everything the cards and the table need about one rental, worked out once.
function describe(r: Status) {
  const isBehind = r.status === "behind";
  const partial =
    isBehind &&
    r.partialPaymentMonths.length > 0 &&
    r.missingMonths.length === 0;
  // Behind: the date "Telat N hari" counts from. Settled: this month's due date.
  const due = isBehind
    ? oldestDueDate(r.oldestUnpaidMonth, r.rental.move_in)
    : dueDateFor(currentMonthJakarta(), r.rental.move_in);
  const tone = isBehind
    ? partial
      ? ("partial" as const)
      : ("overdue" as const)
    : ("paid" as const);
  const label = isBehind
    ? partial
      ? `Kurang, telat ${r.lateDays} hari`
      : `Telat ${r.lateDays} hari`
    : r.status === "overpaid"
      ? "Bayar di muka"
      : "Lunas";
  return {
    isBehind,
    due,
    tone,
    label,
    amount: isBehind ? r.outstanding : r.monthlyPrice,
  };
}

export default async function TagihanPage({
  searchParams,
}: {
  searchParams: Promise<{ tampil?: string }>;
}) {
  const { tampil } = await searchParams;
  // "Semua" is the front door; the other two narrow it down.
  const filter: Filter =
    tampil === "menunggak" || tampil === "lunas" ? tampil : "semua";

  const all = (await api.report.paymentStatus()) ?? [];
  void api.report.paymentStatus.prefetch();

  const behind = all
    .filter((r) => r.status === "behind")
    .sort((a, b) => b.lateDays - a.lateDays);
  const settled = all
    .filter((r) => r.status !== "behind")
    .sort((a, b) => a.rental.tenants.name.localeCompare(b.rental.tenants.name));
  const totalOutstanding = behind.reduce((sum, r) => sum + r.outstanding, 0);
  const totalFee = all.reduce((sum, r) => sum + r.lateFee.owed, 0);

  const sections: { title: string; items: Status[] }[] =
    filter === "menunggak"
      ? [{ title: "Menunggak, paling lama dulu", items: behind }]
      : filter === "lunas"
        ? [{ title: "Sudah lunas", items: settled }]
        : [
            { title: `Menunggak · ${behind.length}`, items: behind },
            { title: `Lunas · ${settled.length}`, items: settled },
          ].filter((section) => section.items.length > 0);

  const tabs: { key: Filter; label: string; count: number; href: string }[] = [
    { key: "semua", label: "Semua", count: all.length, href: "/laporan" },
    {
      key: "menunggak",
      label: "Menunggak",
      count: behind.length,
      href: "/laporan?tampil=menunggak",
    },
    {
      key: "lunas",
      label: "Lunas",
      count: settled.length,
      href: "/laporan?tampil=lunas",
    },
  ];

  return (
    <HydrateClient>
      <PageHeader
        title="Tagihan"
        kicker={`Per ${formatDateId(todayJakarta())}`}
        tabs={BILLING_TABS}
      />

      {/* The state of the book at a glance. */}
      <section className="mt-4 rounded-2xl border border-border bg-card p-5">
        <p className="type-label">Sisa tagihan</p>
        <p
          className={cn(
            "type-display mt-2",
            totalOutstanding > 0 ? "text-overdue" : "text-paid",
          )}
        >
          <span className="type-body mr-1.5 font-normal tracking-normal text-muted-foreground">
            Rp
          </span>
          {formatNumberId(totalOutstanding)}
        </p>
        <p className="type-caption mt-2 text-muted-foreground">
          {behind.length > 0
            ? `dari ${behind.length} penyewa yang menunggak${totalFee > 0 ? `, ditambah denda ${formatRupiah(totalFee)}` : ""}`
            : all.length > 0
              ? "Semua tagihan yang sudah jatuh tempo lunas."
              : "Belum ada sewa yang tercatat."}
        </p>
      </section>

      {/* Segmented filter: one control, the front door first. */}
      <SegmentedNav
        label="Saring tagihan"
        className="mt-4"
        items={tabs.map((tab) => ({ ...tab, active: filter === tab.key }))}
      />

      {sections.length === 0 ||
      sections.every((section) => section.items.length === 0) ? (
        <div className="py-16 text-center">
          <p className="type-heading">
            {filter === "menunggak"
              ? "Tidak ada yang menunggak"
              : filter === "lunas"
                ? "Belum ada yang lunas"
                : "Belum ada sewa"}
          </p>
          <p className="type-caption mt-1.5 text-muted-foreground">
            {filter === "menunggak"
              ? "Semua tagihan yang sudah jatuh tempo lunas."
              : "Sewa yang tercatat akan muncul di sini."}
          </p>
        </div>
      ) : (
        sections.map((section) => (
          <section key={section.title}>
            <RuleLabel>{section.title}</RuleLabel>

            {/* Phone: one card per rental */}
            <ul className="space-y-3 md:hidden">
              {section.items.map((r) => {
                const { isBehind, due, tone, label, amount } = describe(r);
                return (
                  <li key={r.rental.id}>
                    <Link
                      href={`/laporan/detail/${r.rental.id}`}
                      className="block rounded-2xl border border-border bg-card px-4 py-3.5 active:bg-accent/60"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="type-body truncate font-semibold">
                            {r.rental.tenants.name || "Tanpa nama"}
                          </p>
                          <p className="type-caption truncate text-muted-foreground">
                            {r.rental.houses.name} ·{" "}
                            {r.rental.houses.apartments.name}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p
                            className={cn(
                              "type-amount",
                              isBehind && "text-overdue",
                            )}
                          >
                            {formatNumberId(amount)}
                          </p>
                          {r.lateFee.owed > 0 && (
                            <p className="type-fine text-overdue">
                              + denda {formatRupiah(r.lateFee.owed)}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <StatusMark tone={tone}>{label}</StatusMark>
                        {due && (
                          <span className="type-fine text-muted-foreground">
                            Tempo {formatDayMonthId(due)}
                          </span>
                        )}
                      </div>
                      {r.promise && (
                        <p className="type-caption mt-3 rounded-xl bg-maint/10 px-3 py-2 text-maint">
                          Berjanji: {r.promise.note}
                        </p>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>

            {/* Desktop: ruled table, with the action on the row it belongs to */}
            <table className="hidden w-full md:table">
              <thead>
                <tr className="type-label border-b border-border text-left">
                  <th className="px-2 pb-2 pt-2.5 font-semibold">Penyewa</th>
                  <th className="px-2 pb-2 pt-2.5 font-semibold">Status</th>
                  <th className="px-2 pb-2 pt-2.5 text-right font-semibold">
                    Jumlah
                  </th>
                  <th className="px-2 pb-2 pt-2.5" aria-label="Aksi" />
                </tr>
              </thead>
              <tbody>
                {section.items.map((r) => {
                  const { isBehind, due, tone, label, amount } = describe(r);
                  return (
                    <tr key={r.rental.id} className="h-16 hover:bg-accent/40">
                      <td className="whitespace-nowrap px-2">
                        <Link
                          href={`/laporan/detail/${r.rental.id}`}
                          className="type-body font-semibold hover:underline"
                        >
                          {r.rental.tenants.name || "Tanpa nama"}
                        </Link>
                        <div className="type-caption text-muted-foreground">
                          {r.rental.houses.name} ·{" "}
                          {r.rental.houses.apartments.name}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-2">
                        <StatusMark tone={tone}>{label}</StatusMark>
                        {due && (
                          <div className="type-caption mt-0.5 text-muted-foreground">
                            Tempo {formatDayMonthId(due)}
                          </div>
                        )}
                        {r.promise && (
                          <div className="type-caption mt-0.5 text-maint">
                            Berjanji: {r.promise.note}
                          </div>
                        )}
                      </td>
                      <td className="px-2 text-right">
                        <div
                          className={cn(
                            "type-amount",
                            isBehind && "text-overdue",
                          )}
                        >
                          {formatNumberId(amount)}
                        </div>
                        {r.lateFee.owed > 0 && (
                          <div className="type-fine text-overdue">
                            + denda {formatRupiah(r.lateFee.owed)}
                          </div>
                        )}
                      </td>
                      <td className="px-2 text-right">
                        {isBehind ? (
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/pembayaran?rental=${r.rental.id}`}>
                              Catat bayar
                            </Link>
                          </Button>
                        ) : (
                          <Button asChild variant="ghost" size="sm">
                            <Link href={`/laporan/detail/${r.rental.id}`}>
                              Lihat detail
                            </Link>
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        ))
      )}
    </HydrateClient>
  );
}
