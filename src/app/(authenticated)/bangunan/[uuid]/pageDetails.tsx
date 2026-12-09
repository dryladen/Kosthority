"use client";
import { PageHeader } from "@/components/page-header";
import Link from "next/link";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LedgerLine, RuleLabel } from "@/components/ledger";
import { StatusMark } from "@/components/status-mark";
import { toast } from "@/components/ui/use-toast";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useInvalidateAfter } from "@/trpc/use-refresh";
import DeleteDialog from "@/components/form-controller/deleteDialog";
import { Apartment } from "@/utils/types";
import ApartmentForm from "../apartmentForm";
import { api } from "@/trpc/react";
import { formatNumberId } from "@/lib/money";

type Props = {
  data: Apartment;
  /** Embeddable map address, resolved on the server from the stored Google Maps link. */
  mapSrc?: string | null;
};

// Deleting a building is only offered here, on its own page, never from the list.
const PageDetails = ({ data, mapSrc }: Props) => {
  const [isUpdate, setIsUpdate] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const router = useRouter();

  const { data: rooms, isLoading: roomsLoading } = api.room.getByApartmentId.useQuery(data.id);

  const invalidateAfter = useInvalidateAfter();
  const deleteMutation = api.apartment.delete.useMutation({
    onSuccess: () => {
      toast({ title: "Berhasil menghapus data bangunan", variant: "default" });
      void invalidateAfter("apartment");
      router.push("/bangunan");
    },
    onError: (error) => {
      toast({
        title: "Gagal menghapus data bangunan",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(data.id);
    } catch {
      // The error is shown by onError above.
    }
  };

  const copyable = (label: string, value: string | null | undefined) =>
    value ? (
      <span className="inline-flex items-center gap-1.5">
        <span className="type-amount">{value}</span>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-7 w-7"
          onClick={() => {
            void navigator.clipboard.writeText(value);
            toast({ title: `${label} disalin ke clipboard` });
          }}
        >
          <Copy className="h-4 w-4" />
          <span className="sr-only">Salin {label}</span>
        </Button>
      </span>
    ) : (
      "-"
    );

  const actions = (
    <>
      <Button variant="outline" size="sm" type="button" onClick={() => setIsUpdate(true)}>
        Edit
      </Button>
      <Button
        variant="destructive"
        size="sm"
        type="button"
        disabled={deleteMutation.isPending}
        onClick={() => setDeleteOpen(true)}
      >
        {deleteMutation.isPending ? "Menghapus..." : "Hapus"}
      </Button>
    </>
  );

  return (
    <div className="flex w-full flex-col">
      <DeleteDialog
        deleteOpen={deleteOpen}
        setDeleteOpen={setDeleteOpen}
        actionFn={handleDelete}
      />
      <ApartmentForm
        data={data}
        title="Edit Data"
        description="Ubah data bangunan"
        modeUpdate={true}
        isUpdateOpen={isUpdate}
        setUpdateOpen={setIsUpdate}
      />
      <PageHeader
        title={data.name}
        kicker={
          <Link href="/bangunan" className="hover:underline">
            ‹ Bangunan
          </Link>
        }
        actions={<div className="hidden items-center gap-2 md:flex">{actions}</div>}
      />

      <section>
        <RuleLabel>Detail</RuleLabel>
        <LedgerLine label="Alamat" value={data.address || "-"} plain />
        <LedgerLine label="Deskripsi" value={data.description || "-"} plain />
        <LedgerLine label="Nomor Listrik" value={copyable("Nomor Listrik", data.electric_number)} plain />
        <LedgerLine label="Nomor Air" value={copyable("Nomor Air", data.water_number)} plain />
      </section>

      {mapSrc && (
        <section>
          <RuleLabel>Lokasi</RuleLabel>
          <div className="overflow-hidden rounded-2xl bg-secondary">
            <iframe
              title={`Peta lokasi ${data.name}`}
              src={mapSrc}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="block h-64 w-full border-0 md:h-80"
            />
          </div>
          {data.gmaps && (
            <Button asChild variant="outline" size="sm" className="mt-3">
              <a href={data.gmaps} target="_blank" rel="noreferrer">
                Buka di Google Maps
              </a>
            </Button>
          )}
        </section>
      )}

      <section>
        <RuleLabel>Kamar · {roomsLoading ? "…" : (rooms?.length ?? 0)}</RuleLabel>
        {roomsLoading ? (
          <p className="type-caption py-3 text-muted-foreground">Memuat kamar...</p>
        ) : !rooms || rooms.length === 0 ? (
          <div className="py-4">
            <p className="type-caption text-muted-foreground">Belum ada kamar di bangunan ini.</p>
            <Button asChild variant="outline" size="sm" className="mt-3">
              <Link href="/kamar">Tambah kamar</Link>
            </Button>
          </div>
        ) : (
          <ul className="space-y-2">
            {rooms.map((room) => (
              <li
                key={room.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="type-body truncate font-semibold">{room.name}</p>
                  <p className="type-caption text-muted-foreground">
                    <span className="num">{formatNumberId(room.price)}</span> per bulan
                  </p>
                </div>
                {room.status === "occupied" ? (
                  <StatusMark tone="paid">Terisi</StatusMark>
                ) : room.status === "maintenance" ? (
                  <StatusMark tone="maint">Perawatan</StatusMark>
                ) : (
                  <StatusMark tone="neutral">Kosong</StatusMark>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Phone: the same actions, within thumb reach at the bottom. */}
      <div className="flex gap-3 pt-6 md:hidden [&>*]:flex-1">{actions}</div>
    </div>
  );
};

export default PageDetails;
