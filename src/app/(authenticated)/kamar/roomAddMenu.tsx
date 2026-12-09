"use client";

import { useState } from "react";
import { DoorOpen, Layers } from "lucide-react";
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
export function RoomAddMenu({
  autoOpenBulk = false,
}: {
  autoOpenBulk?: boolean;
}) {
  const [single, setSingle] = useState(false);
  const [bulk, setBulk] = useState(autoOpenBulk);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <AddButton label="Tambah kamar" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <DropdownMenuItem className="gap-3" onSelect={() => setSingle(true)}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
              <DoorOpen className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>
              <span className="type-body block font-semibold">Satu kamar</span>
              <span className="type-fine block text-muted-foreground">
                Isi nama, harga, dan bangunan
              </span>
            </span>
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-3" onSelect={() => setBulk(true)}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
              <Layers className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>
              <span className="type-body block font-semibold">
                Banyak kamar sekaligus
              </span>
              <span className="type-fine block text-muted-foreground">
                Cocok untuk pengisian pertama
              </span>
            </span>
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
