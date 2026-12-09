"use client";

import {
  flexRender,
  SortingState,
  ColumnFiltersState,
  ColumnVisibilityState,
  RowData,
} from "@tanstack/react-table";
import {
  LegacyColumnDef as ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  useLegacyTable as useReactTable,
  getSortedRowModel,
  getFilteredRowModel,
} from "@tanstack/react-table/legacy";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader, type PageTab } from "@/components/page-header";
import type { EditorProps } from "@/components/datatables/editor";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

/** A dropdown filter on one column (exact match). Options are plain data so a server page can pass them. */
export type TableFilter = {
  id: string;
  label: string;
  options: { value: string; label: string }[];
};

const ALL = "__all";

interface DataTableProps<TData extends RowData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  children?: React.ReactNode;
  search?: string;
  title: string;
  kicker?: string;
  tabs?: PageTab[];
  searchPlaceholder?: string;
  filters?: TableFilter[];
  /** Extra control in the search row (e.g. a settings button for the list), kept out of the crowded page header. */
  toolbar?: React.ReactNode;
  /**
   * Makes a whole row (a table row on desktop, a card on mobile) open `${base}/${row[idKey]}`, so no per-row menu is
   * needed. Plain data on purpose: a server page cannot pass a function to this client component.
   */
  rowLink?: { base: string; idKey?: string };
  /**
   * Opens this editor for the row you click (a table row on desktop, a card on mobile), in place of a per-row menu.
   * Pass the component itself; the table decides when it is open.
   */
  Editor?: React.ComponentType<EditorProps<TData>>;
}

const metaClass = (meta: unknown) =>
  (meta as { className?: string } | undefined)?.className;
const isHiddenColumn = (meta: unknown) =>
  (metaClass(meta) ?? "").split(" ").includes("hidden");

// Desktop: ruled table. Mobile: one ledger entry per row (title, then label ..... value lines),
// so nothing needs horizontal scrolling at 390px (docs/design/DESIGN.md section 7).
export function DataTable<TData extends RowData, TValue>({
  columns,
  data,
  children,
  search,
  title,
  kicker,
  tabs,
  searchPlaceholder,
  filters,
  toolbar,
  rowLink,
  Editor,
}: DataTableProps<TData, TValue>) {
  const router = useRouter();
  const [editing, setEditing] = React.useState<TData | null>(null);
  const [editOpen, setEditOpen] = React.useState(false);
  // A new count per open remounts the editor, so a form never shows a previous draft or stale defaults.
  const [openCount, setOpenCount] = React.useState(0);
  const openEditor = (original: TData) => {
    setEditing(original);
    setOpenCount((count) => count + 1);
    setEditOpen(true);
  };
  const rowHref = rowLink
    ? (row: TData) =>
        `${rowLink.base}/${String((row as Record<string, unknown>)[rowLink.idKey ?? "id"])}`
    : undefined;
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    [],
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<ColumnVisibilityState>({});
  const table = useReactTable({
    data,
    columns: columns as ColumnDef<TData, unknown>[],
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    onColumnFiltersChange: setColumnFilters,
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
    },
  });

  const rows = table.getRowModel().rows ?? [];
  // Phone has no column headers to tap, so sorting is a dropdown there: "Harga ↑" / "Harga ↓".
  const sortChoices = table
    .getAllLeafColumns()
    .filter(
      (column) =>
        column.getCanSort() &&
        typeof column.columnDef.header === "string" &&
        !isHiddenColumn(column.columnDef.meta),
    )
    .flatMap((column) => [
      {
        value: `${column.id}:asc`,
        label: `${column.columnDef.header as string} ↑`,
      },
      {
        value: `${column.id}:desc`,
        label: `${column.columnDef.header as string} ↓`,
      },
    ]);
  const sortValue = sorting[0]
    ? `${sorting[0].id}:${sorting[0].desc ? "desc" : "asc"}`
    : ALL;
  // Nothing to search or page through until there is data; an empty table only offers the add action.
  const isEmpty = data.length === 0;
  const showPager = table.getPageCount() > 1;

  const renderFilters = (full: boolean) =>
    (filters ?? []).map((filter) => (
      <Select
        key={filter.id}
        value={
          (table.getColumn(filter.id)?.getFilterValue() as
            string | undefined) ?? ALL
        }
        onValueChange={(value) =>
          table
            .getColumn(filter.id)
            ?.setFilterValue(value === ALL ? undefined : value)
        }
      >
        <SelectTrigger
          className={cn("h-11 gap-2", full ? "w-full" : "h-10 w-auto min-w-28")}
          aria-label={filter.label}
        >
          <SelectValue placeholder={filter.label} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>
            Semua {filter.label.toLowerCase()}
          </SelectItem>
          {filter.options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    ));

  return (
    <div>
      {/* The add action lives with the page chrome: on the tabs row when there are tabs, else beside the title. */}
      <PageHeader
        title={title}
        kicker={kicker}
        tabs={tabs}
        tabsAction={tabs && tabs.length > 0 ? children : undefined}
        actions={tabs && tabs.length > 0 ? undefined : children}
      />

      <div className={cn("flex items-center gap-2 pt-4", isEmpty && "hidden")}>
        {!isEmpty && (
          <>
            <Input
              aria-label="Cari data"
              placeholder={`${searchPlaceholder ?? "Cari data"}...`}
              value={
                (table
                  .getColumn(`${search ?? "name"}`)
                  ?.getFilterValue() as string) ?? ""
              }
              onChange={(event) =>
                table
                  .getColumn(`${search ?? "name"}`)
                  ?.setFilterValue(event.target.value)
              }
              className="min-w-0 flex-1 md:max-w-sm"
            />
            <div className="hidden md:contents">{renderFilters(false)}</div>
            {toolbar && <div className="shrink-0 md:ml-auto">{toolbar}</div>}
          </>
        )}
      </div>

      {!isEmpty && (
        <div className="grid grid-cols-2 gap-2 pt-3 md:hidden [&>*:last-child:nth-child(odd)]:col-span-2">
          {renderFilters(true)}
          <Select
            value={sortValue}
            onValueChange={(value) => {
              if (value === ALL) return setSorting([]);
              const [id, dir] = value.split(":");
              setSorting([{ id, desc: dir === "desc" }]);
            }}
          >
            <SelectTrigger className="h-11 w-full gap-2" aria-label="Urutkan">
              <SelectValue placeholder="Urutkan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Urutan awal</SelectItem>
              {sortChoices.map((choice) => (
                <SelectItem key={choice.value} value={choice.value}>
                  {choice.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {isEmpty && (
        <div className="py-16 text-center">
          <p className="type-heading">Belum ada data</p>
          <p className="type-caption mt-1.5 text-muted-foreground">
            Tambahkan yang pertama dengan tombol di atas.
          </p>
        </div>
      )}

      {/* Desktop table */}
      <div className={cn("mt-2 hidden md:block", isEmpty && "md:hidden")}>
        <Table className="relative">
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className={cn(metaClass(header.column.columnDef.meta))}
                  >
                    {header.isPlaceholder ? null : header.column.getCanSort() &&
                      typeof header.column.columnDef.header === "string" ? (
                      <button
                        type="button"
                        className="-mx-1 inline-flex items-center gap-1 rounded px-1 hover:text-foreground"
                        onClick={header.column.getToggleSortingHandler()}
                        aria-label={`Urutkan ${String(header.column.columnDef.header)}`}
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                        {header.column.getIsSorted() === "asc" ? (
                          <ArrowUp className="h-3.5 w-3.5" />
                        ) : header.column.getIsSorted() === "desc" ? (
                          <ArrowDown className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />
                        )}
                      </button>
                    ) : (
                      flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )
                    )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length ? (
              rows.map((row) => {
                const href = rowHref?.(row.original);
                const clickable = Boolean(href || Editor);
                const cells = row.getVisibleCells();
                const firstShown = cells.findIndex(
                  (cell) => !isHiddenColumn(cell.column.columnDef.meta),
                );
                return (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                    className={cn(clickable && "cursor-pointer")}
                    tabIndex={Editor && !href ? 0 : undefined}
                    onKeyDown={
                      Editor && !href
                        ? (event) => {
                            if (
                              event.key === "Enter" &&
                              event.target === event.currentTarget
                            ) {
                              openEditor(row.original);
                            }
                          }
                        : undefined
                    }
                    onClick={
                      clickable
                        ? (event) => {
                            // A real link or button inside the row keeps its own behaviour.
                            // Sheets and dialogs opened from a cell are React children of the row but not DOM children: ignore them.
                            if (
                              !event.currentTarget.contains(
                                event.target as Node,
                              )
                            )
                              return;
                            if (
                              (event.target as HTMLElement).closest("a,button")
                            )
                              return;
                            if (href) router.push(href);
                            else openEditor(row.original);
                          }
                        : undefined
                    }
                  >
                    {cells.map((cell, index) => (
                      <TableCell
                        key={cell.id}
                        className={cn(metaClass(cell.column.columnDef.meta))}
                      >
                        {href && index === firstShown ? (
                          <Link
                            href={href}
                            className="font-semibold hover:underline"
                          >
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext(),
                            )}
                          </Link>
                        ) : (
                          flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center text-muted-foreground"
                >
                  Tidak ada yang cocok dengan pencarian.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Mobile ledger list */}
      <ul className={cn("mt-3 space-y-3 md:hidden", isEmpty && "hidden")}>
        {rows.length ? (
          rows.map((row) => {
            const cells = row
              .getVisibleCells()
              .filter((cell) => !isHiddenColumn(cell.column.columnDef.meta));
            const actions = cells.find((cell) => cell.column.id === "actions");
            const fields = cells.filter((cell) => cell.column.id !== "actions");
            const [head, ...rest] = fields;
            const href = rowHref?.(row.original);
            const body = (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div className="type-body min-w-0 font-semibold">
                    {head &&
                      flexRender(head.column.columnDef.cell, head.getContext())}
                  </div>
                  {(href || Editor) && (
                    <ChevronRight
                      className="mt-1 h-4 w-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  )}
                  {actions && (
                    <div className="-my-1.5 shrink-0">
                      {flexRender(
                        actions.column.columnDef.cell,
                        actions.getContext(),
                      )}
                    </div>
                  )}
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-3">
                  {rest.map((cell) => {
                    const header = cell.column.columnDef.header;
                    const label =
                      typeof header === "string" ? header : cell.column.id;
                    return (
                      <div key={cell.id} className="min-w-0">
                        <dt className="type-label">{label}</dt>
                        <dd className="type-caption mt-0.5 min-w-0 break-words text-foreground">
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </>
            );
            return href ? (
              <li key={row.id}>
                <Link
                  href={href}
                  className="block rounded-2xl border border-border bg-card p-4 active:bg-accent/60"
                >
                  {body}
                </Link>
              </li>
            ) : Editor ? (
              <li key={row.id}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={(event) => {
                    // Sheets and dialogs opened from a cell are React children of the row but not DOM children: ignore them.
                    if (!event.currentTarget.contains(event.target as Node))
                      return;
                    if ((event.target as HTMLElement).closest("a,button"))
                      return;
                    openEditor(row.original);
                  }}
                  onKeyDown={(event) => {
                    if (event.target !== event.currentTarget) return;
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openEditor(row.original);
                    }
                  }}
                  className="block cursor-pointer rounded-2xl border border-border bg-card p-4 active:bg-accent/60"
                >
                  {body}
                </div>
              </li>
            ) : (
              <li
                key={row.id}
                className="rounded-2xl border border-border bg-card p-4"
              >
                {body}
              </li>
            );
          })
        ) : (
          <li className="type-body py-10 text-center text-muted-foreground">
            Tidak ada yang cocok dengan pencarian.
          </li>
        )}
      </ul>

      {!isEmpty && (
        <div className="flex flex-wrap items-center justify-between gap-2 py-4">
          <div className="type-fine text-muted-foreground">
            <span className="num font-semibold">{rows.length}</span> dari{" "}
            <span className="num font-semibold">{table.getRowCount()}</span>{" "}
            data
          </div>
          {showPager && (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                Sebelumnya
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                Selanjutnya
              </Button>
            </div>
          )}
        </div>
      )}

      {Editor && editing && (
        <Editor
          key={openCount}
          data={editing}
          open={editOpen}
          onOpenChange={setEditOpen}
        />
      )}
    </div>
  );
}
