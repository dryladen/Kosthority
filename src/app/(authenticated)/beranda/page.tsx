import Link from "next/link";
import { api, HydrateClient } from "@/trpc/server";
import { PageHeader } from "@/components/page-header";
import { LedgerLine, RuleLabel, TotalRow } from "@/components/ledger";
import { StatusMark } from "@/components/status-mark";
import { Button } from "@/components/ui/button";
import { currentMonthJakarta, monthLabel } from "@/lib/dates";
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
          <h2 className="mt-2 text-2xl font-bold leading-[1.1] tracking-tight">
            Buku kas Anda masih kosong.
          </h2>
          <p className="mt-2.5 text-base text-muted-foreground">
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
                <span className="num w-4 text-muted-foreground">{index + 1}</span>
                <span className="text-base font-semibold">{step.label}</span>
                <span className="leader" aria-hidden="true" />
                <span className="text-sm font-semibold text-primary">Buka ›</span>
              </Link>
            </li>
          ))}
        </ol>
      </HydrateClient>
    );
  }

  return (
    <HydrateClient>
      <PageHeader
        title="Beranda"
        kicker={todayLabel()}
        actions={
          <Button asChild variant="outline" className="hidden md:inline-flex">
            <Link href="/pembayaran?baru=1">Catat pembayaran</Link>
          </Button>
        }
      />

      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_280px] xl:gap-8">
        <div>
          <section className="pt-5">
            <p className="kicker">Sudah lewat jatuh tempo</p>
            <p
              className={`num mt-2 text-[40px] font-bold leading-none tracking-[-0.05em] md:text-5xl ${
                totalOutstanding > 0 ? "text-overdue" : "text-paid"
              }`}
            >
              <span className="mr-1.5 text-lg font-normal tracking-normal text-muted-foreground">
                Rp
              </span>
              {formatNumberId(totalOutstanding)}
            </p>
            <p className="mt-2.5 text-base">
              {behind.length > 0
                ? `dari ${behind.length} penyewa, paling lama ${longestLate} hari.`
                : "Semua tagihan yang sudah jatuh tempo lunas."}
            </p>
            {behind.length > 0 && (
              <Button
                asChild
                variant="outline"
                size="lg"
                className="mt-3.5 w-full md:w-auto"
              >
                <Link href="/laporan">Tagih {behind.length} penyewa</Link>
              </Button>
            )}
          </section>

          {behind.length > 0 && (
            <section>
              <RuleLabel>Belum bayar</RuleLabel>

              {/* Mobile: ledger lines */}
              <ul className="md:hidden">
                {behind.map((r) => (
                  <li key={r.rental.id}>
                    <Link
                      href={`/laporan/detail/${r.rental.id}`}
                      className="block border-b border-border pb-2.5 pt-3"
                    >
                      <div className="flex items-baseline gap-2">
                        <span className="min-w-0 max-w-[62%] truncate text-base font-semibold">
                          {r.rental.tenants.name || "Tanpa nama"}
                        </span>
                        <span className="leader" aria-hidden="true" />
                        <span className="num text-base font-semibold">
                          {formatNumberId(r.outstanding)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-3">
                        <span className="min-w-0 truncate text-sm text-muted-foreground">
                          {r.rental.houses.name} · {r.rental.houses.apartments.name} · tempo tgl{" "}
                          {Number(r.rental.move_in.slice(8, 10))}
                        </span>
                        <StatusMark
                          tone={r.partialPaymentMonths.length > 0 && r.missingMonths.length === 0 ? "partial" : "overdue"}
                        >
                          Telat {r.lateDays} hari
                        </StatusMark>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>

              {/* Desktop: ruled table */}
              <table className="hidden w-full md:table">
                <thead>
                  <tr className="border-b-2 border-rule-strong text-left text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    <th className="px-2 pb-2 pt-2.5 font-semibold">Penyewa</th>
                    <th className="px-2 pb-2 pt-2.5 font-semibold">Kamar</th>
                    <th className="px-2 pb-2 pt-2.5 font-semibold">Tempo</th>
                    <th className="px-2 pb-2 pt-2.5 font-semibold">Telat</th>
                    <th className="px-2 pb-2 pt-2.5 text-right font-semibold">Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  {behind.map((r) => (
                    <tr key={r.rental.id} className="h-14 border-b border-border hover:bg-accent/40">
                      <td className="whitespace-nowrap px-2 font-semibold">
                        <Link href={`/laporan/detail/${r.rental.id}`} className="hover:underline">
                          {r.rental.tenants.name || "Tanpa nama"}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-2 text-sm text-muted-foreground">
                        {r.rental.houses.name} · {r.rental.houses.apartments.name}
                      </td>
                      <td className="whitespace-nowrap px-2 text-sm text-muted-foreground">
                        tgl {Number(r.rental.move_in.slice(8, 10))}
                      </td>
                      <td className="px-2">
                        <StatusMark
                          tone={r.partialPaymentMonths.length > 0 && r.missingMonths.length === 0 ? "partial" : "overdue"}
                        >
                          {r.lateDays} hari
                        </StatusMark>
                      </td>
                      <td className="num px-2 text-right font-semibold">
                        {formatNumberId(r.outstanding)}
                      </td>
                    </tr>
                  ))}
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
            <p className="mt-2 text-xs text-muted-foreground">
              Pemasukan dihitung untuk bulan sewa {monthLabel(month)}.
            </p>
          </section>
        </div>
      </div>
    </HydrateClient>
  );
}
