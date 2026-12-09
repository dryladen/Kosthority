import Link from "next/link";
import { api, HydrateClient } from "@/trpc/server";
import { PageHeader } from "@/components/page-header";
import { LedgerLine, RuleLabel, TotalRow } from "@/components/ledger";
import { StatusMark } from "@/components/status-mark";
import { Button } from "@/components/ui/button";
import { oldestDueDate } from "@/lib/arrears";
import { currentMonthJakarta, formatDayMonthId, monthLabel } from "@/lib/dates";
import { formatNumberId, formatRupiah, toRupiahNumber } from "@/lib/money";

export const metadata = { title: "Beranda" };

const todayLabel = () =>
  new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

export default async function BerandaPage() {
  const [rooms, payments, expenses, paymentStatus] = await Promise.all([
    api.room.list(),
    api.payment.list(),
    api.expense.list(),
    api.report.paymentStatus(),
  ]);

  void api.room.list.prefetch();
  void api.payment.list.prefetch();
  void api.expense.list.prefetch();
  void api.report.paymentStatus.prefetch();

  // ADR 0008: everything past its due date and not fully paid, oldest first.
  const behind = (paymentStatus ?? [])
    .filter((r) => r.status === "behind")
    .sort((a, b) => b.lateDays - a.lateDays);
  const totalOutstanding = behind.reduce((sum, r) => sum + r.outstanding, 0);
  const longestLate = behind[0]?.lateDays ?? 0;

  const count = (status: string) =>
    (rooms ?? []).filter((room) => room.status === status).length;
  const occupied = count("occupied");
  const maintenance = count("maintenance");
  const vacant = (rooms ?? []).length - occupied - maintenance;

  // ADR 0009: income is counted for the rental month, expenses by expense date.
  const month = currentMonthJakarta();
  const income = (payments ?? [])
    .filter((p) => p.for_month.startsWith(month))
    .reduce((sum, p) => sum + toRupiahNumber(p.amount), 0);
  const spent = (expenses ?? [])
    .filter((e) => e.expense_date.startsWith(month))
    .reduce((sum, e) => sum + toRupiahNumber(e.amount), 0);
  const net = income - spent;

  // First run: an empty book must not claim "everything is paid". Guide the owner instead.
  if ((rooms ?? []).length === 0 && (paymentStatus ?? []).length === 0) {
    const steps = [
      { href: "/bangunan", label: "Tambah bangunan" },
      { href: "/kamar", label: "Tambah kamar dan harganya" },
      { href: "/penyewa", label: "Catat penyewa" },
      { href: "/penghuni", label: "Buat sewa untuk penyewa" },
      { href: "/pembayaran?baru=1", label: "Catat pembayaran pertama" },
    ];
    return (
      <HydrateClient>
        <PageHeader title="Beranda" kicker={todayLabel()} />
        <section className="pt-5">
          <p className="kicker">Mulai dari sini</p>
          <h2 className="type-title mt-2">Buku kas Anda masih kosong.</h2>
          <p className="type-body mt-2.5 text-muted-foreground">
            Isi lima langkah ini sekali. Sesudahnya tagihan dan kas terhitung otomatis.
          </p>
        </section>
        <RuleLabel>Langkah</RuleLabel>
        <ol>
          {steps.map((step, index) => (
            <li key={step.href}>
              <Link
                href={step.href}
                className="flex min-h-14 items-baseline gap-3 border-b border-border py-3.5 hover:bg-accent/40"
              >
                <span className="type-amount w-4 text-muted-foreground">{index + 1}</span>
                <span className="type-body font-semibold">{step.label}</span>
                <span className="leader" aria-hidden="true" />
                <span className="type-caption font-semibold text-primary">Buka ›</span>
              </Link>
            </li>
          ))}
        </ol>
      </HydrateClient>
    );
  }

  return (
    <HydrateClient>
      <PageHeader title="Beranda" kicker={todayLabel()} />

      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_280px] xl:gap-8">
        <div>
          <section className="pt-5">
            <p className="type-label">Sudah lewat jatuh tempo</p>
            <p
              className={`type-display mt-2 ${
                totalOutstanding > 0 ? "text-overdue" : "text-paid"
              }`}
            >
              <span className="type-body mr-1.5 font-normal tracking-normal text-muted-foreground">
                Rp
              </span>
              {formatNumberId(totalOutstanding)}
            </p>
            <p className="type-body mt-2.5">
              {behind.length > 0
                ? `dari ${behind.length} penyewa, paling lama ${longestLate} hari.`
                : "Semua tagihan yang sudah jatuh tempo lunas."}
            </p>

            {/* Mobile: the filled action is the tab bar's Catat bayar, so "Tagih" is an outline here. */}
            <div className="mt-4 flex flex-col gap-3 md:flex-row">
              {behind.length > 0 && (
                <>
                  <Button asChild variant="outline" size="lg" className="w-full md:hidden">
                    <Link href="/laporan">Tagih {behind.length} penyewa</Link>
                  </Button>
                  <Button asChild className="hidden md:inline-flex">
                    <Link href="/laporan">Tagih {behind.length} penyewa</Link>
                  </Button>
                </>
              )}
              <Button asChild variant="outline" className="hidden md:inline-flex">
                <Link href="/pembayaran?baru=1">Catat pembayaran</Link>
              </Button>
            </div>
          </section>

          {behind.length > 0 && (
            <section>
              <RuleLabel>Belum bayar</RuleLabel>

              {/* Mobile: ledger lines */}
              <ul className="md:hidden">
                {behind.map((r) => {
                  const due = oldestDueDate(r.oldestUnpaidMonth, r.rental.move_in);
                  return (
                    <li key={r.rental.id}>
                      <Link
                        href={`/laporan/detail/${r.rental.id}`}
                        className="block border-b border-border pb-2.5 pt-3"
                      >
                        <div className="flex items-baseline gap-2">
                          <span className="type-body min-w-0 max-w-[62%] truncate font-semibold">
                            {r.rental.tenants.name || "Tanpa nama"}
                          </span>
                          <span className="leader" aria-hidden="true" />
                          <span className="type-amount">{formatNumberId(r.outstanding)}</span>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between gap-3">
                          <span className="type-caption min-w-0 truncate text-muted-foreground">
                            {r.rental.houses.name} · {r.rental.houses.apartments.name}
                            {due ? ` · Tempo ${formatDayMonthId(due)}` : ""}
                          </span>
                          <StatusMark
                            tone={
                              r.partialPaymentMonths.length > 0 && r.missingMonths.length === 0
                                ? "partial"
                                : "overdue"
                            }
                          >
                            Telat {r.lateDays} hari
                          </StatusMark>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>

              {/* Desktop: ruled table, with the action on the row it belongs to */}
              <table className="hidden w-full md:table">
                <thead>
                  <tr className="type-label border-b-2 border-rule-strong text-left">
                    <th className="px-2 pb-2 pt-2.5 font-semibold">Penyewa</th>
                    <th className="px-2 pb-2 pt-2.5 font-semibold">Status</th>
                    <th className="px-2 pb-2 pt-2.5 text-right font-semibold">Jumlah</th>
                    <th className="px-2 pb-2 pt-2.5" aria-label="Aksi" />
                  </tr>
                </thead>
                <tbody>
                  {behind.map((r) => {
                    const due = oldestDueDate(r.oldestUnpaidMonth, r.rental.move_in);
                    return (
                      <tr key={r.rental.id} className="h-16 border-b border-border hover:bg-accent/40">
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
                          <StatusMark
                            tone={
                              r.partialPaymentMonths.length > 0 && r.missingMonths.length === 0
                                ? "partial"
                                : "overdue"
                            }
                          >
                            {r.partialPaymentMonths.length > 0 && r.missingMonths.length === 0
                              ? `Kurang, telat ${r.lateDays} hari`
                              : `Telat ${r.lateDays} hari`}
                          </StatusMark>
                          {due && (
                            <div className="type-caption mt-0.5 text-muted-foreground">
                              Tempo {formatDayMonthId(due)}
                            </div>
                          )}
                        </td>
                        <td className="type-amount px-2 text-right">
                          {formatNumberId(r.outstanding)}
                        </td>
                        <td className="px-2 text-right">
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/pembayaran?rental=${r.rental.id}`}>Catat bayar</Link>
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <TotalRow
                className="mt-3 hidden md:flex"
                label="Sisa tagihan"
                amount={formatNumberId(totalOutstanding)}
                tone="overdue"
              />
            </section>
          )}
        </div>

        <div>
          <section>
            <RuleLabel>Kamar · {(rooms ?? []).length} kamar</RuleLabel>
            <LedgerLine label="Terisi" value={occupied} />
            <LedgerLine label="Kosong, siap disewakan" value={vacant} />
            <LedgerLine label="Dalam perawatan" value={maintenance} />
          </section>

          <section>
            <RuleLabel>Buku kas · {monthLabel(month)}</RuleLabel>
            <LedgerLine label="Pemasukan" value={formatNumberId(income)} />
            <LedgerLine label="Pengeluaran" value={formatNumberId(spent)} />
            <TotalRow
              className="mt-3"
              label="Selisih"
              amount={formatRupiah(net)}
              tone={net >= 0 ? "paid" : "overdue"}
            />
            <p className="type-fine mt-2 text-muted-foreground">
              Pemasukan dihitung untuk bulan sewa {monthLabel(month)}.
            </p>
          </section>
        </div>
      </div>
    </HydrateClient>
  );
}
