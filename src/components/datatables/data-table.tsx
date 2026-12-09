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
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader, type PageTab } from "@/components/page-header";
import * as React from "react";
import { Eye } from "lucide-react";
import { cn } from "@/lib/utils";

interface DataTableProps<TData extends RowData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  children?: React.ReactNode;
  search?: string;
  title: string;
  kicker?: string;
  tabs?: PageTab[];
  searchPlaceholder?: string;
}

const metaClass = (meta: unknown) => (meta as { className?: string } | undefined)?.className;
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
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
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

  return (
    <div>
      <PageHeader title={title} kicker={kicker} tabs={tabs} />

      <div className="flex items-center gap-2 pt-4">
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
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary" className="hidden gap-2 md:ml-auto md:inline-flex">
              <Eye className="h-4 w-4" />
              Kolom
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {table
              .getAllColumns()
              .filter((column) => column.getCanHide() && column.id !== "actions")
              .map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  className="capitalize"
                  checked={column.getIsVisible()}
                  onCheckedChange={(value) => column.toggleVisibility(!!value)}
                >
                  {column.id}
                </DropdownMenuCheckboxItem>
              ))}
          </DropdownMenuContent>
        </DropdownMenu>
        {children}
      </div>

      {/* Desktop table */}
      <div className="mt-2 hidden md:block">
        <Table className="relative">
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className={cn(metaClass(header.column.columnDef.meta))}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length ? (
              rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cn(metaClass(cell.column.columnDef.meta))}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center text-muted-foreground"
                >
                  Belum ada data.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Mobile ledger list */}
      <ul className="mt-2 md:hidden">
        {rows.length ? (
          rows.map((row) => {
            const cells = row
              .getVisibleCells()
              .filter((cell) => !isHiddenColumn(cell.column.columnDef.meta));
            const actions = cells.find((cell) => cell.column.id === "actions");
            const fields = cells.filter((cell) => cell.column.id !== "actions");
            const [head, ...rest] = fields;
            return (
              <li key={row.id} className="border-b border-border py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="type-body min-w-0 font-semibold">
                    {head &&
                      flexRender(head.column.columnDef.cell, head.getContext())}
                  </div>
                  {actions && (
                    <div className="-my-1.5 shrink-0">
                      {flexRender(
                        actions.column.columnDef.cell,
                        actions.getContext()
                      )}
                    </div>
                  )}
                </div>
                <dl className="mt-2 space-y-1.5">
                  {rest.map((cell) => {
                    const header = cell.column.columnDef.header;
                    const label =
                      typeof header === "string" ? header : cell.column.id;
                    return (
                      <div
                        key={cell.id}
                        className="type-caption flex items-baseline gap-2"
                      >
                        <dt className="shrink-0 text-muted-foreground">{label}</dt>
                        <span className="leader" aria-hidden="true" />
                        <dd className="min-w-0 text-right">
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </li>
            );
          })
        ) : (
          <li className="type-body py-10 text-center text-muted-foreground">
            Belum ada data.
          </li>
        )}
      </ul>

      <div className="flex items-center justify-end gap-2 py-4">
        <div className="type-fine mr-auto text-muted-foreground md:mr-0">
          <span className="num font-semibold">{rows.length}</span> dari{" "}
          <span className="num font-semibold">{table.getRowCount()}</span> data
        </div>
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
    </div>
  );
}
