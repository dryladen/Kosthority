"use client";

import { useState } from "react";
import { toast } from "sonner";
import ConfirmDialog from "@/components/form-controller/confirmDialog";
import DeleteDialog from "@/components/form-controller/deleteDialog";
import { asSetter, type EditorProps } from "@/components/datatables/editor";
import {
  ActionButton,
  DangerAction,
  LinkAction,
  RowActions,
} from "@/components/row-actions";
import { api } from "@/trpc/react";
import { useRefreshAfter } from "@/trpc/use-refresh";
import { Rental } from "@/utils/types";
import RentalForm from "./rentalForm";
import { LateFeePanel } from "./lateFeePanel";

export function RentalEditor({
  data,
  open,
  onOpenChange,
}: EditorProps<Rental>) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [terminateOpen, setTerminateOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const refreshAfter = useRefreshAfter();
  const id = String(data.id);

  const done = (message: string) => {
    toast.success(message);
    onOpenChange(false);
    void refreshAfter("rental");
  };
  const fail = (error: { message: string }) =>
    toast.error(error.message || "Terjadi kesalahan");

  const remove = api.rental.delete.useMutation({
    onSuccess: () => done("Sewa dihapus"),
    onError: fail,
  });
  const setStatus = api.rental.updateStatus.useMutation({ onError: fail });

  return (
    <>
      <DeleteDialog
        deleteOpen={deleteOpen}
        setDeleteOpen={setDeleteOpen}
        actionFn={() => remove.mutate(id)}
      />
      <ConfirmDialog
        open={terminateOpen}
        setOpen={setTerminateOpen}
        actionFn={() =>
          setStatus.mutate(
            { id, status: "completed" },
            { onSuccess: () => done("Sewa diakhiri") },
          )
        }
        title="Akhiri Sewa"
        description="Apakah Anda yakin ingin mengakhiri kontrak sewa ini? Status akan berubah menjadi 'Selesai' dan kamar akan tersedia untuk disewa."
        confirmText="Akhiri Sewa"
        cancelText="Batal"
        variant="warning"
      />
      <ConfirmDialog
        open={cancelOpen}
        setOpen={setCancelOpen}
        actionFn={() =>
          setStatus.mutate(
            { id, status: "cancelled" },
            { onSuccess: () => done("Kontrak sewa dibatalkan") },
          )
        }
        title="Batalkan Kontrak"
        description="Apakah Anda yakin ingin membatalkan kontrak sewa ini? Aksi ini akan mengubah status menjadi 'Dibatalkan' dan kamar akan tersedia untuk disewa."
        confirmText="Batalkan"
        cancelText="Kembali"
        variant="destructive"
      />
      <RentalForm
        data={data}
        title="Edit Penghuni"
        description="Ubah data penghuni"
        modeUpdate
        isUpdateOpen={open}
        setUpdateOpen={asSetter(open, onOpenChange)}
        extraActions={
          <>
            <LateFeePanel rentalId={data.id} />
            <RowActions>
              <LinkAction href={`/pembayaran?rental=${id}`}>
                Catat pembayaran
              </LinkAction>
              <LinkAction href={`/laporan/detail/${id}`}>
                Lihat tagihan
              </LinkAction>
              {data.status === "active" && (
                <>
                  <ActionButton onClick={() => setTerminateOpen(true)}>
                    Akhiri sewa
                  </ActionButton>
                  <DangerAction onClick={() => setCancelOpen(true)}>
                    Batalkan kontrak
                  </DangerAction>
                </>
              )}
              <DangerAction onClick={() => setDeleteOpen(true)}>
                Hapus sewa
              </DangerAction>
            </RowActions>
          </>
        }
      />
    </>
  );
}
