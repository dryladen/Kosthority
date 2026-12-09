"use client";

import { Label } from "@/components/ui/label";
import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { FormActions } from "@/components/form-actions";
import { Input } from "@/components/form-controller/input";
import SelectBox from "@/components/form-controller/selectionBox";
import { KtpFrame, useKtpUploader, useStagedKtp } from "../penyewa/ktpFrame";
import { DatePicker } from "@/components/form-controller/date-picker";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { addMonthsToDate, todayJakarta } from "@/lib/dates";
import { formatNumberId } from "@/lib/money";
import { api } from "@/trpc/react";
import { useRefreshAfter } from "@/trpc/use-refresh";
import { assignTenantFormSchema } from "@/utils/schemas/rental";

type FormValues = z.infer<typeof assignTenantFormSchema>;

export type AssignRoom = {
  id: string;
  name: string;
  price: string;
  buildingName?: string;
};
export type AssignTenant = { id: string; name: string };

// Fill a room with a tenant in one step. Fixed room (from a room): choose or create the tenant. Fixed tenant (from a
// tenant): choose the room. Nothing fixed: choose both. The price starts from the room's price.
export function AssignTenantForm({
  open,
  onOpenChange,
  room,
  tenant,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  room?: AssignRoom;
  tenant?: AssignTenant;
}) {
  const { data: tenants } = api.tenant.list.useQuery(undefined, {
    enabled: open && !tenant,
  });
  const { data: rooms } = api.room.list.useQuery(undefined, {
    enabled: open && !room,
  });
  const refreshAfter = useRefreshAfter();

  const today = todayJakarta();
  const defaults: FormValues = {
    mode: "existing",
    house_id: room?.id ?? "",
    tenant_id: tenant?.id ?? "",
    tenant_name: "",
    tenant_phone: "",
    move_in: today,
    move_out: addMonthsToDate(today, 1),
    monthly_price: room?.price ?? "",
  };

  const form = useForm<FormValues>({
    resolver: zodResolver(assignTenantFormSchema),
    defaultValues: defaults,
  });
  const mode = useWatch({ control: form.control, name: "mode" });
  const houseId = useWatch({ control: form.control, name: "house_id" });

  const freeRooms =
    rooms?.filter((candidate) => candidate.status === "available") ?? [];

  // Picking a room fills its price.
  useEffect(() => {
    if (room) return;
    const picked = freeRooms.find((candidate) => candidate.id === houseId);
    if (picked) form.setValue("monthly_price", picked.price);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [houseId, room, rooms]);

  // Nobody free to rent a room (none yet, or all already renting): go straight to creating one.
  useEffect(() => {
    if (
      !tenant &&
      tenants &&
      tenants.every((candidate) => (candidate.rooms ?? []).length > 0)
    )
      form.setValue("mode", "new");
  }, [tenant, tenants, form]);

  const staged = useStagedKtp();
  const uploadKtp = useKtpUploader();
  const [uploading, setUploading] = useState(false);

  const assign = api.rental.assignToRoom.useMutation({
    onSuccess: () => {
      toast.success("Kamar terisi");
      form.reset(defaults);
      staged.clear();
      onOpenChange(false);
      void refreshAfter("rental");
    },
    onError: (error) => toast.error(error.message),
  });

  const onSubmit = async (values: FormValues) => {
    // A KTP photo picked for a new tenant is uploaded first; its id is saved with the tenant.
    let ktpPublicId: string | undefined;
    if (!tenant && values.mode === "new" && staged.file) {
      setUploading(true);
      try {
        ktpPublicId = await uploadKtp(staged.file);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Gagal mengunggah foto KTP",
        );
        return;
      } finally {
        setUploading(false);
      }
    }
    assign.mutate({
      house_id: values.house_id,
      tenant_id: tenant
        ? tenant.id
        : values.mode === "existing"
          ? values.tenant_id
          : undefined,
      new_tenant:
        !tenant && values.mode === "new"
          ? {
              name: values.tenant_name,
              phone: values.tenant_phone || undefined,
              ktp_public_id: ktpPublicId,
            }
          : undefined,
      move_in: values.move_in,
      move_out: values.move_out,
      monthly_price: values.monthly_price,
    });
  };

  const title = room
    ? `Isi ${room.name}`
    : tenant
      ? `Sewakan kamar untuk ${tenant.name}`
      : "Isi kamar";

  return (
    <ResponsiveDialog
      isOpen={open}
      setIsOpen={(value) =>
        onOpenChange(typeof value === "function" ? value(open) : value)
      }
      title={title}
      description="Masukkan penyewa ke kamar dan tentukan lama sewanya."
    >
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
        >
          {room ? (
            <div className="rounded-xl bg-secondary p-3">
              <p className="type-label">Kamar</p>
              <p className="type-body mt-0.5 font-semibold">{room.name}</p>
              {room.buildingName && (
                <p className="type-caption text-muted-foreground">
                  {room.buildingName}
                </p>
              )}
            </div>
          ) : (
            <SelectBox
              control={form.control}
              name="house_id"
              label="Kamar"
              options={freeRooms.map((candidate) => ({
                id: candidate.id,
                name: `${candidate.apartments?.name} · ${candidate.name} · ${formatNumberId(candidate.price)}`,
              }))}
            />
          )}

          {!tenant && (
            <>
              <div
                className="grid grid-cols-2 gap-2"
                role="group"
                aria-label="Penyewa"
              >
                <Button
                  type="button"
                  variant={mode === "existing" ? "default" : "outline"}
                  className="h-auto min-h-11 whitespace-normal px-3 py-2 leading-tight"
                  onClick={() => form.setValue("mode", "existing")}
                >
                  Penyewa yang ada
                </Button>
                <Button
                  type="button"
                  variant={mode === "new" ? "default" : "outline"}
                  className="h-auto min-h-11 whitespace-normal px-3 py-2 leading-tight"
                  onClick={() => form.setValue("mode", "new")}
                >
                  Penyewa baru
                </Button>
              </div>

              {mode === "existing" ? (
                <SelectBox
                  control={form.control}
                  name="tenant_id"
                  label="Penyewa"
                  options={(tenants ?? [])
                    .filter((candidate) => (candidate.rooms ?? []).length === 0)
                    .map((candidate) => ({
                      id: candidate.id,
                      name: `${candidate.name || "Tanpa nama"}${candidate.phone ? ` · ${candidate.phone}` : ""}`,
                    }))}
                />
              ) : (
                <div className="space-y-4">
                  <Input
                    control={form.control}
                    name="tenant_name"
                    label="Nama penyewa"
                    placeholder="Contoh: Rani Wulandari"
                    autoComplete="off"
                    autoCapitalize="words"
                    enterKeyHint="next"
                  />
                  <Input
                    control={form.control}
                    name="tenant_phone"
                    label="Nomor HP (opsional)"
                    placeholder="Contoh: 081234567890"
                    inputMode="tel"
                    autoComplete="off"
                    enterKeyHint="next"
                  />
                  <div>
                    <Label className="type-label mb-2 block">
                      Foto KTP (opsional)
                    </Label>
                    <KtpFrame
                      src={staged.previewUrl}
                      busy={uploading}
                      onPick={staged.pick}
                      onRemove={staged.clear}
                    />
                  </div>
                </div>
              )}
            </>
          )}

          <div className="grid grid-cols-2 gap-4">
            <DatePicker
              control={form.control}
              name="move_in"
              label="Mulai sewa"
            />
            <DatePicker
              control={form.control}
              name="move_out"
              label="Akhir sewa"
            />
          </div>
          <Input
            control={form.control}
            name="monthly_price"
            label="Harga per bulan (IDR)"
            placeholder="Contoh: 750000"
            inputMode="numeric"
            enterKeyHint="done"
          />

          <FormActions>
            <Button
              type="submit"
              className="w-full"
              disabled={assign.isPending || uploading}
            >
              {(assign.isPending || uploading) && (
                <LoaderCircle size={20} className="animate-spin" />
              )}
              Isi kamar
            </Button>
          </FormActions>
        </form>
      </Form>
    </ResponsiveDialog>
  );
}
