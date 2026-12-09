import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// Loading placeholders shaped like the screen they stand in for, so nothing jumps when data arrives.
// Sizes mirror the type roles in globals.css. Each one is a plain server component: no client JS.

/** Same footprint as PageHeader: kicker, title, heavy rule underneath. */
function HeaderSkeleton({ tabs = 0 }: { tabs?: number }) {
  return (
    <>
      <div className="-mx-4 border-b-2 border-rule-strong px-4 pb-2.5 pt-3.5 md:mx-0 md:px-0 md:pb-3 md:pt-8">
        <Skeleton className="h-[11px] w-24" />
        <Skeleton className="mt-2 h-7 w-40 md:h-8" />
      </div>
      {tabs > 0 && (
        <div className="-mx-4 flex gap-5 border-b border-border px-4 pb-2.5 pt-3.5 md:mx-0 md:px-0">
          {Array.from({ length: tabs }).map((_, i) => (
            <Skeleton key={i} className="h-4 w-20" />
          ))}
        </div>
      )}
    </>
  );
}

function RuleLabelSkeleton({ width = "w-28" }: { width?: string }) {
  return (
    <div className="flex items-center gap-2.5 pb-2 pt-5">
      <Skeleton className={cn("h-[11px]", width)} />
      <div className="h-px flex-1 bg-border" />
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
        <Skeleton className="mt-3 h-10 w-64 md:h-12" />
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
      <HeaderSkeleton tabs={3} />
      <div className="pt-4">
        <div className="flex items-baseline justify-between border-y border-border py-3">
          <Skeleton className="h-[11px] w-28" />
          <Skeleton className="h-5 w-28" />
        </div>
      </div>
      <RuleLabelSkeleton width="w-40" />
      {Array.from({ length: rows }).map((_, i) => (
        <LedgerRowSkeleton key={i} />
      ))}
    </div>
  );
}

/** Kamar, Penghuni, Pembayaran, Penyewa, Bangunan, Pengeluaran, Catatan: search row, then entries. */
export function TableListSkeleton({ rows = 6, tabs = 0 }: { rows?: number; tabs?: number }) {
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
                <div className="h-0 flex-1 border-b-2 border-dotted border-border" />
                <Skeleton className="h-3.5 w-24" />
              </div>
              <div className="flex items-baseline gap-2">
                <Skeleton className="h-3.5 w-20" />
                <div className="h-0 flex-1 border-b-2 border-dotted border-border" />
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
        <div className="flex items-baseline justify-between border-y border-border py-3">
          <Skeleton className="h-[11px] w-16" />
          <Skeleton className="h-5 w-28" />
        </div>
        <Skeleton className="mt-3 h-3.5 w-64" />
      </div>
      <RuleLabelSkeleton width="w-24" />
      {Array.from({ length: rows }).map((_, i) => (
        <LedgerRowSkeleton key={i} />
      ))}
      <Skeleton className="mt-6 h-[52px] w-full rounded-full md:w-60" />
    </div>
  );
}

/** Keuangan: month switcher, building filter, two ruled sections. */
export function ReportSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat">
      <HeaderSkeleton tabs={2} />
      <div className="flex items-center justify-between border-b border-border py-1.5">
        <Skeleton className="h-11 w-11 rounded-full" />
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-11 w-11 rounded-full" />
      </div>
      <div className="pt-3">
        <Skeleton className="h-[11px] w-16" />
        <Skeleton className="mt-2 h-12 w-full md:max-w-xs" />
      </div>
      <ReportSectionsSkeleton />
    </div>
  );
}

/** The two ruled sections of Keuangan on their own, for when only the report is still loading. */
export function ReportSectionsSkeleton() {
  return (
    <div className="md:grid md:grid-cols-2 md:gap-x-10" aria-busy="true" aria-label="Memuat">
      {[0, 1].map((section) => (
        <div key={section}>
          <RuleLabelSkeleton width="w-24" />
          {[0, 1, 2].map((line) => (
            <div key={line} className="flex items-baseline gap-2 border-b border-border py-3">
              <Skeleton className="h-4 w-32" />
              <div className="h-0 flex-1 border-b-2 border-dotted border-border" />
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
          <div className="mt-3 flex items-baseline justify-between border-y border-border py-3">
            <Skeleton className="h-[11px] w-28" />
            <Skeleton className="h-5 w-28" />
          </div>
        </div>
      ))}
    </div>
  );
}
