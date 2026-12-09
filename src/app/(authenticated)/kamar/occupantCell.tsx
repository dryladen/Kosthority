"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Room } from "@/utils/types";
import { AssignTenantForm } from "../penghuni/assignTenantForm";

// The "Penghuni" cell of the room list: who lives there, or the way to fill a free room. Occupied status follows the
// active lease (ADR 0005), so the name comes from that lease.
export function OccupantCell({ room }: { room: Room & { apartments?: { name: string } } }) {
  const [open, setOpen] = useState(false);

  if (room.status === "occupied") {
    return <span className="type-body">{room.tenantName || "Terisi"}</span>;
  }
  if (room.status === "maintenance") {
    return <span className="text-muted-foreground">-</span>;
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
      >
        Isi kamar
      </Button>
      <AssignTenantForm
        open={open}
        onOpenChange={setOpen}
        room={{ id: room.id, name: room.name, price: room.price, buildingName: room.apartments?.name }}
      />
    </>
  );
}
