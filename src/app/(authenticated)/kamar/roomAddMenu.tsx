"use client";

import { useState } from "react";
import { AddButton } from "@/components/add-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BulkRoomForm } from "./bulkRoomForm";
import RoomForm from "./roomForm";

// One "Tambah" button with two ways to add: a single room, or a whole row at once (first-time setup).
export function RoomAddMenu({ autoOpenBulk = false }: { autoOpenBulk?: boolean }) {
  const [single, setSingle] = useState(false);
  const [bulk, setBulk] = useState(autoOpenBulk);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <AddButton label="Tambah kamar" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem className="min-h-11" onSelect={() => setSingle(true)}>
            Tambah satu kamar
          </DropdownMenuItem>
          <DropdownMenuItem className="min-h-11" onSelect={() => setBulk(true)}>
            Buat banyak kamar sekaligus
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <RoomForm
        title="Tambah Kamar"
        description="Tambahkan satu kamar baru"
        modeUpdate={false}
        open={single}
        onOpenChange={setSingle}
        hideTrigger
      />
      <BulkRoomForm open={bulk} onOpenChange={setBulk} />
    </>
  );
}
