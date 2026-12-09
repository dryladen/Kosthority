"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, Settings2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FormActions } from "@/components/form-actions";
import { Input } from "@/components/form-controller/input";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { api } from "@/trpc/react";
import { useRefreshAfter } from "@/trpc/use-refresh";

const schema = z.object({
  per_day: z
    .string()
    .regex(/^\d+$/, "Isi angka rupiah per hari. 0 berarti tanpa denda."),
  grace_days: z.string().regex(/^\d{1,2}$/, "Isi jumlah hari, misalnya 3"),
  cap_percent: z
    .string()
    .regex(/^\d{1,4}$/, "Isi persen dari sewa satu bulan, misalnya 100"),
});
type Values = z.infer<typeof schema>;

// App-wide defaults for the late fee (ADR 0016). A rental can still be forgiven from its own sheet.
export function LateFeeSettings() {
  const [open, setOpen] = useState(false);
  const utils = api.useUtils();
  const refreshAfter = useRefreshAfter();
  const { data } = api.lateFee.settings.useQuery(undefined, { enabled: open });
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { per_day: "10000", grace_days: "3", cap_percent: "100" },
  });

  useEffect(() => {
    if (data) {
      form.reset({
        per_day: data.late_fee_per_day,
        grace_days: String(data.late_fee_grace_days),
        cap_percent: String(data.late_fee_cap_percent),
      });
    }
  }, [data, form]);

  const save = api.lateFee.saveSettings.useMutation({
    onSuccess: () => {
      toast.success("Aturan denda disimpan");
      setOpen(false);
      void utils.lateFee.settings.invalidate();
      void refreshAfter("rental");
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <>
      <Button
        type="button"
        variant="outline"
        aria-label="Aturan denda"
        title="Aturan denda"
        className="h-12 shrink-0 gap-2 px-4"
        onClick={() => setOpen(true)}
      >
        <Settings2 className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">Aturan denda</span>
      </Button>
      <ResponsiveDialog
        isOpen={open}
        setIsOpen={setOpen}
        title="Aturan denda"
        description="Berlaku untuk semua sewa, kecuali yang Anda bebaskan."
      >
        <Form {...form}>
          <form
            noValidate
            className="space-y-4"
            onSubmit={form.handleSubmit((values) =>
              save.mutate({
                late_fee_per_day: values.per_day,
                late_fee_grace_days: Number(values.grace_days),
                late_fee_cap_percent: Number(values.cap_percent),
              }),
            )}
          >
            <Input
              control={form.control}
              name="per_day"
              label="Denda per hari (IDR)"
              inputMode="numeric"
              placeholder="Contoh: 10000"
            />
            <Input
              control={form.control}
              name="grace_days"
              label="Toleransi (hari tanpa denda)"
              inputMode="numeric"
              placeholder="Contoh: 3"
            />
            <Input
              control={form.control}
              name="cap_percent"
              label="Batas denda per bulan (% dari sewa)"
              inputMode="numeric"
              placeholder="Contoh: 100"
            />
            <FormActions>
              <Button
                type="submit"
                className="w-full"
                disabled={save.isPending}
              >
                {save.isPending && (
                  <LoaderCircle size={20} className="animate-spin" />
                )}
                Simpan
              </Button>
            </FormActions>
          </form>
        </Form>
      </ResponsiveDialog>
    </>
  );
}
