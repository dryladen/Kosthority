"use client";

import { useState } from "react";
import { toast } from "sonner";
import DeleteDialog from "@/components/form-controller/deleteDialog";
import { asSetter, type EditorProps } from "@/components/datatables/editor";
import { whatsappUrl, greetingMessage } from "@/lib/whatsapp";
import {
  ActionButton,
  DangerAction,
  LinkAction,
  RowActions,
} from "@/components/row-actions";
import { api } from "@/trpc/react";
import { useRefreshAfter } from "@/trpc/use-refresh";
import { Tenant } from "@/utils/types";
import { KtpUpload } from "./ktpUpload";
import TenantForm from "./tenantForm";
import { AssignTenantForm } from "../penghuni/assignTenantForm";

export function TenantEditor({
  data,
  open,
  onOpenChange,
}: EditorProps<Tenant>) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const rooms = data.rooms ?? [];
  const waHref = whatsappUrl(
    data.phone,
    greetingMessage({ tenant: data.name }),
  );
  const refreshAfter = useRefreshAfter();
  const remove = api.tenant.delete.useMutation({
    onSuccess: () => {
      toast.success("Penyewa dihapus");
      setDeleteOpen(false);
      onOpenChange(false);
      void refreshAfter("tenant");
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
        tenant={{ id: data.id, name: data.name || "penyewa" }}
      />
      <TenantForm
        data={data}
        title="Edit Penyewa"
        description="Ubah data penyewa"
        modeUpdate
        isUpdateOpen={open}
        setUpdateOpen={asSetter(open, onOpenChange)}
        extraActions={
          <>
            <KtpUpload
              tenantId={data.id}
              hasPhoto={Boolean(data.ktp_public_id)}
            />
            <RowActions>
              {rooms.length === 0 ? (
                <ActionButton
                  onClick={() => {
                    onOpenChange(false);
                    setAssignOpen(true);
                  }}
                >
                  Sewakan kamar
                </ActionButton>
              ) : (
                <>
                  <p className="type-caption rounded-xl bg-accent px-3 py-2.5 text-primary">
                    Sedang menyewa{" "}
                    {rooms
                      .map((room) => `${room.name} (${room.building})`)
                      .join(", ")}
                    . Akhiri sewanya dulu bila ingin menyewakan kamar lain.
                  </p>
                  <LinkAction href="/penghuni">
                    Lihat sewa di Penghuni
                  </LinkAction>
                </>
              )}
              {waHref && (
                <LinkAction href={waHref} external>
                  Hubungi lewat WhatsApp
                </LinkAction>
              )}
              <DangerAction onClick={() => setDeleteOpen(true)}>
                Hapus penyewa
              </DangerAction>
            </RowActions>
          </>
        }
      />
    </>
  );
}
