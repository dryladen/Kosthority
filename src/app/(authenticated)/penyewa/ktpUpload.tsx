"use client";

import { useRef, useState } from "react";
import { Camera, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/trpc/react";
import { useRefreshAfter } from "@/trpc/use-refresh";

const MAX_SIDE = 1600;

// Shrink the photo in the browser first: a phone camera shot is several MB, a readable KTP needs far less.
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return await new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Gagal memproses foto")),
      "image/jpeg",
      0.85,
    ),
  );
}

// The KTP photo of one tenant. It is private: shown through /api/ktp/[id], which checks the admin session.
export function KtpUpload({
  tenantId,
  hasPhoto,
}: {
  tenantId: string;
  hasPhoto: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);
  const [present, setPresent] = useState(hasPhoto);
  const refreshAfter = useRefreshAfter();
  const signature = api.tenant.ktpUploadSignature.useMutation();
  const setKtp = api.tenant.setKtp.useMutation();
  const removeKtp = api.tenant.removeKtp.useMutation();

  const upload = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Pilih file gambar (JPG, PNG, atau WebP)");
      return;
    }
    setBusy(true);
    try {
      const [blob, sign] = await Promise.all([
        compress(file),
        signature.mutateAsync(),
      ]);
      const body = new FormData();
      body.append("file", blob, "ktp.jpg");
      body.append("api_key", sign.apiKey);
      body.append("timestamp", String(sign.timestamp));
      body.append("signature", sign.signature);
      body.append("folder", sign.folder);
      body.append("type", sign.type);
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${sign.cloudName}/image/upload`,
        {
          method: "POST",
          body,
        },
      );
      if (!response.ok) throw new Error("Unggah ke Cloudinary gagal");
      const result = (await response.json()) as { public_id: string };
      await setKtp.mutateAsync({ id: tenantId, publicId: result.public_id });
      setPresent(true);
      setVersion((v) => v + 1);
      void refreshAfter("tenant");
      toast.success("Foto KTP tersimpan");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal mengunggah foto",
      );
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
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
      toast.error(
        error instanceof Error ? error.message : "Gagal menghapus foto",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <p className="type-label">Foto KTP</p>
      {present && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/ktp/${tenantId}?v=${version}`}
          alt="Foto KTP penyewa"
          className="max-h-56 w-full rounded-xl bg-secondary object-contain"
        />
      )}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
        }}
      />
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          {busy ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : (
            <Camera className="h-4 w-4" />
          )}
          {present ? "Ganti foto" : "Unggah foto KTP"}
        </Button>
        {present && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => void remove()}
          >
            Hapus foto
          </Button>
        )}
      </div>
    </div>
  );
}
