"use client";

import { LegacyColumnDef as ColumnDef } from "@tanstack/react-table/legacy";
import { Rental } from "@/utils/types";
import { Badge } from "@/components/ui/badge";
import { ActionColumn } from "./actionColumn";
import { StatusMark } from "@/components/status-mark";
import { formatRupiah } from "@/lib/money";
import { todayJakarta } from "@/lib/dates";

// This type is used to define the shape of our data.
type RentalWithRelations = Rental & { 
  houses: { name: string; apartments: { name: string } };
  tenants: { name: string; phone: string }
};

export const columns: ColumnDef<RentalWithRelations>[] = [
  {
    accessorKey: "id",
    header: "ID",
    meta: {
      className: "hidden",
    },
  },
  {
    accessorKey: "tenants.name",
    id: "tenantName",
    header: "Penyewa",
    cell: ({ row }) => {
      const tenant = row.original.tenants;
      return (
        <div>
          <div className="font-medium">{tenant?.name || "-"}</div>
          <div className="text-sm text-muted-foreground">{tenant?.phone || ""}</div>
        </div>
      );
    },
  },
  {
    accessorKey: "house.name",
    header: "Kamar",
    cell: ({ row }) => {
      const house = row.original.houses;
      return (
        <div>
          <div className="font-medium">{house.name || "-"}</div>
          <div className="text-sm text-muted-foreground">{house?.apartments?.name || ""}</div>
        </div>
      );
    },
  },
  {
    accessorKey: "move_in",
    header: "Mulai sewa",
    cell: ({ row }) => {
      const moveIn = new Date(row.getValue("move_in"));
      const formattedDate = moveIn.toLocaleDateString("id-ID", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
      return <span>{formattedDate}</span>;
    },
  },
  {
    accessorKey: "move_out",
    header: "Akhir sewa",
    cell: ({ row }) => {
      const moveOut = new Date(row.getValue("move_out"));
      const isExpired = (row.getValue("move_out") as string).slice(0, 10) < todayJakarta();
      
      const formattedDate = moveOut.toLocaleDateString("id-ID", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
      
      return (
        <div className="flex items-center gap-2">
          <span>{formattedDate}</span>
          {isExpired && (
            <span className="text-xs font-semibold text-overdue">Lewat</span>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: "monthly_price",
    header: "Harga/Bulan",
    cell: ({ row }) => {
      return <span className="num font-semibold">{formatRupiah(row.getValue("monthly_price") as string)}</span>;
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as string;
      const statusLabels = {
        active: "Aktif",
        completed: "Selesai",
        terminated: "Dihentikan",
        cancelled: "Dibatalkan"
      };
      
      const tones = {
        active: "paid",
        completed: "neutral",
        terminated: "maint",
        cancelled: "neutral",
      } as const;

      return (
        <StatusMark tone={tones[status as keyof typeof tones] ?? "neutral"}>
          {statusLabels[status as keyof typeof statusLabels] || status}
        </StatusMark>
      );
    },
  },
  {
    accessorKey: "note",
    header: "Catatan",
    cell: ({ row }) => {
      const note = row.getValue("note") as string;
      return note ? (
        <div className="max-w-[150px] truncate" title={note}>
          {note}
        </div>
      ) : (
        <span className="text-muted-foreground">-</span>
      );
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      return <ActionColumn row={row} />;
    },
  },
];
