"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ActionButton, RowActions } from "@/components/row-actions";
import { formatDateId } from "@/lib/dates";
import { formatRupiah } from "@/lib/money";
import { api } from "@/trpc/react";
import { useRefreshAfter } from "@/trpc/use-refresh";
import { PromiseForm } from "./promiseForm";

// Late fee and payment promise of one rental, inside its edit sheet (ADR 0016).
export function LateFeePanel({ rentalId }: { rentalId: number }) {
  const { data } = api.report.paymentStatus.useQuery();
  const row = data?.find((item) => item.rental.id === rentalId);
  const [promiseOpen, setPromiseOpen] = useState(false);
  const refreshAfter = useRefreshAfter();
  const fail = (error: { message: string }) =>
    toast.error(error.message || "Terjadi kesalahan");

  const setFee = api.lateFee.setRentalFee.useMutation({
    onSuccess: () => {
      toast.success("Aturan denda diperbarui");
      void refreshAfter("rental");
    },
    onError: fail,
  });
  const setPromise = api.lateFee.setPromiseStatus.useMutation({
    onSuccess: (_result, variables) => {
      toast.success(
        variables.status === "kept"
          ? "Janji ditepati"
          : "Janji diingkari, pengingat aktif lagi",
      );
      void refreshAfter("rental");
    },
    onError: fail,
  });

  if (!row) return null;
  const { lateFee, promise } = row;

  return (
    <div className="space-y-3">
      <PromiseForm
        open={promiseOpen}
        onOpenChange={setPromiseOpen}
        rentalId={rentalId}
        tenantName={row.rental.tenants.name || "penyewa"}
      />

      <div className="rounded-xl bg-secondary p-3">
        <p className="type-label">Denda</p>
        <p className="type-body mt-0.5 font-semibold">
          {lateFee.waived
            ? "Dibebaskan untuk sewa ini"
            : lateFee.owed > 0
              ? `${formatRupiah(lateFee.owed)} belum dibayar`
              : "Tidak ada denda"}
        </p>
        {!lateFee.waived && (
          <p className="type-caption text-muted-foreground">
            {formatRupiah(lateFee.policy.perDay)} per hari, toleransi{" "}
            {lateFee.policy.graceDays} hari
            {lateFee.paid > 0
              ? ` · sudah dibayar ${formatRupiah(lateFee.paid)}`
              : ""}
          </p>
        )}
      </div>

      {promise && (
        <div className="rounded-xl bg-secondary p-3">
          <p className="type-label">Janji bayar</p>
          <p className="type-body mt-0.5 font-semibold">{promise.note}</p>
          <p className="type-caption text-muted-foreground">
            {promise.amount ? `${formatRupiah(promise.amount)} · ` : ""}tinjau{" "}
            {formatDateId(promise.review_on)} · denda{" "}
            {promise.freeze_fee ? "dibekukan" : "tetap jalan"}
          </p>
        </div>
      )}

      <RowActions>
        {promise ? (
          <>
            <ActionButton
              onClick={() =>
                setPromise.mutate({ id: promise.id, status: "kept" })
              }
            >
              Janji ditepati
            </ActionButton>
            <ActionButton
              onClick={() =>
                setPromise.mutate({ id: promise.id, status: "broken" })
              }
            >
              Janji diingkari
            </ActionButton>
          </>
        ) : (
          <ActionButton onClick={() => setPromiseOpen(true)}>
            Catat janji bayar
          </ActionButton>
        )}
        <ActionButton
          onClick={() =>
            setFee.mutate({
              rental_id: rentalId,
              per_day: null,
              grace_days: null,
              waived: !lateFee.waived,
            })
          }
        >
          {lateFee.waived ? "Aktifkan denda lagi" : "Bebaskan denda"}
        </ActionButton>
      </RowActions>
    </div>
  );
}
