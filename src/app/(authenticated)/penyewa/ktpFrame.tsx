"use client";

import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { toast } from "sonner";
import { compressImage } from "@/lib/ktp-image";
import { cn } from "@/lib/utils";
import { api } from "@/trpc/react";

// Uploads one KTP image straight to Cloudinary with a server-made signature and returns its public id.
export function useKtpUploader() {
  const signature = api.tenant.ktpUploadSignature.useMutation();
  return async (file: File): Promise<string> => {
    const [blob, sign] = await Promise.all([compressImage(file), signature.mutateAsync()]);
    const body = new FormData();
    body.append("file", blob, "ktp.jpg");
    body.append("api_key", sign.apiKey);
    body.append("timestamp", String(sign.timestamp));
    body.append("signature", sign.signature);
    body.append("folder", sign.folder);
    body.append("type", sign.type);
    const response = await fetch(`https://api.cloudinary.com/v1_1/${sign.cloudName}/image/upload`, {
      method: "POST",
      body,
    });
    if (!response.ok) throw new Error("Unggah foto ke Cloudinary gagal");
    return ((await response.json()) as { public_id: string }).public_id;
  };
}

// A photo picked in a form that is not saved yet (a new tenant): kept locally with a preview until submit.
export function useStagedKtp() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) return setPreviewUrl(null);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return { file, previewUrl, pick: setFile, clear: () => setFile(null) };
}

// The KTP photo as a card-shaped frame (the ID card ratio): empty it invites an upload, filled it shows the photo
// with replace and remove on top.
export function KtpFrame({
  src,
  busy = false,
  onPick,
  onRemove,
  className,
}: {
  src?: string | null;
  busy?: boolean;
  onPick: (file: File) => void;
  onRemove?: () => void;
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const choose = () => input.current?.click();

  return (
    <div className={cn("w-full max-w-sm", className)}>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          if (!file.type.startsWith("image/")) return void toast.error("Pilih file gambar (JPG, PNG, atau WebP)");
          onPick(file);
        }}
      />
      {src ? (
        <div className="relative aspect-[1.586] overflow-hidden rounded-2xl border border-border bg-secondary">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="Foto KTP" className="h-full w-full object-cover" />
          <div className="absolute inset-x-0 bottom-0 flex justify-end gap-2 bg-gradient-to-t from-black/50 to-transparent p-2.5 pt-8">
            <button
              type="button"
              disabled={busy}
              onClick={choose}
              className="type-fine h-8 rounded-full bg-background/95 px-3.5 font-semibold text-foreground disabled:opacity-60"
            >
              {busy ? "Mengunggah..." : "Ganti foto"}
            </button>
            {onRemove && (
              <button
                type="button"
                disabled={busy}
                onClick={onRemove}
                className="type-fine h-8 rounded-full bg-background/95 px-3.5 font-semibold text-overdue disabled:opacity-60"
              >
                Hapus
              </button>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={choose}
          className="flex aspect-[1.586] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border bg-secondary/50 px-4 text-center transition-colors hover:bg-secondary disabled:opacity-60"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-primary">
            <Camera className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="type-body font-semibold">{busy ? "Mengunggah..." : "Unggah foto KTP"}</span>
          <span className="type-fine text-muted-foreground">Ambil dengan kamera atau pilih dari galeri</span>
        </button>
      )}
    </div>
  );
}
