"use client";

import { Label } from "@/components/ui/label";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/trpc/react";
import { useRefreshAfter } from "@/trpc/use-refresh";
import { KtpFrame, useKtpUploader } from "./ktpFrame";

// The KTP photo of a saved tenant. It is private: shown through /api/ktp/[id], which checks the admin session.
export function KtpUpload({ tenantId, hasPhoto }: { tenantId: string; hasPhoto: boolean }) {
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);
  const [present, setPresent] = useState(hasPhoto);
  const refreshAfter = useRefreshAfter();
  const uploadKtp = useKtpUploader();
  const setKtp = api.tenant.setKtp.useMutation();
  const removeKtp = api.tenant.removeKtp.useMutation();

  const upload = async (file: File) => {
    setBusy(true);
    try {
      const publicId = await uploadKtp(file);
      await setKtp.mutateAsync({ id: tenantId, publicId });
      setPresent(true);
      setVersion((v) => v + 1);
      void refreshAfter("tenant");
      toast.success("Foto KTP tersimpan");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengunggah foto");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await removeKtp.mutateAsync(tenantId);
      setPresent(false);
      void refreshAfter("tenant");
      toast.success("Foto KTP dihapus");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menghapus foto");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <Label className="type-label mb-2 block">Foto KTP</Label>
      <KtpFrame
        src={present ? `/api/ktp/${tenantId}?v=${version}` : null}
        busy={busy}
        onPick={(file) => void upload(file)}
        onRemove={() => void remove()}
      />
    </div>
  );
}
