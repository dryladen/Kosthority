"use client";

import { useEffect } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { FormActions } from "@/components/form-actions";
import { Input } from "@/components/form-controller/input";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { buildRoomNames, previewRoomNames } from "@/lib/bulk-rooms";
import { api } from "@/trpc/react";
import { useRefreshAfter } from "@/trpc/use-refresh";
import { BULK_ROOM_MAX, bulkRoomFormSchema } from "@/utils/schemas/room";

type FormValues = z.infer<typeof bulkRoomFormSchema>;

const EMPTY: FormValues = { apartment_id: "", prefix: "Kamar", start: "1", count: "", price: "" };

// First-time setup: create a whole row of rooms at once. Tenants and rentals come later, in their own step.
export function BulkRoomForm({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: apartments, isLoading: apartmentsLoading } = api.apartment.list.useQuery(undefined, {
    enabled: open,
  });
  const refreshAfter = useRefreshAfter();

  const form = useForm<FormValues>({
    resolver: zodResolver(bulkRoomFormSchema),
    defaultValues: EMPTY,
  });

  // With a single building there is nothing to choose.
  useEffect(() => {
    if (apartments?.length === 1 && !form.getValues("apartment_id")) {
      form.setValue("apartment_id", apartments[0].id);
    }
  }, [apartments, form]);

  const createMany = api.room.createMany.useMutation({
    onSuccess: (result) => {
      toast.success(`${result.created} kamar berhasil dibuat`);
      form.reset(EMPTY);
      onOpenChange(false);
      void refreshAfter("room");
    },
    onError: (error) => toast.error(error.message),
  });

  // Live preview of the names that will be created, from the same function the server uses.
  const [prefix, startText, countText] = useWatch({ control: form.control, name: ["prefix", "start", "count"] });
  const start = Number(startText);
  const count = Number(countText);
  const previewable =
    Number.isInteger(start) && start >= 1 && start <= 9999 && Number.isInteger(count) && count >= 1 && count <= BULK_ROOM_MAX;
  const names = previewable ? buildRoomNames({ prefix: prefix ?? "", start, count }) : [];

  const onSubmit = (values: FormValues) =>
    createMany.mutate({
      apartment_id: values.apartment_id,
      prefix: values.prefix,
      start: Number(values.start),
      count: Number(values.count),
      price: values.price,
    });

  const noApartments = !apartmentsLoading && (apartments?.length ?? 0) === 0;

  return (
    <ResponsiveDialog
      isOpen={open}
      setIsOpen={(value) => onOpenChange(typeof value === "function" ? value(open) : value)}
      title="Buat banyak kamar"
      description="Buat sederet kamar sekaligus dengan nama berurutan. Penyewa dimasukkan di langkah lain."
    >
      {noApartments ? (
        <div className="py-4">
          <p className="type-body">Belum ada bangunan. Buat bangunan dulu, baru kamarnya.</p>
          <Button asChild className="mt-4">
            <Link href="/bangunan">Buka halaman Bangunan</Link>
          </Button>
        </div>
      ) : (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
            <FormField
              control={form.control}
              name="apartment_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bangunan</FormLabel>
                  <Select value={field.value || ""} onValueChange={field.onChange} disabled={apartmentsLoading}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={apartmentsLoading ? "Memuat..." : "Pilih bangunan"} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {apartments?.map((apartment) => (
                        <SelectItem key={apartment.id} value={apartment.id}>
                          {apartment.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                control={form.control}
                name="count"
                label="Jumlah kamar"
                placeholder={`1 sampai ${BULK_ROOM_MAX}`}
                inputMode="numeric"
                enterKeyHint="next"
              />
              <Input
                control={form.control}
                name="start"
                label="Mulai dari nomor"
                inputMode="numeric"
                enterKeyHint="next"
              />
            </div>
            <Input
              control={form.control}
              name="prefix"
              label="Awalan nama"
              placeholder="Contoh: Kamar"
              autoCapitalize="words"
              enterKeyHint="next"
            />
            <Input
              control={form.control}
              name="price"
              label="Harga per bulan (IDR)"
              placeholder="Contoh: 500000"
              inputMode="numeric"
              enterKeyHint="done"
            />

            {names.length > 0 && (
              <div className="rounded-xl bg-secondary p-3">
                <p className="type-label">Akan dibuat · {names.length} kamar</p>
                <p className="type-body mt-1 font-semibold">{previewRoomNames(names)}</p>
                <p className="type-fine mt-1 text-muted-foreground">
                  Semua berstatus Kosong dengan harga yang sama. Harga bisa diubah per kamar nanti.
                </p>
              </div>
            )}

            <FormActions>
              <Button type="submit" className="w-full" disabled={createMany.isPending}>
                {createMany.isPending && <LoaderCircle size={20} className="animate-spin" />}
                {names.length > 0 ? `Buat ${names.length} kamar` : "Buat kamar"}
              </Button>
            </FormActions>
          </form>
        </Form>
      )}
    </ResponsiveDialog>
  );
}
