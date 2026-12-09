import Link from "next/link";
import { notFound } from "next/navigation";
import { api, HydrateClient } from "@/trpc/server";
import { PageHeader } from "@/components/page-header";
import { LedgerLine, RuleLabel, Stamp, TotalRow } from "@/components/ledger";
import { StatusMark } from "@/components/status-mark";
import { Button } from "@/components/ui/button";
import { daysBetween, formatDateId, monthLabel, todayJakarta } from "@/lib/dates";
import { formatNumberId, formatRupiah, toRupiahNumber } from "@/lib/money";

type Props = {
  params: Promise<{
    id: string;
  }>;
};

const RENTAL_STATUS: Record<string, string> = {
  active: "Aktif",
  completed: "Selesai",
  terminated: "Dihentikan",
  cancelled: "Dibatalkan",
};

export const metadata = { title: "Detail tagihan" };

// ADR 0008: every number on this page comes from computeArrears via the report router.
export default async function DetailTagihanPage({ params }: Props) {
  const { id } = await params;

  let detail;
  try {
    detail = await api.report.rentalPaymentDetail(id);
  } catch {
    notFound();
  }
  void api.report.rentalPaymentDetail.prefetch(id);
  // ADR 0016: late fee and promise come from the same status the other screens use.
  const status = (await api.report.paymentStatus())?.find((row) => String(row.rental.id) === id);

  const { rental, payments, arrears } = detail;
  const today = todayJakarta();
  const oldestDue = arrears.months.find((m) => m.month === arrears.oldestUnpaidMonth)?.dueDate;

  const totalLabel =
    arrears.outstanding > 0 ? "Kurang" : arrears.credit > 0 ? "Lebih bayar" : "Sisa tagihan";
  const totalAmount = arrears.outstanding > 0 ? arrears.outstanding : arrears.credit;

  return (
    <HydrateClient>
      <PageHeader
        title={rental.tenants.name || "Tanpa nama"}
        kicker={
          <Link href="/laporan" className="hover:underline">
            ‹ Tagihan · {rental.houses.name} · {rental.houses.apartments.name}
          </Link>
        }
      />

      <section className="pt-4">
        <div className="relative">
          <TotalRow
            label={totalLabel}
            amount={formatNumberId(totalAmount)}
            tone={arrears.outstanding > 0 ? "overdue" : "paid"}
          />
          {arrears.status !== "menunggak" && arrears.months.length > 0 && (
            <Stamp className="absolute -top-7 right-12 bg-background">Lunas</Stamp>
          )}
        </div>
        {arrears.lateDays > 0 && oldestDue && (
          <p className="mt-2 type-caption text-muted-foreground">
            Telat {arrears.lateDays} hari sejak jatuh tempo {formatDateId(oldestDue)}.
          </p>
        )}
        {status && (status.lateFee.owed > 0 || status.lateFee.paid > 0 || status.lateFee.waived) && (
          <div className="mt-3">
            <LedgerLine
              label="Denda keterlambatan"
              value={status.lateFee.waived ? "Dibebaskan" : formatRupiah(status.lateFee.accrued)}
            />
            {!status.lateFee.waived && status.lateFee.paid > 0 && (
              <LedgerLine label="Denda sudah dibayar" value={formatRupiah(status.lateFee.paid)} />
            )}
            {!status.lateFee.waived && (
              <LedgerLine label="Denda belum dibayar" value={formatRupiah(status.lateFee.owed)} />
            )}
          </div>
        )}
        {status?.promise && (
          <p className="mt-3 type-caption text-maint">
            Berjanji: {status.promise.note}. Ditinjau {formatDateId(status.promise.review_on)}.
          </p>
        )}
        {/* Desktop: the action sits with the total it settles. Mobile keeps it at the thumb, below. */}
        <div className="mt-4 hidden md:block">
          <Button asChild>
            <Link href={`/pembayaran?rental=${id}`}>
              Catat pembayaran {(rental.tenants.name || "").split(" ")[0]}
            </Link>
          </Button>
        </div>
      </section>

      <div className="xl:grid xl:grid-cols-2 xl:gap-x-10">
        <section>
          <RuleLabel>Per bulan</RuleLabel>
          {arrears.months.length === 0 ? (
            <p className="py-6 type-caption text-muted-foreground">
              Sewa belum dimulai, belum ada tagihan.
            </p>
          ) : (
            <ul className="space-y-2">
              {arrears.months.map((m) => (
                <li key={m.month} className="rounded-2xl border border-border bg-card px-4 py-3">
                  <div className="flex items-baseline gap-2">
                    <span className="type-body font-semibold">{monthLabel(m.month)}</span>
                    <span className="leader" aria-hidden="true" />
                    <span className="type-amount">{formatNumberId(m.due)}</span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-3">
                    <span className="type-caption text-muted-foreground">
                      Tempo {formatDateId(m.dueDate)}
                    </span>
                    {m.status === "lunas" ? (
                      <StatusMark tone="paid">Lunas</StatusMark>
                    ) : m.status === "sebagian" ? (
                      <StatusMark tone="partial">
                        Kurang {formatNumberId(m.due - m.paid)}
                      </StatusMark>
                    ) : m.status === "belum" ? (
                      <StatusMark tone="overdue">
                        Telat {daysBetween(m.dueDate, today)} hari
                      </StatusMark>
                    ) : (
                      <StatusMark tone="neutral">Belum jatuh tempo</StatusMark>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div>
          <section>
            <RuleLabel>Pembayaran tercatat</RuleLabel>
            {payments.length === 0 ? (
              <p className="py-6 type-caption text-muted-foreground">Belum ada pembayaran.</p>
            ) : (
              payments.map((p) => (
                <div key={p.id} className="mb-2 rounded-2xl border border-border bg-card px-4 py-3">
                  <div className="flex items-baseline gap-2">
                    <span className="type-body font-semibold">
                      {monthLabel(p.for_month.slice(0, 7))}
                      {p.kind === "fee" ? " · Denda" : ""}
                    </span>
                    <span className="leader" aria-hidden="true" />
                    <span className="type-amount">
                      {formatNumberId(toRupiahNumber(p.amount))}
                    </span>
                  </div>
                  <p className="mt-1.5 type-caption text-muted-foreground">
                    Dicatat {formatDateId(todayJakarta(new Date(p.created_at)))}
                    {p.note ? ` · ${p.note}` : ""}
                  </p>
                </div>
              ))
            )}
          </section>

          <section>
            <RuleLabel>Sewa</RuleLabel>
            <LedgerLine label="Harga per bulan" value={formatNumberId(rental.monthly_price)} />
            <LedgerLine label="Mulai sewa" value={formatDateId(rental.move_in)} />
            <LedgerLine label="Akhir sewa" value={formatDateId(rental.move_out)} />
            <LedgerLine
              label="Status"
              value={RENTAL_STATUS[rental.status] ?? rental.status}
              plain
            />
            {rental.tenants.phone && (
              <LedgerLine
                label="Telepon"
                value={
                  <a href={`tel:${rental.tenants.phone}`} className="text-primary hover:underline">
                    {rental.tenants.phone}
                  </a>
                }
              />
            )}
          </section>
        </div>
      </div>

      <div className="pt-6 md:hidden">
        <Button asChild size="lg" className="w-full">
          <Link href={`/pembayaran?rental=${id}`}>
            Catat pembayaran {(rental.tenants.name || "").split(" ")[0]}
          </Link>
        </Button>
      </div>
    </HydrateClient>
  );
}
