import Link from "next/link";
import { api, HydrateClient } from "@/trpc/server";
import { PageHeader } from "@/components/page-header";
import { RuleLabel, TotalRow } from "@/components/ledger";
import { StatusMark } from "@/components/status-mark";
import { Button } from "@/components/ui/button";
import { dueDateFor, oldestDueDate } from "@/lib/arrears";
import { currentMonthJakarta, formatDateId, formatDayMonthId, todayJakarta } from "@/lib/dates";
import { formatNumberId } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata = { title: "Tagihan" };

type Filter = "menunggak" | "lunas" | "semua";

export default async function TagihanPage({
  searchParams,
}: {
  searchParams: Promise<{ tampil?: string }>;
}) {
  const { tampil } = await searchParams;
  const filter: Filter = tampil === "lunas" || tampil === "semua" ? tampil : "menunggak";

  const all = (await api.report.paymentStatus()) ?? [];
  void api.report.paymentStatus.prefetch();

  const behind = all
    .filter((r) => r.status === "behind")
    .sort((a, b) => b.lateDays - a.lateDays);
  const settled = all
    .filter((r) => r.status !== "behind")
    .sort((a, b) => a.rental.tenants.name.localeCompare(b.rental.tenants.name));
  const totalOutstanding = behind.reduce((sum, r) => sum + r.outstanding, 0);

  const shown =
    filter === "lunas" ? settled : filter === "semua" ? [...behind, ...settled] : behind;

  const filters: { key: Filter; label: string; count: number; href: string }[] = [
    { key: "menunggak", label: "Menunggak", count: behind.length, href: "/laporan" },
    { key: "lunas", label: "Lunas", count: settled.length, href: "/laporan?tampil=lunas" },
    { key: "semua", label: "Semua", count: all.length, href: "/laporan?tampil=semua" },
  ];

  // One row per rental for the desktop table (mobile renders its own ledger lines below).
  const rows = shown.map((r) => {
    const isBehind = r.status === "behind";
    const partial = isBehind && r.partialPaymentMonths.length > 0 && r.missingMonths.length === 0;
    return {
      r,
      isBehind,
      due: isBehind
        ? oldestDueDate(r.oldestUnpaidMonth, r.rental.move_in)
        : dueDateFor(currentMonthJakarta(), r.rental.move_in),
      tone: isBehind ? (partial ? ("partial" as const) : ("overdue" as const)) : ("paid" as const),
      label: isBehind
        ? partial
          ? `Kurang, telat ${r.lateDays} hari`
          : `Telat ${r.lateDays} hari`
        : r.status === "overpaid"
          ? "Bayar di muka"
          : "Lunas",
      amount: isBehind ? r.outstanding : r.monthlyPrice,
    };
  });

  return (
    <HydrateClient>
      <PageHeader title="Tagihan" kicker={`Per ${formatDateId(todayJakarta())}`} />

      <nav
        aria-label="Saring tagihan"
        className="-mx-4 flex gap-5 px-4 md:mx-0 md:px-0"
      >
        {filters.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            aria-current={filter === item.key ? "page" : undefined}
            className={cn(
              "type-caption -mb-px border-b-[3px] border-transparent pb-2.5 pt-3.5 font-medium text-muted-foreground",
              filter === item.key && "border-primary font-bold text-primary"
            )}
          >
            {item.label} <span className="num">{item.count}</span>
          </Link>
        ))}
      </nav>

      <div className="pt-4">
        <TotalRow
          label="Sisa tagihan"
          amount={formatNumberId(totalOutstanding)}
          tone={totalOutstanding > 0 ? "overdue" : "paid"}
        />
      </div>

      <RuleLabel>
        {filter === "menunggak"
          ? "Paling lama menunggak"
          : filter === "lunas"
            ? "Sudah ditutup"
            : "Semua sewa"}
      </RuleLabel>

      {shown.length === 0 ? (
        <p className="type-body py-10 text-center text-muted-foreground">
          {filter === "menunggak"
            ? "Tidak ada tagihan yang menunggak."
            : "Belum ada sewa yang tercatat."}
        </p>
      ) : (
        <ul className="md:hidden">
          {shown.map((r) => {
            const isBehind = r.status === "behind";
            const partial = isBehind && r.partialPaymentMonths.length > 0 && r.missingMonths.length === 0;
            // Behind: the date "Telat N hari" counts from. Settled: this month's due date.
            const due = isBehind
              ? oldestDueDate(r.oldestUnpaidMonth, r.rental.move_in)
              : dueDateFor(currentMonthJakarta(), r.rental.move_in);
            return (
              <li key={r.rental.id}>
                <Link
                  href={`/laporan/detail/${r.rental.id}`}
                  className="block py-3.5 hover:bg-accent/40"
                >
                  <div className="flex items-baseline gap-2">
                    <span className="type-body min-w-0 max-w-[62%] truncate font-semibold">
                      {r.rental.tenants.name || "Tanpa nama"}
                    </span>
                    <span className="leader" aria-hidden="true" />
                    <span className="type-amount">
                      {formatNumberId(isBehind ? r.outstanding : r.monthlyPrice)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-3">
                    <span className="type-caption min-w-0 text-muted-foreground">
                      {r.rental.houses.name} · {r.rental.houses.apartments.name}
                      {due ? ` · Tempo ${formatDayMonthId(due)}` : ""}
                    </span>
                    {isBehind ? (
                      <StatusMark tone={partial ? "partial" : "overdue"}>
                        Telat {r.lateDays} hari
                      </StatusMark>
                    ) : r.status === "overpaid" ? (
                      <StatusMark tone="paid">Bayar di muka</StatusMark>
                    ) : (
                      <StatusMark tone="paid">Lunas</StatusMark>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {/* Desktop: ruled table, with the action on the row it belongs to */}
      {shown.length > 0 && (
        <table className="hidden w-full md:table">
          <thead>
            <tr className="type-label border-b border-border text-left">
              <th className="px-2 pb-2 pt-2.5 font-semibold">Penyewa</th>
              <th className="px-2 pb-2 pt-2.5 font-semibold">Status</th>
              <th className="px-2 pb-2 pt-2.5 text-right font-semibold">
                {filter === "menunggak" ? "Sisa" : "Jumlah"}
              </th>
              <th className="px-2 pb-2 pt-2.5" aria-label="Aksi" />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ r, isBehind, due, tone, label, amount }) => (
              <tr key={r.rental.id} className="h-16 hover:bg-accent/40">
                <td className="whitespace-nowrap px-2">
                  <Link
                    href={`/laporan/detail/${r.rental.id}`}
                    className="type-body font-semibold hover:underline"
                  >
                    {r.rental.tenants.name || "Tanpa nama"}
                  </Link>
                  <div className="type-caption text-muted-foreground">
                    {r.rental.houses.name} · {r.rental.houses.apartments.name}
                  </div>
                </td>
                <td className="whitespace-nowrap px-2">
                  <StatusMark tone={tone}>{label}</StatusMark>
                  {due && (
                    <div className="type-caption mt-0.5 text-muted-foreground">
                      Tempo {formatDayMonthId(due)}
                    </div>
                  )}
                </td>
                <td className="type-amount px-2 text-right">{formatNumberId(amount)}</td>
                <td className="px-2 text-right">
                  {isBehind ? (
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/pembayaran?rental=${r.rental.id}`}>Catat bayar</Link>
                    </Button>
                  ) : (
                    <Button asChild variant="ghost" size="sm">
                      <Link href={`/laporan/detail/${r.rental.id}`}>Lihat detail</Link>
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </HydrateClient>
  );
}
