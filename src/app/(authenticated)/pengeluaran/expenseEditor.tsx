"use client";

import { useState } from "react";
import { toast } from "sonner";
import DeleteDialog from "@/components/form-controller/deleteDialog";
import { asSetter, type EditorProps } from "@/components/datatables/editor";
import { DangerAction, LinkAction, RowActions } from "@/components/row-actions";
import { api } from "@/trpc/react";
import { useRefreshAfter } from "@/trpc/use-refresh";
import { Expense } from "@/utils/types";
import ExpenseForm from "./expenseForm";

export function ExpenseEditor({ data, open, onOpenChange }: EditorProps<Expense>) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const refreshAfter = useRefreshAfter();
  const remove = api.expense.delete.useMutation({
    onSuccess: () => {
      toast.success("Pengeluaran dihapus");
      setDeleteOpen(false);
      onOpenChange(false);
      void refreshAfter("expense");
    },
    onError: (error) => toast.error(error.message || "Terjadi kesalahan saat menghapus data"),
  });

  return (
    <>
      <DeleteDialog deleteOpen={deleteOpen} setDeleteOpen={setDeleteOpen} actionFn={() => remove.mutate(String(data.id))} />
      <ExpenseForm
        data={data}
        title="Edit Pengeluaran"
        description="Ubah data pengeluaran"
        modeUpdate
        isUpdateOpen={open}
        setUpdateOpen={asSetter(open, onOpenChange)}
        extraActions={
          <RowActions>
            {data.receipt_url && (
              <LinkAction href={data.receipt_url} external>
                Lihat bukti
              </LinkAction>
            )}
            <DangerAction onClick={() => setDeleteOpen(true)}>Hapus pengeluaran</DangerAction>
          </RowActions>
        }
      />
    </>
  );
}
