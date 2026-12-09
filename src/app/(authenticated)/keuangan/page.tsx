"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "@/trpc/react";
import { PageHeader } from "@/components/page-header";
import { ReportSectionsSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
    (a, b) => b[1] - a[1],
  );
  const net = report?.netIncome ?? 0;
  const total = (report?.totalIncome ?? 0) + (report?.totalExpenses ?? 0);
  const incomeShare =
    total > 0 ? Math.round(((report?.totalIncome ?? 0) / total) * 100) : 0;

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

      {/* Month and building in one bar: the month switcher is the main control, the building narrows it. */}
      <div className="flex flex-col gap-2 pt-4 md:flex-row md:items-center">
        <div className="flex items-center justify-between rounded-full bg-secondary md:min-w-72">
          <button
            type="button"
            aria-label="Bulan sebelumnya"
            disabled={year <= 2020 && month === 1}
            onClick={() => setYm(addMonths(ym, -1))}
            className="flex h-11 w-11 items-center justify-center rounded-full text-primary hover:bg-accent disabled:opacity-40"
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={2.5} />
          </button>
          <h2 className="type-body flex-1 text-center font-bold">
            {monthLabel(ym)}
          </h2>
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
          <SelectTrigger aria-label="Bangunan" className="h-11 md:w-64">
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
          {/* The one number that matters, then the two sides it is made of. */}
          <section className="mt-4 rounded-2xl border border-border bg-card p-5">
            <p className="type-label">Selisih {monthLabel(ym)}</p>
            <p
              className={cn(
                "type-display mt-2",
                net >= 0 ? "text-paid" : "text-overdue",
              )}
            >
              {net < 0 && <span aria-label="minus">−</span>}
              <span className="type-body mr-1.5 font-normal tracking-normal text-muted-foreground">
                Rp
              </span>
              {formatNumberId(Math.abs(net))}
            </p>

            {total > 0 && (
              <div
                className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-secondary"
                role="img"
                aria-label={`Pemasukan ${incomeShare}% dan pengeluaran ${100 - incomeShare}%`}
              >
                <div className="bg-paid" style={{ width: `${incomeShare}%` }} />
                <div
                  className="bg-overdue"
                  style={{ width: `${100 - incomeShare}%` }}
                />
              </div>
            )}

            <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-4">
              <div>
                <dt className="type-label flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full bg-paid"
                    aria-hidden="true"
                  />
                  Pemasukan
                </dt>
                <dd className="type-amount-lg mt-1">
                  {formatNumberId(report.totalIncome)}
                </dd>
              </div>
              <div>
                <dt className="type-label flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full bg-overdue"
                    aria-hidden="true"
                  />
                  Pengeluaran
                </dt>
                <dd className="type-amount-lg mt-1">
                  {formatNumberId(report.totalExpenses)}
                </dd>
              </div>
            </dl>
          </section>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Breakdown
              title="Pemasukan per bangunan"
              empty="Belum ada pembayaran untuk bulan ini."
              action={{ href: "/pembayaran?baru=1", label: "Catat pembayaran" }}
              rows={
                report.totalIncome === 0
                  ? []
                  : report.apartmentReports.length > 0
                    ? report.apartmentReports.map((a) => ({
                        label: a.apartmentName,
                        value: a.income,
                      }))
                    : [{ label: "Pembayaran sewa", value: report.totalIncome }]
              }
              barClass="bg-paid"
            />
            <Breakdown
              title="Pengeluaran per kategori"
              empty="Belum ada pengeluaran bulan ini."
              action={{ href: "/pengeluaran", label: "Catat pengeluaran" }}
              rows={expenseLines.map(([category, value]) => ({
                label:
                  expenseCategoryLabels[
                    category as keyof typeof expenseCategoryLabels
                  ] ?? category,
                value,
              }))}
              barClass="bg-overdue"
            />
          </div>

          <p className="type-fine pt-4 text-muted-foreground">
            Pemasukan dihitung untuk bulan sewa yang dipilih. Pengeluaran
            menurut tanggal pengeluaran.
          </p>
        </>
      )}
    </>
  );
}

// A card listing one side of the month, each line with its share as a thin bar.
function Breakdown({
  title,
  rows,
  empty,
  action,
  barClass,
}: {
  title: string;
  rows: { label: string; value: number }[];
  empty: string;
  action: { href: string; label: string };
  barClass: string;
}) {
  const sum = rows.reduce((acc, row) => acc + row.value, 0);
  return (
    <section className="rounded-2xl bg-secondary p-4 md:p-5">
      <h3 className="type-label">{title}</h3>
      {rows.length === 0 ? (
        <div className="mt-3">
          <p className="type-caption text-muted-foreground">{empty}</p>
          <Button asChild variant="outline" size="sm" className="mt-3">
            <Link href={action.href}>{action.label}</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-3 space-y-3.5">
          {rows.map((row) => (
            <li key={row.label}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="type-body min-w-0 truncate">{row.label}</span>
                <span className="type-amount">{formatNumberId(row.value)}</span>
              </div>
              <div
                className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-background"
                role="presentation"
              >
                <div
                  className={cn("h-full rounded-full", barClass)}
                  style={{
                    width: `${sum > 0 ? Math.max(3, Math.round((row.value / sum) * 100)) : 0}%`,
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
