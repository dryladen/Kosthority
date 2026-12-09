"use client";

import { LegacyColumnDef as ColumnDef } from "@tanstack/react-table/legacy";
import { Room } from "@/utils/types";
import { Badge } from "@/components/ui/badge";
import { StatusMark } from "@/components/status-mark";
import { OccupantCell } from "./occupantCell";
import { formatRupiah } from "@/lib/money";

// This type is used to define the shape of our data.
// You can use a Zod schema here if you want.

type RoomWithApartment = Room & { apartments: { name: string } };

export const columns: ColumnDef<RoomWithApartment>[] = [
  {
    accessorKey: "id",
    header: "ID",
    meta: {
      className: "hidden",
    },
  },
  {
    accessorKey: "name",
    header: "Nama Kamar",
  },
  {
    accessorKey: "status",
    header: "Status",
    filterFn: "equalsString",
    cell: ({ row }) => {
      const status = row.getValue("status") as string;
      if (status === "occupied") return <StatusMark tone="paid">Terisi</StatusMark>;
      if (status === "maintenance") return <StatusMark tone="maint">Perawatan</StatusMark>;
      return <StatusMark tone="neutral">Kosong</StatusMark>;
    },
  },
  {
    accessorKey: "price",
    header: "Harga",
    cell: ({ row }) => {
      return <span className="num font-semibold">{formatRupiah(row.getValue("price") as string)}</span>;
    },
  },
  {
    id: "tenantName",
    header: "Penghuni",
    accessorFn: (room) => room.tenantName ?? "",
    cell: ({ row }) => <OccupantCell room={row.original} />,
  },
  {
    accessorKey: "apartments.name",
    header: "Bangunan",
    filterFn: "equalsString",
    cell: ({ row }) => {
      const apartment = row.original.apartments;
      return <span>{apartment?.name || "-"}</span>;
    },
  },
  {
    accessorKey: "created_at",
    header: "Tanggal dibuat",
    meta: { className: "hidden md:table-cell" },
    cell: ({ row }) => {
      const created_at = new Date(row.getValue("created_at"));
      const formattedDate = created_at.toLocaleDateString("id-ID", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      return <span>{formattedDate}</span>;
    },
  },
];
