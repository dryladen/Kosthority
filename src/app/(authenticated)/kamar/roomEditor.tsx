"use client";

import { useState } from "react";
import { toast } from "sonner";
import DeleteDialog from "@/components/form-controller/deleteDialog";
import { asSetter, type EditorProps } from "@/components/datatables/editor";
import {
  ActionButton,
  DangerAction,
  RowActions,
} from "@/components/row-actions";
import { api } from "@/trpc/react";
import { useRefreshAfter } from "@/trpc/use-refresh";
import { Room } from "@/utils/types";
import RoomForm from "./roomForm";
import { AssignTenantForm } from "../penghuni/assignTenantForm";

export function RoomEditor({ data, open, onOpenChange }: EditorProps<Room>) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const buildingName = (data as Room & { apartments?: { name: string } })
    .apartments?.name;
  const refreshAfter = useRefreshAfter();
  const remove = api.room.delete.useMutation({
    onSuccess: () => {
      toast.success("Kamar dihapus");
      setDeleteOpen(false);
      onOpenChange(false);
      void refreshAfter("room");
    },
    onError: (error) =>
      toast.error(error.message || "Terjadi kesalahan saat menghapus data"),
  });

  return (
    <>
      <DeleteDialog
        deleteOpen={deleteOpen}
        setDeleteOpen={setDeleteOpen}
        actionFn={() => remove.mutate(data.id)}
      />
      <AssignTenantForm
        open={assignOpen}
        onOpenChange={setAssignOpen}
        room={{ id: data.id, name: data.name, price: data.price, buildingName }}
      />
      <RoomForm
        data={data}
        title="Edit Kamar"
        description="Ubah data kamar"
        modeUpdate
        isUpdateOpen={open}
        setUpdateOpen={asSetter(open, onOpenChange)}
        extraActions={
          <RowActions>
            {data.status === "available" && (
              <ActionButton
                onClick={() => {
                  onOpenChange(false);
                  setAssignOpen(true);
                }}
              >
                Isi kamar
              </ActionButton>
            )}
            {data.status === "occupied" && (
              <p className="type-caption rounded-xl bg-accent px-3 py-2.5 text-primary">
                Dihuni oleh {data.tenantName || "penyewa"}. Untuk mengakhiri
                sewa, buka tab Penghuni.
              </p>
            )}
            <DangerAction onClick={() => setDeleteOpen(true)}>
              Hapus kamar
            </DangerAction>
          </RowActions>
        }
      />
    </>
  );
}
