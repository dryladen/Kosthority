"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "@/trpc/react";
import { PageHeader } from "@/components/page-header";
import { LedgerLine } from "@/components/ledger";
import { ReportSectionsSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { expenseCategoryLabels } from "@/utils/schemas/expense";
import { addMonths, currentMonthJakarta, monthLabel } from "@/lib/dates";
import { formatNumberId } from "@/lib/money";
import { cn } from "@/lib/utils";

// ADR 0009: Pemasukan is counted for the rental month, Pengeluaran by expense date.
export default function KeuanganPage() {
  const [ym, setYm] = useState(currentMonthJakarta());
  const [apartmentId, setApartmentId] = useState("all");

  const year = Number(ym.slice(0, 4));
  const month = Number(ym.slice(5, 7));

  const { data: apartments } = api.apartment.list.useQuery();
  const { data: report, isLoading } = api.report.financialReport.useQuery({
    apartment_id: apartmentId === "all" ? undefined : apartmentId,
    year,
    month,
  });

  const expenseLines = Object.entries(report?.expensesByCategory ?? {}).sort(
    (a, b) => b[1] - a[1]
  );
  const net = report?.netIncome ?? 0;

  return (
    <>
      <PageHeader
        title="Keuangan"
        kicker="Buku kas"
        tabs={[
          { label: "Ringkasan", href: "/keuangan" },
          { label: "Pengeluaran", href: "/pengeluaran" },
        ]}
      />

      {/* Which month and which building: one row on desktop, stacked on a phone. */}
      <div className="flex flex-col gap-3 pt-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center justify-between rounded-full bg-secondary md:justify-start">
          <button
            type="button"
            aria-label="Bulan sebelumnya"
            disabled={year <= 2020 && month === 1}
            onClick={() => setYm(addMonths(ym, -1))}
            className="flex h-11 w-11 items-center justify-center rounded-full text-primary hover:bg-accent disabled:opacity-40"
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={2.5} />
          </button>
          <h2 className="type-body min-w-40 text-center font-bold">{monthLabel(ym)}</h2>
          <button
            type="button"
            aria-label="Bulan berikutnya"
            disabled={year >= 2100 && month === 12}
            onClick={() => setYm(addMonths(ym, 1))}
            className="flex h-11 w-11 items-center justify-center rounded-full text-primary hover:bg-accent disabled:opacity-40"
          >
            <ChevronRight className="h-5 w-5" strokeWidth={2.5} />
          </button>
        </div>

        <Select value={apartmentId} onValueChange={setApartmentId}>
          <SelectTrigger aria-label="Bangunan" className="md:w-64">
            <SelectValue placeholder="Semua bangunan" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua bangunan</SelectItem>
            {apartments?.map((apartment) => (
              <SelectItem key={apartment.id} value={apartment.id}>
                {apartment.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading || !report ? (
        <ReportSectionsSkeleton />
      ) : (
        <>
          {/* The one number that matters, and what it is the difference between. */}
          <section className="pt-7">
            <p className="type-label">Selisih {monthLabel(ym)}</p>
            <p className={cn("type-display mt-2", net >= 0 ? "text-paid" : "text-overdue")}>
              {net < 0 && <span aria-label="minus">−</span>}
              <span className="type-body mr-1.5 font-normal tracking-normal text-muted-foreground">
                Rp
              </span>
              {formatNumberId(Math.abs(net))}
            </p>
            <p className="type-caption mt-2.5 text-muted-foreground">
              Pemasukan {formatNumberId(report.totalIncome)} dikurangi pengeluaran{" "}
              {formatNumberId(report.totalExpenses)}.
            </p>
          </section>

          {/* Each side is its own panel with its total in the header, so there is nothing to scan down to. */}
          <div className="grid gap-4 pt-7 md:grid-cols-2">
            <Panel title="Pemasukan" total={report.totalIncome} tone="paid">
              {report.totalIncome === 0 ? (
                <Empty
                  text="Belum ada pembayaran untuk bulan ini."
                  action={{ href: "/pembayaran?baru=1", label: "Catat pembayaran" }}
                />
              ) : report.apartmentReports.length > 0 ? (
                report.apartmentReports.map((a) => (
                  <LedgerLine
                    key={a.apartmentName}
                    label={a.apartmentName}
                    value={formatNumberId(a.income)}
                  />
                ))
              ) : (
                <LedgerLine label="Pembayaran sewa" value={formatNumberId(report.totalIncome)} />
              )}
            </Panel>

            <Panel title="Pengeluaran" total={report.totalExpenses}>
              {expenseLines.length === 0 ? (
                <Empty
                  text="Belum ada pengeluaran bulan ini."
                  action={{ href: "/pengeluaran", label: "Catat pengeluaran" }}
                />
              ) : (
                <>
                  {expenseLines.map(([category, total]) => (
                    <LedgerLine
                      key={category}
                      label={
                        expenseCategoryLabels[category as keyof typeof expenseCategoryLabels] ??
                        category
                      }
                      value={formatNumberId(total)}
                    />
                  ))}
                  <Button asChild variant="outline" size="sm" className="mt-3">
                    <Link href="/pengeluaran">Catat pengeluaran</Link>
                  </Button>
                </>
              )}
            </Panel>
          </div>

          <p className="type-fine pt-4 text-muted-foreground">
            Pemasukan dihitung untuk bulan sewa yang dipilih. Pengeluaran menurut tanggal pengeluaran.
          </p>
        </>
      )}
    </>
  );
}

function Panel({
  title,
  total,
  tone,
  children,
}: {
  title: string;
  total: number;
  tone?: "paid";
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-secondary p-4 md:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="type-heading">{title}</h3>
        <p className={cn("type-amount-lg", tone === "paid" && "text-paid")}>
          {formatNumberId(total)}
        </p>
      </div>
      <div className="mt-2">{children}</div>
    </section>
  );
}

function Empty({ text, action }: { text: string; action: { href: string; label: string } }) {
  return (
    <div className="py-4">
      <p className="type-caption text-muted-foreground">{text}</p>
      <Button asChild variant="outline" size="sm" className="mt-3">
        <Link href={action.href}>{action.label}</Link>
      </Button>
    </div>
  );
}
