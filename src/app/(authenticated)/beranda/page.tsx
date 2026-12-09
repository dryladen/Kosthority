import Link from "next/link";
import {
  ChevronRight,
  DoorOpen,
  Receipt,
  UserPlus,
  Wallet,
} from "lucide-react";
import { api, HydrateClient } from "@/trpc/server";
import { PageHeader } from "@/components/page-header";
import { LedgerLine, RuleLabel, TotalRow } from "@/components/ledger";
import { StatusMark } from "@/components/status-mark";
import { Button } from "@/components/ui/button";
import { dueSoon, oldestDueDate } from "@/lib/arrears";
import { overdueMessage, upcomingMessage } from "@/lib/whatsapp";
import { WhatsAppButton } from "@/components/whatsapp-button";
import {
  currentMonthJakarta,
  daysBetween,
  formatDayMonthId,
  monthLabel,
  todayJakarta,
} from "@/lib/dates";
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
  const [rooms, payments, expenses, paymentStatus, rentals] = await Promise.all(
    [
      api.room.list(),
      api.payment.list(),
      api.expense.list(),
      api.report.paymentStatus(),
      api.rental.list(),
    ],
  );

  void api.room.list.prefetch();
  void api.payment.list.prefetch();
  void api.expense.list.prefetch();
  void api.report.paymentStatus.prefetch();
  void api.rental.list.prefetch();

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
      { href: "/kamar?massal=1", label: "Buat kamar sekaligus" },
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
            Isi lima langkah ini sekali. Sesudahnya tagihan dan kas terhitung
            otomatis.
          </p>
        </section>
        <RuleLabel>Langkah</RuleLabel>
        <ol>
          {steps.map((step, index) => (
            <li key={step.href}>
              <Link
                href={step.href}
                className="flex min-h-14 items-center gap-3 rounded-xl px-2 py-2 hover:bg-accent/60"
              >
                <span className="type-amount flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                  {index + 1}
                </span>
                <span className="type-body min-w-0 flex-1 font-semibold">
                  {step.label}
                </span>
                <ChevronRight
                  className="h-5 w-5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ol>
      </HydrateClient>
    );
  }

  const occupancy =
    (rooms ?? []).length > 0
      ? Math.round((occupied / (rooms ?? []).length) * 100)
      : 0;
  const today = todayJakarta();
  const endingSoon = (rentals ?? []).filter(
    (r) =>
      r.status === "active" &&
      daysBetween(today, r.move_out.slice(0, 10)) <= 30,
  ).length;

  // Monthly estimate: running leases now, versus every non-maintenance room let at its list price.
  const contracted = (rentals ?? [])
    .filter((r) => r.status === "active")
    .reduce((sum, r) => sum + toRupiahNumber(r.monthly_price), 0);
  const potential = (rooms ?? [])
    .filter((room) => room.status !== "maintenance")
    .reduce((sum, room) => sum + toRupiahNumber(room.price), 0);
  const unrealized = Math.max(0, potential - contracted);
  const realizedPct =
    potential > 0
      ? Math.min(100, Math.round((contracted / potential) * 100))
      : 0;

  const totalFee = (paymentStatus ?? []).reduce(
    (sum, r) => sum + r.lateFee.owed,
    0,
  );
  // ADR 0016: a promise comes back for review on its date, whatever the tenant said.
  const toReview = (paymentStatus ?? [])
    .filter((r) => r.promise && r.promise.review_on <= today)
    .sort((a, b) =>
      (a.promise?.review_on ?? "").localeCompare(b.promise?.review_on ?? ""),
    );

  const upcoming = (paymentStatus ?? [])
    .filter((r) => r.rental.status === "active" && r.status !== "behind")
    .flatMap((r) => {
      const soon = dueSoon(r.arrears, today, 7);
      return soon ? [{ row: r, soon }] : [];
    })
    .sort((a, b) => a.soon.dueDate.localeCompare(b.soon.dueDate));

  const actions = [
    { href: "/pembayaran?baru=1", label: "Catat pembayaran", icon: Wallet },
    { href: "/kamar", label: "Isi kamar", icon: DoorOpen },
    { href: "/penyewa", label: "Penyewa baru", icon: UserPlus },
    { href: "/pengeluaran", label: "Catat pengeluaran", icon: Receipt },
  ];

  return (
    <HydrateClient>
      <PageHeader title="Beranda" kicker={todayLabel()} />

      {/* What needs attention first, in the same bordered card the Tagihan and Keuangan pages use. */}
      <section className="mt-4 rounded-2xl border border-border bg-card p-5">
        <p className="type-label">Sudah lewat jatuh tempo</p>
        <p
          className={`type-display mt-2 ${totalOutstanding > 0 ? "text-overdue" : "text-paid"}`}
        >
          <span className="type-body mr-1.5 font-normal tracking-normal text-muted-foreground">
            Rp
          </span>
          {formatNumberId(totalOutstanding)}
        </p>
        <p className="type-caption mt-2 text-muted-foreground">
          {behind.length > 0
            ? `dari ${behind.length} penyewa, paling lama ${longestLate} hari${totalFee > 0 ? `, ditambah denda ${formatRupiah(totalFee)}` : ""}`
            : "Semua tagihan yang sudah jatuh tempo lunas."}
        </p>
        {behind.length > 0 && (
          <Button asChild variant="outline" size="sm" className="mt-4">
            <Link href="/laporan?tampil=menunggak">Lihat tagihan</Link>
          </Button>
        )}
      </section>

      <RuleLabel>Aksi cepat</RuleLabel>
      <nav
        aria-label="Aksi cepat"
        className="grid grid-cols-2 gap-3 md:grid-cols-4"
      >
        {actions.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex min-w-0 flex-col items-start gap-2.5 rounded-2xl border border-border bg-card p-3.5 transition-colors hover:bg-accent/40 active:bg-accent/60 md:flex-row md:items-center md:gap-3 md:p-3"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="type-caption block min-w-0 max-w-full font-semibold leading-tight [overflow-wrap:anywhere]">
              {label}
            </span>
          </Link>
        ))}
      </nav>

      <RuleLabel>Ringkasan</RuleLabel>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <Widget label="Kas bulan ini" href="/keuangan">
          <p
            className={`type-title ${net >= 0 ? "text-paid" : "text-overdue"}`}
          >
            {formatRupiah(net)}
          </p>
          <p className="type-caption mt-1.5 text-muted-foreground">
            Masuk <span className="num">{formatNumberId(income)}</span> · Keluar{" "}
            <span className="num">{formatNumberId(spent)}</span>
          </p>
        </Widget>

        <Widget label="Hunian" href="/kamar">
          <p className="type-title">
            {occupancy}%{" "}
            <span className="type-caption font-normal text-muted-foreground">
              terisi
            </span>
          </p>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-secondary"
            role="presentation"
          >
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${occupancy}%` }}
            />
          </div>
          <p className="type-caption mt-1.5 text-muted-foreground">
            {occupied} terisi · {vacant} kosong · {maintenance} perawatan
          </p>
        </Widget>

        <Widget label="Estimasi pendapatan per bulan" href="/penghuni">
          <p className="type-title">{formatRupiah(contracted)}</p>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-secondary"
            role="presentation"
          >
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${realizedPct}%` }}
            />
          </div>
          <p className="type-caption mt-1.5 text-muted-foreground">
            Jika semua kamar terisi:{" "}
            <span className="num">{formatRupiah(potential)}</span>
            {unrealized > 0 ? ` (kurang ${formatRupiah(unrealized)})` : ""}
          </p>
        </Widget>

        <Widget label="Kamar kosong" href="/kamar">
          <p className="type-title">{vacant}</p>
          <p className="type-caption mt-1.5 text-muted-foreground">
            {vacant > 0
              ? "Siap disewakan. Pilih Isi kamar di daftar kamar."
              : "Semua kamar sudah terisi."}
          </p>
        </Widget>

        <Widget label="Sewa berakhir 30 hari" href="/penghuni">
          <p className="type-title">{endingSoon}</p>
          <p className="type-caption mt-1.5 text-muted-foreground">
            {endingSoon > 0
              ? "Hubungi penyewa untuk perpanjangan."
              : "Belum ada kontrak yang segera habis."}
          </p>
        </Widget>
      </div>

      <div>
        {toReview.length > 0 && (
          <section>
            <RuleLabel>Janji perlu ditinjau · {toReview.length}</RuleLabel>
            <ul className="space-y-2">
              {toReview.map((r) => (
                <li
                  key={r.rental.id}
                  className="flex items-center gap-2 py-2.5"
                >
                  <Link
                    href={`/laporan/detail/${r.rental.id}`}
                    className="min-w-0 flex-1"
                  >
                    <p className="type-body truncate font-semibold">
                      {r.rental.tenants.name || "Tanpa nama"}
                    </p>
                    <p className="type-caption truncate text-muted-foreground">
                      {r.promise?.note} · tinjau{" "}
                      {formatDayMonthId(r.promise?.review_on ?? today)}
                    </p>
                  </Link>
                  <span className="type-amount hidden sm:inline">
                    {formatNumberId(r.outstanding)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {upcoming.length > 0 && (
          <section>
            <RuleLabel>
              Jatuh tempo 7 hari ke depan · {upcoming.length}
            </RuleLabel>
            <ul className="space-y-2">
              {upcoming.map(({ row: r, soon }) => (
                <li
                  key={r.rental.id}
                  className="flex items-center gap-2 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="type-body truncate font-semibold">
                      {r.rental.tenants.name || "Tanpa nama"}
                    </p>
                    <p className="type-caption truncate text-muted-foreground">
                      {r.rental.houses.name} · {r.rental.houses.apartments.name}{" "}
                      · Tempo {formatDayMonthId(soon.dueDate)}
                    </p>
                  </div>
                  <span className="type-amount hidden sm:inline">
                    {formatNumberId(soon.remaining)}
                  </span>
                  <WhatsAppButton
                    phone={r.rental.tenants.phone}
                    text={upcomingMessage({
                      tenant: r.rental.tenants.name,
                      room: r.rental.houses.name,
                      building: r.rental.houses.apartments.name,
                      amount: soon.remaining,
                      dueDate: soon.dueDate,
                    })}
                    className="shrink-0"
                  />
                </li>
              ))}
            </ul>
          </section>
        )}

        {behind.length > 0 && (
          <section>
            <RuleLabel>Belum bayar</RuleLabel>

            {/* Mobile: ledger lines */}
            <ul className="space-y-3 md:hidden">
              {behind.map((r) => {
                const due = oldestDueDate(
                  r.oldestUnpaidMonth,
                  r.rental.move_in,
                );
                const partial =
                  r.partialPaymentMonths.length > 0 &&
                  r.missingMonths.length === 0;
                return (
                  <li
                    key={r.rental.id}
                    className="overflow-hidden rounded-2xl border border-border bg-card"
                  >
                    <Link
                      href={`/laporan/detail/${r.rental.id}`}
                      className="block px-4 pb-3 pt-4"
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
                          <p className="type-amount text-overdue">
                            {formatNumberId(r.outstanding)}
                          </p>
                          {r.lateFee.owed > 0 && (
                            <p className="type-fine text-overdue">
                              + denda {formatRupiah(r.lateFee.owed)}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <StatusMark tone={partial ? "partial" : "overdue"}>
                          Telat {r.lateDays} hari
                        </StatusMark>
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
                    <div className="flex gap-2 border-t border-border p-2">
                      <WhatsAppButton
                        phone={r.rental.tenants.phone}
                        label="WhatsApp"
                        className="h-10 flex-1"
                        text={overdueMessage({
                          tenant: r.rental.tenants.name,
                          room: r.rental.houses.name,
                          building: r.rental.houses.apartments.name,
                          amount: r.outstanding,
                          lateDays: r.lateDays,
                          fee: r.lateFee.owed,
                        })}
                      />
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="h-10 flex-1"
                      >
                        <Link href={`/pembayaran?rental=${r.rental.id}`}>
                          Catat bayar
                        </Link>
                      </Button>
                    </div>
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
                {behind.map((r) => {
                  const due = oldestDueDate(
                    r.oldestUnpaidMonth,
                    r.rental.move_in,
                  );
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
                        <StatusMark
                          tone={
                            r.partialPaymentMonths.length > 0 &&
                            r.missingMonths.length === 0
                              ? "partial"
                              : "overdue"
                          }
                        >
                          {r.partialPaymentMonths.length > 0 &&
                          r.missingMonths.length === 0
                            ? `Kurang, telat ${r.lateDays} hari`
                            : `Telat ${r.lateDays} hari`}
                        </StatusMark>
                        {due && (
                          <div className="type-caption mt-0.5 text-muted-foreground">
                            Tempo {formatDayMonthId(due)}
                          </div>
                        )}
                        {r.lateFee.owed > 0 && (
                          <div className="type-caption mt-0.5 text-overdue">
                            + denda {formatRupiah(r.lateFee.owed)}
                          </div>
                        )}
                        {r.promise && (
                          <div className="type-caption mt-0.5 text-maint">
                            Berjanji: {r.promise.note}
                          </div>
                        )}
                      </td>
                      <td className="type-amount px-2 text-right">
                        {formatNumberId(r.outstanding)}
                      </td>
                      <td className="whitespace-nowrap px-2">
                        <div className="flex items-center justify-end gap-2">
                          <WhatsAppButton
                            phone={r.rental.tenants.phone}
                            label="WhatsApp"
                            text={overdueMessage({
                              tenant: r.rental.tenants.name,
                              room: r.rental.houses.name,
                              building: r.rental.houses.apartments.name,
                              amount: r.outstanding,
                              lateDays: r.lateDays,
                              fee: r.lateFee.owed,
                            })}
                          />
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/pembayaran?rental=${r.rental.id}`}>
                              Catat bayar
                            </Link>
                          </Button>
                        </div>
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
    </HydrateClient>
  );
}

function Widget({
  label,
  href,
  className,
  children,
}: {
  label: string;
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`block rounded-2xl border border-border bg-card p-4 transition-colors hover:bg-accent/40 ${className ?? ""}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="type-label">{label}</p>
        <ChevronRight
          className="h-4 w-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
      </div>
      <div className="mt-2">{children}</div>
    </Link>
  );
}
