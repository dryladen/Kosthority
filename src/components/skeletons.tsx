import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// Loading placeholders shaped like the screen they stand in for, so nothing jumps when data arrives.
// Sizes mirror the type roles in globals.css. Each one is a plain server component: no client JS.

/** Same footprint as PageHeader: kicker, title, heavy rule underneath. */
function HeaderSkeleton({ tabs = 0 }: { tabs?: number }) {
  return (
    <div className="-mx-4 mb-1 rounded-b-3xl bg-accent px-4 pb-4 pt-4 md:mx-0 md:mt-6 md:rounded-2xl md:px-6 md:pb-5 md:pt-5">
      <Skeleton className="h-[11px] w-24 bg-background" />
      <Skeleton className="mt-2 h-7 w-40 bg-background md:h-8" />
      {tabs > 0 && (
        <div className="mt-4 flex gap-1 rounded-full bg-background/60 p-1 md:max-w-md">
          {Array.from({ length: tabs }).map((_, i) => (
            <Skeleton
              key={i}
              className="h-10 flex-1 rounded-full bg-background"
            />
          ))}
        </div>
      )}
    </div>
  );
}

function RuleLabelSkeleton({ width = "w-28" }: { width?: string }) {
  return (
    <div className="flex items-center gap-2.5 pb-2 pt-5">
      <Skeleton className={cn("h-[11px]", width)} />
    </div>
  );
}

/** One ledger entry: name ..... amount, then a context line and a status. */
function LedgerRowSkeleton() {
  return (
    <div className="border-b border-border pb-2.5 pt-3">
      <div className="flex items-baseline gap-2">
        <Skeleton className="h-4 w-36" />
        <div className="flex-1" />
        <Skeleton className="h-4 w-20" />
      </div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <Skeleton className="h-3.5 w-44" />
        <Skeleton className="h-3 w-20" />
      </div>
    </div>
  );
}

/** Beranda: the overdue hero number, its actions, then the unpaid list. */
export function HeroListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Memuat">
      <HeaderSkeleton />
      <div className="pt-5">
        <Skeleton className="h-[11px] w-40" />
        <Skeleton className="mt-3 h-10 w-64 max-w-full md:h-12" />
        <Skeleton className="mt-3 h-4 w-60" />
        <Skeleton className="mt-4 h-[52px] w-full rounded-full md:h-11 md:w-44" />
      </div>
      <RuleLabelSkeleton />
      {Array.from({ length: rows }).map((_, i) => (
        <LedgerRowSkeleton key={i} />
      ))}
    </div>
  );
}

/** Tagihan: filter tabs, a total, then the list. */
export function TotalListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Memuat">
      <HeaderSkeleton tabs={2} />
      <Skeleton className="mt-4 h-36 w-full rounded-2xl" />
      <Skeleton className="mt-4 h-12 w-full rounded-full" />
      <RuleLabelSkeleton width="w-40" />
      {Array.from({ length: rows }).map((_, i) => (
        <LedgerRowSkeleton key={i} />
      ))}
    </div>
  );
}

/** Kamar, Penghuni, Pembayaran, Penyewa, Bangunan, Pengeluaran, Catatan: search row, then entries. */
export function TableListSkeleton({
  rows = 6,
  tabs = 0,
}: {
  rows?: number;
  tabs?: number;
}) {
  return (
    <div aria-busy="true" aria-label="Memuat">
      <HeaderSkeleton tabs={tabs} />
      <div className="flex items-center gap-2 pt-4">
        <Skeleton className="h-11 flex-1 md:max-w-sm" />
        <Skeleton className="h-11 w-11 rounded-full" />
      </div>
      <div className="mt-2">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="border-b border-border py-3">
            <Skeleton className="h-5 w-40" />
            <div className="mt-2.5 space-y-2">
              <div className="flex items-baseline gap-2">
                <Skeleton className="h-3.5 w-16" />
                <div className="flex-1" />
                <Skeleton className="h-3.5 w-24" />
              </div>
              <div className="flex items-baseline gap-2">
                <Skeleton className="h-3.5 w-20" />
                <div className="flex-1" />
                <Skeleton className="h-3.5 w-16" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Detail tagihan: total, then the per-month entries and the sections beside them. */
export function DetailSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Memuat">
      <HeaderSkeleton />
      <div className="pt-4">
        <div className="flex items-baseline justify-between rounded-lg bg-secondary px-3 py-3">
          <Skeleton className="h-[11px] w-16" />
          <Skeleton className="h-5 w-28" />
        </div>
        <Skeleton className="mt-3 h-3.5 w-64 max-w-full" />
      </div>
      <RuleLabelSkeleton width="w-24" />
      {Array.from({ length: rows }).map((_, i) => (
        <LedgerRowSkeleton key={i} />
      ))}
      <Skeleton className="mt-6 h-[52px] w-full rounded-full md:w-60" />
    </div>
  );
}

/** Keuangan: month switcher and building filter, the net number, then the two panels. */
export function ReportSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat">
      <HeaderSkeleton tabs={2} />
      <div className="flex flex-col gap-3 pt-4 md:flex-row md:items-center md:justify-between">
        <Skeleton className="h-11 w-full rounded-full md:w-64" />
        <Skeleton className="h-12 w-full md:w-64" />
      </div>
      <ReportSectionsSkeleton />
    </div>
  );
}

/** The net number and the two panels of Keuangan, for when only the report is still loading. */
export function ReportSectionsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat">
      <div className="pt-7">
        <Skeleton className="h-[11px] w-36" />
        <Skeleton className="mt-3 h-10 w-64 max-w-full md:h-12" />
        <Skeleton className="mt-3 h-4 w-72 max-w-full" />
      </div>
      <div className="grid gap-4 pt-7 md:grid-cols-2">
        {[0, 1].map((panel) => (
          <div key={panel} className="rounded-2xl bg-secondary p-4 md:p-5">
            <div className="flex items-baseline justify-between">
              <Skeleton className="h-5 w-28 bg-background" />
              <Skeleton className="h-5 w-24 bg-background" />
            </div>
            {[0, 1, 2].map((line) => (
              <div
                key={line}
                className="flex items-baseline justify-between py-2.5"
              >
                <Skeleton className="h-4 w-32 bg-background" />
                <Skeleton className="h-4 w-20 bg-background" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
