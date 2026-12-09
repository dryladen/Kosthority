"use client";

import { useState } from "react";
import { toast } from "sonner";
import DeleteDialog from "@/components/form-controller/deleteDialog";
import { asSetter, type EditorProps } from "@/components/datatables/editor";
import { DangerAction, LinkAction, RowActions } from "@/components/row-actions";
import { api } from "@/trpc/react";
import { useRefreshAfter } from "@/trpc/use-refresh";
import { Payment } from "@/utils/types";
import PaymentForm from "./paymentForm";

export function PaymentEditor({ data, open, onOpenChange }: EditorProps<Payment>) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const refreshAfter = useRefreshAfter();
  const remove = api.payment.delete.useMutation({
    onSuccess: () => {
      toast.success("Pembayaran dihapus");
      setDeleteOpen(false);
      onOpenChange(false);
      void refreshAfter("payment");
    },
    onError: (error) => toast.error(error.message || "Terjadi kesalahan saat menghapus data"),
  });

  return (
    <>
      <DeleteDialog deleteOpen={deleteOpen} setDeleteOpen={setDeleteOpen} actionFn={() => remove.mutate(data.id)} />
      <PaymentForm
        data={data}
        title="Edit Pembayaran"
        description="Ubah data pembayaran"
        modeUpdate
        isUpdateOpen={open}
        setUpdateOpen={asSetter(open, onOpenChange)}
        extraActions={
          <RowActions>
            <LinkAction href={`/laporan/detail/${data.rental_id}`}>Lihat tagihan penyewa</LinkAction>
            <DangerAction onClick={() => setDeleteOpen(true)}>Hapus pembayaran</DangerAction>
          </RowActions>
        }
      />
    </>
  );
}
