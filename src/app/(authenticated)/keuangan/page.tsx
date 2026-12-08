"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "@/trpc/react";
import { PageHeader } from "@/components/page-header";
import { LedgerLine, RuleLabel, TotalRow } from "@/components/ledger";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { expenseCategoryLabels } from "@/utils/schemas/expense";
import { addMonths, currentMonthJakarta, monthLabel } from "@/lib/dates";
import { formatNumberId, formatRupiah } from "@/lib/money";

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

      <div className="flex items-center justify-between border-b border-border py-1.5">
        <button
          type="button"
          aria-label="Bulan sebelumnya"
          disabled={year <= 2020 && month === 1}
          onClick={() => setYm(addMonths(ym, -1))}
          className="flex h-11 w-11 items-center justify-center text-primary disabled:opacity-40"
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={2.5} />
        </button>
        <h2 className="text-base font-bold">{monthLabel(ym)}</h2>
        <button
          type="button"
          aria-label="Bulan berikutnya"
          disabled={year >= 2100 && month === 12}
          onClick={() => setYm(addMonths(ym, 1))}
          className="flex h-11 w-11 items-center justify-center text-primary disabled:opacity-40"
        >
          <ChevronRight className="h-5 w-5" strokeWidth={2.5} />
        </button>
      </div>

      <div className="pt-3">
        <label htmlFor="apartment" className="kicker">
          Bangunan
        </label>
        <select
          id="apartment"
          value={apartmentId}
          onChange={(event) => setApartmentId(event.target.value)}
          className="flex h-12 w-full rounded-none border-0 border-b-[1.5px] border-input bg-transparent px-0.5 text-base focus-visible:bg-accent/50 focus-visible:outline-none md:max-w-xs"
        >
          <option value="all">Semua bangunan</option>
          {apartments?.map((apartment) => (
            <option key={apartment.id} value={apartment.id}>
              {apartment.name}
            </option>
          ))}
        </select>
      </div>

      {isLoading || !report ? (
        <div className="space-y-3 pt-6" aria-busy="true" aria-label="Memuat">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : (
        <div className="md:grid md:grid-cols-2 md:gap-x-10">
          <section>
            <RuleLabel>Pemasukan</RuleLabel>
            {report.apartmentReports.length > 0 ? (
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
            <TotalRow
              className="mt-3"
              label="Total pemasukan"
              amount={formatNumberId(report.totalIncome)}
            />
          </section>

          <section>
            <RuleLabel>Pengeluaran</RuleLabel>
            {expenseLines.length === 0 ? (
              <p className="py-3 text-sm text-muted-foreground">
                Belum ada pengeluaran bulan ini.
              </p>
            ) : (
              expenseLines.map(([category, total]) => (
                <LedgerLine
                  key={category}
                  label={
                    expenseCategoryLabels[category as keyof typeof expenseCategoryLabels] ??
                    category
                  }
                  value={formatNumberId(total)}
                />
              ))
            )}
            <TotalRow
              className="mt-3"
              label="Total pengeluaran"
              amount={formatNumberId(report.totalExpenses)}
            />
          </section>

          <section className="md:col-span-2">
            <RuleLabel>Selisih bulan ini</RuleLabel>
            <TotalRow
              label="Selisih"
              amount={formatRupiah(report.netIncome)}
              tone={report.netIncome >= 0 ? "paid" : "overdue"}
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Pemasukan dihitung untuk bulan sewa yang dipilih. Pengeluaran menurut tanggal pengeluaran.
            </p>
          </section>
        </div>
      )}

      <div className="pt-5">
        <Button asChild variant="outline" size="lg" className="w-full md:w-auto">
          <Link href="/pengeluaran">Catat pengeluaran</Link>
        </Button>
      </div>
    </>
  );
}
